/**
 * A lab run's network drawn for the learner: the same nodes as the lab
 * editor's canvas, built from the run's names instead of the lab's ids.
 */
import type { RunLab, RunLabMachine } from '../types/labRun'
import { cableEnds, labLayout, machineColor, machineNodeId, machineTextColor, switchNodeId, vlanSummary } from './labNetwork'

/** A cable's key on the run: a machine's port takes one cable. */
export const cableKey = (machine: string, port: string) => `${machine}:${port}`

/**
 * A lab run's terminals as one entry: stopping or deleting any machine of a
 * lab run ends the whole lab (ocf-core), so the learner gets one set of
 * actions for it. `lab_terminals` holds the run's terminals, one per machine.
 * Other terminals pass through.
 */
export function groupLabRunTerminals<T extends { lab_run_id?: string, lab_machine?: string }>(terminals: T[]) {
  const entries: (T & { lab_terminals?: T[] })[] = []
  const byRun = new Map<string, T & { lab_terminals: T[] }>()
  for (const terminal of terminals) {
    if (!terminal.lab_run_id) {
      entries.push(terminal)
      continue
    }
    const entry = byRun.get(terminal.lab_run_id)
    if (entry) {
      entry.lab_terminals.push(terminal)
      continue
    }
    const first = { ...terminal, lab_terminals: [terminal] }
    byRun.set(terminal.lab_run_id, first)
    entries.push(first)
  }
  return entries
}

/**
 * A run's machine in a few words: "debian · 0.5 vCPU · 512 MiB" when the run
 * reports its vCPU and memory, "debian · S" with the size alone, '' when it
 * reports nothing.
 */
export function runMachineDetail(machine: Pick<RunLabMachine, 'distribution' | 'size' | 'vcpu' | 'memory_mb'>): string {
  const resources = machine.vcpu && machine.memory_mb
    ? [`${machine.vcpu} vCPU`, `${machine.memory_mb} MiB`]
    : [machine.size]
  return [machine.distribution, ...resources].filter(Boolean).join(' · ')
}

// Names from an older ocf-core carry an internal prefix, and a lab run's
// machines carry their name after the lab's (ocf-core labRun.go): nobody
// reading the name wants either.
const INTERNAL_NAME_PREFIX = /^(scenario|preview|template-test)-/

/**
 * A terminal's name as people read it: a lab run's machine gives its lab's
 * title, from ocf-core's `lab_title` (a learner may rename the terminal), else
 * from the name older ocf-core builds.
 */
export function terminalTitle(terminal: { name?: string, lab_machine?: string, lab_title?: string }) {
  if (terminal.lab_title) return terminal.lab_title
  const name = (terminal.name ?? '').replace(INTERNAL_NAME_PREFIX, '')
  const machineSuffix = ` · ${terminal.lab_machine}`
  return terminal.lab_machine && name.endsWith(machineSuffix)
    ? name.slice(0, -machineSuffix.length)
    : name
}

/** The name a list shows: the terminal's own, or the start of its id without one. */
export function terminalDisplayName(terminal: Parameters<typeof terminalTitle>[0] & { session_id?: string }): string {
  return terminal.name?.trim() ? terminalTitle(terminal) : `Terminal ${terminal.session_id?.substring(0, 8) ?? 'unknown'}`
}

/** The run of a grouped list entry: a run names its main terminal, which may be any machine of the entry. */
export function findLabRun<R extends { terminal_session_id?: string }>(runs: R[], entry: { lab_terminals?: { session_id: string }[] }): R | undefined {
  return runs.find(run => entry.lab_terminals?.some(terminal => terminal.session_id === run.terminal_session_id))
}

export function orderedMachines(lab: RunLab): RunLabMachine[] {
  return [...lab.machines].sort((a, b) => a.order - b.order)
}

/** The machines that show a desktop, by name; the others show a terminal. */
export function desktopMachines(lab: RunLab): Set<string> {
  return new Set(lab.machines.filter(m => m.console?.kind === 'in_page_desktop').map(m => m.name))
}

/** The machine a terminal belongs to; the main machine for a terminal not in the lab. '' for a lab without machines. */
export function terminalMachineName(lab: RunLab, terminalId: string): string {
  const machines = orderedMachines(lab)
  return machines.find(m => m.terminal_session_id === terminalId)?.name ?? machines[0]?.name ?? ''
}

/**
 * The drawing's nodes and edges. `openMachine` is the machine whose terminal
 * is open ('' for the main one), marked on the drawing; `cut` holds the cut
 * cables.
 */
export function runLabFlow(lab: RunLab, { openMachine, cut }: { openMachine: string, cut: Set<string> }) {
  // The author's drawing: the sides they chose for the cables go with their places.
  const { machines, switches } = labLayout({ machines: orderedMachines(lab), switches: lab.switches })
  const openName = openMachine || machines[0]?.name
  const machineAt = new Map(machines.map(m => [m.name, m]))
  const switchAt = new Map(switches.map(sw => [sw.name, sw]))
  const nodes = [
    ...machines.map(machine => {
      // The run names only the ports that have a cable.
      const cabled = lab.cables.filter(c => c.machine === machine.name)
      return {
        id: machineNodeId(machine.name),
        type: 'machine',
        position: { x: machine.x, y: machine.y },
        data: {
          id: machine.name,
          name: machine.name,
          kind: machine.kind,
          // "Main" is the author's word, never shown to the learner.
          main: false,
          ends: cableEnds(machine, cabled.map(c => ({ id: c.port, side: c.machine_side, toward: switchAt.get(c.switch) }))),
          highlighted: machine.name === openName,
          color: machineColor(machine),
          textColor: machineTextColor(machine),
          subtitle: machine.distribution ?? ''
        }
      }
    }),
    ...switches.map(sw => ({
      id: switchNodeId(sw.name),
      type: 'switch',
      position: { x: sw.x, y: sw.y },
      data: {
        id: sw.name,
        name: sw.name,
        kind: sw.kind,
        ends: cableEnds(sw, lab.cables.filter(c => c.switch === sw.name)
          .map(c => ({ id: cableKey(c.machine, c.port), side: c.switch_side, toward: machineAt.get(c.machine) })))
      }
    }))
  ]
  const edges = lab.cables.map(cable => {
    const key = cableKey(cable.machine, cable.port)
    const machine = machineAt.get(cable.machine)
    return {
      id: `cable:${key}`,
      source: machineNodeId(cable.machine),
      sourceHandle: cable.port,
      target: switchNodeId(cable.switch),
      targetHandle: key,
      type: 'cable',
      label: vlanSummary(cable) || undefined,
      class: cut.has(key) ? 'is-cut' : '',
      data: { id: key, port: cable.port, color: machine ? machineColor(machine) : undefined }
    }
  })
  return { nodes, edges }
}
