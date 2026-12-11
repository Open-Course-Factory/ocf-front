/**
 * The lifecycle of the machine a run page shows, whatever runs it. The page
 * calls boot and start the same way for every runtime.
 *
 * - A machine on a server (console proxied through ocf-core) needs nothing
 *   from the page: ocf-core and tt-backend start, stop and sync it, and the
 *   page reads its state as before.
 * - A machine the page runs (console in_page: the learner's browser) boots in
 *   this tab: the page gives it the run's settings, runs its agent, serves its
 *   console to a popped-out window, asks before a reload takes it away, and
 *   says how its agent ended.
 */
import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import type { EndStateReason } from './useEndStateConfig'
import type { RunDescriptor } from '../types/runRuntime'
import type { MachineRelay, ScenarioSessionInfo } from '../services/domain/scenario/scenarioSessionService'
import { finishBrowserLabBuild, serveConsoleRelay, setConsoleUser, setMachineRun, startLocalAgent, stopMachineOf, type AgentEnd } from '../services/domain/terminal/localMachine'
import { browserLabMachines } from '../services/domain/terminal/labinuxRunMachines'

/** Whose run the page shows, and what the page does of its machine's end. */
export interface RunPage {
  /** What the run's agent signs in with: the account's token, or a visitor's. */
  token(): string | null | undefined
  /** The run is live: leaving the page would take its machine away. */
  isActive(): boolean
  /** The machine was replaced by an empty one (a reload): rebuild the run at its step. */
  rebuild(): void
  /** The run ended on the server: read what became of it. */
  reload(): void
  /** The machine cannot boot in this browser: free what the run holds on the server. */
  giveBack(): void
  /** Nobody comes back to this run: its machine goes with the page, unasked, and not before. */
  freesMachine?: boolean
  /** The run's machine never reaches the internet, whatever its lab says. */
  withoutInternet?: boolean
  /** The run shows its console, whatever desktop its lab has. */
  withoutDesktop?: boolean
}

export interface RunRuntimeHandle {
  /** The machine shows a desktop rather than a console. */
  desktop: Ref<boolean>
  /** What ended the machine, for the page's banner; null while it runs. */
  ended: Ref<{ reason: EndStateReason, detail?: string } | null>
  /** Gives the machine the run's settings, once the run is read. */
  boot(run: ScenarioSessionInfo): Promise<void>
  /** Starts the machine's side of the run, once its id is known. */
  start(runId: string): void
}

// How an agent's end reads on the page; an end not listed is the server's.
const END_STATES: Partial<Record<AgentEnd, EndStateReason>> = {
  other_tab: 'open_elsewhere',
  boot_failed: 'machine_failed',
  boot_too_slow: 'machine_too_slow',
  crashed: 'machine_crashed',
  halted: 'machine_halted'
}

type MachineLifecycle = Pick<RunRuntimeHandle, 'boot' | 'start'> & { stop(): void }

// ocf-core and tt-backend run it; the page only reads its state.
const serverRun: MachineLifecycle = {
  boot: async () => {},
  start: () => {},
  stop: () => {}
}

function pageRun(terminal: string, page: RunPage, desktop: Ref<boolean>, ended: RunRuntimeHandle['ended']): MachineLifecycle {
  let agent: { stop(): void } | null = null
  // A popped-out terminal reaches this tab's machine through this page.
  const stopRelay = serveConsoleRelay(terminal)
  // The browser asks before a reload or a close takes the machine away.
  const askBeforeLeaving = (event: BeforeUnloadEvent) => {
    if (page.isActive() && !page.freesMachine && !ended.value) event.preventDefault()
  }
  window.addEventListener('beforeunload', askBeforeLeaving)

  // A machine that cannot boot gives its terminal back at once, as Stop does,
  // so the run's budget is free and the run can be rebuilt from a browser
  // that can run it.
  function onAgentEnd(why: AgentEnd, detail?: string) {
    if (why === 'lost') return page.rebuild()
    const reason = END_STATES[why]
    if (!reason) return page.reload()
    ended.value = { reason, detail }
    // The page says what to do about it; the reason itself helps only us.
    if (why === 'boot_too_slow') console.error('[local machine]', detail)
    if (why === 'boot_failed' || why === 'boot_too_slow') page.giveBack()
  }

  const relayOf = ({ relay }: { relay?: MachineRelay }) => page.withoutInternet ? undefined : relay

  return {
    async boot(run) {
      if (run.terminal_session_id !== terminal) return
      // A lab run of several machines: each one boots in this page, the
      // agent builds the run on all of them, and each tab opens its console.
      const labMachines = browserLabMachines(run)
      if (labMachines.length > 0) {
        for (const machine of labMachines) {
          setConsoleUser(machine.terminal, machine.sessionUser)
          const booted = await setMachineRun(machine.terminal, { ...machine.run, relay: relayOf(machine.run) })
          if (machine.terminal === terminal) desktop.value = booted.apps !== null
        }
        // Built: each machine gives up its build NIC, as Incus removes it.
        if (run.status !== 'provisioning') {
          finishBrowserLabBuild(run.id).catch(err => console.error('[lab network] build NIC not given up:', err))
        }
        return
      }
      // The machine opens its console itself, as the run's user.
      setConsoleUser(terminal, run.session_user)
      // What the machine was booted with decides, not this read: a scenario
      // edited since keeps its machine until the run is rebuilt.
      const booted = await setMachineRun(terminal, {
        apps: run.machine_display === 'desktop' && !page.withoutDesktop ? run.machine_apps ?? [] : null,
        memoryMiB: run.machine_memory_mib,
        cpus: run.machine_cpus,
        boot: run.machine_boot,
        relay: relayOf(run),
        layers: run.layers,
        templateLayer: run.template_layer
      })
      desktop.value = booted.apps !== null
    },
    // The agent connects as soon as the run is known, not when the console
    // opens: the run's setup is built through it while the console is held.
    start(runId) {
      if (agent) return
      agent = page.freesMachine
        ? startLocalAgent(runId, terminal, page.token(), onAgentEnd, undefined, { keepEndedMachine: true })
        : startLocalAgent(runId, terminal, page.token(), onAgentEnd)
    },
    stop() {
      window.removeEventListener('beforeunload', askBeforeLeaving)
      stopRelay()
      agent?.stop()
      if (page.freesMachine) stopMachineOf(terminal)
    }
  }
}

/** terminal: the run's, '' until the page knows it. */
export function useRunRuntime(terminal: () => string, describe: () => RunDescriptor, page: RunPage): RunRuntimeHandle {
  const desktop = ref(false)
  const ended: RunRuntimeHandle['ended'] = ref(null)
  let lifecycle = serverRun

  // A machine whose console is in this page is this page's to run. Read as
  // soon as the page knows, and never undone: a run does not move.
  watch(() => terminal() !== '' && describe().console.kind === 'in_page', inPage => {
    if (inPage && lifecycle === serverRun) lifecycle = pageRun(terminal(), page, desktop, ended)
  }, { immediate: true, flush: 'sync' })

  onBeforeUnmount(() => lifecycle.stop())

  return {
    desktop,
    ended,
    boot: run => lifecycle.boot(run),
    start: runId => lifecycle.start(runId)
  }
}
