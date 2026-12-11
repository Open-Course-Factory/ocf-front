/**
 * What the lab preparation screen shows: one part per thing being prepared
 * (the network, the system a browser loads, each machine), each in a state
 * the front words in the learner's language.
 *
 * There is no runtime field (DESIGN.md §1): the screen shows whichever parts
 * and states it is sent. Each state is one that ocf-core or the run's page
 * can observe; what a browser machine reads of its disk image is not, so no
 * state promises a size for it.
 */
import type { LaunchPreparation, ScenarioSessionInfo } from '../services/domain/scenario/scenarioSessionService'
import type { PageBoot } from '../services/domain/terminal/labinuxPageBoot'
import { formatChallengeDuration } from './challengeDuration'
import { machineColor, machineTextColor } from './labNetwork'
import { orderedMachines } from './labRun'

/** The switches that link the machines. A lab without switches sends no network part. */
export type NetworkPart = { kind: 'network', switches: string[], state: 'starting' | 'ready' }

/** The Linux kernel a browser loads once for all its machines. */
export type SystemPart = { kind: 'system' } & (
  | { state: 'loading', loadedMB: number } // read so far; the server compresses it, so there is no total
  | { state: 'ready' | 'failed' }
)

export type MachinePart = {
  kind: 'machine'
  /** Absent for a machine alone whose lab gives it no hostname. */
  name?: string
  /** utils/labNetwork machineColor. */
  color?: string
  /** Its name's: machineTextColor. */
  textColor?: string
} & (
  | { state: 'waiting' }                         // for the system part: it cannot boot before
  | { state: 'plugging', switches: string[] }    // the switches it joins
  | { state: 'copied' }                          // ready without a setup: its template was prepared
  | { state: 'stopped' }                         // unfinished, with nothing for the learner to retry on it
  | { state: 'starting' | 'setup' | 'ready' | 'failed' }
)

/** elapsedSeconds: how long the part has been in its state, shown while it runs. */
export type LabPreparationPart = (NetworkPart | SystemPart | MachinePart) & { elapsedSeconds?: number }

export type LabPartState = LabPreparationPart['state']

export interface LabPreparation {
  labTitle: string
  /** Seconds since the launch. */
  elapsedSeconds: number
  /** The lab's usual preparation time, from its recent runs; null without history. */
  estimateSeconds: number | null
  parts: LabPreparationPart[]
}

export type LabPartTone = 'waiting' | 'running' | 'done' | 'failed'

export function partTone(state: LabPartState): LabPartTone {
  if (state === 'waiting' || state === 'failed') return state
  if (state === 'stopped') return 'waiting'
  if (state === 'copied' || state === 'ready') return 'done'
  return 'running'
}

export function preparationOutcome(parts: { state: LabPartState }[]): 'preparing' | 'ready' | 'failed' {
  if (parts.some(p => p.state === 'failed')) return 'failed'
  if (parts.length && parts.every(p => partTone(p.state) === 'done')) return 'ready'
  return 'preparing'
}

/** A running clock: "0:12", "1:15". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** An estimate as people say it: "30 s", "2 min", "2 min 30". */
export function formatEstimate(totalSeconds: number, locale: string): string {
  const step = totalSeconds < 60 ? 5 : 30
  const s = Math.max(step, Math.round(totalSeconds / step) * step)
  return s >= 60 && s % 60 === 0 ? `${s / 60} min` : formatChallengeDuration(s, locale)
}

// Past the estimate by this much, the screen says it is longer than usual
// rather than keep promising a time already gone.
const LONGER_MARGIN = 1.25

export function estimateKind(estimateSeconds: number | null, elapsedSeconds: number): 'none' | 'usual' | 'longer' {
  if (estimateSeconds === null) return 'none'
  return elapsedSeconds > estimateSeconds * LONGER_MARGIN ? 'longer' : 'usual'
}

/** What of a run's info its preparation is built from. */
export type PreparedRun = Pick<ScenarioSessionInfo, 'status' | 'provisioning_phase' | 'hostname' | 'console' | 'machine_display' | 'lab' | 'scenario_text'>
  & Required<Pick<ScenarioSessionInfo, 'preparation'>>

interface PreparedMachine {
  name?: string
  order: number
  color?: string
  terminal: string
  /** The lab switches it plugs into; the internet is not one. */
  switches: string[]
  /** The page boots it. */
  inPage: boolean
  /** It loads its own Linux, out of the page's sight. */
  desktop: boolean
}

// The switches between the machines: the internet is not one.
function labSwitches({ lab }: PreparedRun): string[] {
  return (lab?.switches ?? []).filter(sw => sw.kind !== 'internet').map(sw => sw.name)
}

function preparedMachines({ preparation, lab, hostname, console, machine_display }: PreparedRun, switches: string[]): PreparedMachine[] {
  if (!lab) {
    const desktop = console?.kind === 'in_page_desktop' || machine_display === 'desktop'
    return preparation.machines.map(m => ({
      name: m.name ?? (hostname || undefined), order: 0, terminal: m.terminal_session_id, switches: [],
      inPage: console?.kind.startsWith('in_page') ?? false, desktop
    }))
  }
  return orderedMachines(lab).map(m => ({
    name: m.name,
    order: m.order,
    color: m.color,
    terminal: m.terminal_session_id,
    switches: switches.filter(sw => lab.cables.some(c => c.machine === m.name && c.switch === sw)),
    inPage: m.console?.kind.startsWith('in_page') ?? false,
    desktop: m.console?.kind === 'in_page_desktop'
  }))
}

type MachineState = MachinePart['state']
type CoreState = PreparedRun['preparation']['machines'][number]['state']

// Once the run is closed, whatever was unfinished stays so.
function closedMachineState(core: CoreState, someFailed: boolean): MachineState {
  if (core === 'ready' || core === 'copied' || core === 'failed') return core
  return someFailed ? 'stopped' : 'failed'
}

// A machine the page is still booting follows the page: after a reload it is
// empty, whatever ocf-core last built on it.
function openMachineState(machine: PreparedMachine, core: CoreState, page: PageBoot, run: { linuxLoaded: boolean, rebuild: boolean }): MachineState {
  // A failed rebuild is ocf-core's to give back: Retry launches the lab anew,
  // which would lose the run's progress.
  if (core === 'failed') return run.rebuild ? 'stopped' : 'failed'
  const booting = page.machines[machine.terminal]
  if (machine.inPage && booting !== 'booted') {
    if (booting === 'plugging') return machine.switches.length ? 'plugging' : 'starting'
    return machine.desktop || run.linuxLoaded ? 'starting' : 'waiting'
  }
  return core ?? (machine.inPage && machine.switches.length ? 'plugging' : 'starting')
}

/**
 * The screen's lines, from what ocf-core says of the run and what the page
 * sees of the machines it boots itself.
 */
export function preparationParts(run: PreparedRun, page: PageBoot): LabPreparationPart[] {
  const switches = labSwitches(run)
  const machines = preparedMachines(run, switches)
  const closed = run.status === 'setup_failed'
  const core = new Map(run.preparation.machines.map(m => [m.terminal_session_id, m.state]))
  const someFailed = [...core.values()].includes('failed')
  const loadsLinux = machines.filter(m => m.inPage && !m.desktop)
  const linuxLoaded = closed || loadsLinux.some(m => (page.machines[m.terminal] ?? 'waiting') !== 'waiting')
  const states = machines.map(m => closed
    ? closedMachineState(core.get(m.terminal), someFailed)
    : openMachineState(m, core.get(m.terminal), page, { linuxLoaded, rebuild: run.provisioning_phase === 'replay' }))
  // A run closed on machines that are all built: something has to carry Retry.
  if (closed && states.length && !states.includes('failed')) states[0] = 'failed'

  const parts: LabPreparationPart[] = []
  if (loadsLinux.length) {
    parts.push(linuxLoaded ? { kind: 'system', state: 'ready' } : { kind: 'system', state: 'loading', loadedMB: page.linuxMB })
  }
  if (switches.length) {
    const cabled = closed || machines.every(m => !m.inPage || !m.switches.length || page.machines[m.terminal] === 'booted')
    parts.push({ kind: 'network', switches, state: cabled ? 'ready' : 'starting' })
  }
  machines.forEach((m, i) => {
    const machine = { kind: 'machine' as const, name: m.name, color: machineColor(m), textColor: machineTextColor(m) }
    const state = states[i]
    parts.push(state === 'plugging' ? { ...machine, state, switches: m.switches } : { ...machine, state })
  })
  return parts
}

/**
 * The same lines before the run exists, while its launch is asked: the run
 * page goes on from them. inPage: the machines will boot in the page.
 */
export function launchParts({ machines, switches = [] }: LaunchPreparation, inPage: boolean): LabPreparationPart[] {
  const parts: LabPreparationPart[] = []
  if (inPage && machines.some(m => !m.desktop)) parts.push({ kind: 'system', state: 'loading', loadedMB: 0 })
  if (switches.length) parts.push({ kind: 'network', switches, state: 'starting' })
  machines.forEach((m, i) => {
    const colored = { order: m.order ?? i, color: m.color }
    parts.push({
      kind: 'machine', name: m.name, color: machineColor(colored), textColor: machineTextColor(colored), state: inPage && !m.desktop ? 'waiting' : 'starting'
    })
  })
  return parts
}

/** The lines of a run's lab as it is launched again. */
export function relaunchParts(run: PreparedRun): LabPreparationPart[] {
  const switches = labSwitches(run)
  const machines = preparedMachines(run, switches)
  return launchParts({ machines, switches }, machines.some(m => m.inPage))
}
