/**
 * What each machine of a lab run in the learner's browser boots as, read
 * from the run's session info, where ocf-core gives it per machine: its
 * cables, its relays (on the internet switch only), its layers, its apps when
 * it shows a desktop, its memory and console user.
 */
import type { ScenarioSessionInfo } from '../scenario/scenarioSessionService'
import { finishBrowserLabBuild, setConsoleUser, setMachineRun, type MachineRun } from './localMachine'

export interface BrowserLabMachine {
  terminal: string
  run: MachineRun
  /** The uid its console runs as; absent, root. */
  sessionUser?: number
}

export function browserLabMachines(info: ScenarioSessionInfo): BrowserLabMachine[] {
  const lab = info.lab
  if (!lab) return []
  const internetSwitches = new Set(lab.switches.filter(sw => sw.kind === 'internet').map(sw => sw.name))
  return lab.machines.map(machine => {
    // An older ocf-core gives the lab's cables only.
    const nics = machine.nics ?? lab.cables
      .filter(c => c.machine === machine.name)
      .map(c => ({ port: c.port, switch: c.switch, vlan: c.vlan, tagged_vlans: c.tagged_vlans, connected: c.connected ?? true }))
    return {
      terminal: machine.terminal_session_id,
      sessionUser: machine.session_user,
      run: {
        apps: machine.console?.kind === 'in_page_desktop' ? machine.apps ?? [] : null,
        memoryMiB: machine.memory_mib,
        // unkernel counts whole CPUs.
        cpus: machine.vcpu ? Math.max(1, Math.round(machine.vcpu)) : undefined,
        boot: info.machine_boot,
        relay: machine.relay,
        layers: machine.layers,
        templateLayer: machine.template_layer,
        lab: {
          run: info.id,
          agentTerminal: info.terminal_session_id ?? machine.terminal_session_id,
          name: machine.name,
          internetPort: nics.find(n => internetSwitches.has(n.switch))?.port,
          nics: nics.map(n => ({ port: n.port, switch: n.switch, vlan: n.vlan, taggedVlans: n.tagged_vlans, connected: n.connected }))
        }
      }
    }
  })
}

/** A run's machine when it is the only one: what the run's own fields say. */
function loneMachine(info: ScenarioSessionInfo): BrowserLabMachine {
  return {
    terminal: info.terminal_session_id ?? '',
    sessionUser: info.session_user,
    run: {
      apps: info.machine_display === 'desktop' ? info.machine_apps ?? [] : null,
      memoryMiB: info.machine_memory_mib,
      cpus: info.machine_cpus,
      boot: info.machine_boot,
      relay: info.relay,
      layers: info.layers,
      templateLayer: info.template_layer
    }
  }
}

/** What a page holds back from a run's machines, whatever the lab says. */
export interface BrowserRunLimits {
  withoutInternet?: boolean
  withoutDesktop?: boolean
}

/**
 * Tells this tab what each machine of a run in the browser boots as, and its
 * console's user, in one pass with no wait between: the run's agent reads the
 * run's machines as soon as its own is told, and boots them side by side.
 * Resolves to what the run's own machine was booted as, which an earlier
 * telling decides (setMachineRun).
 */
export function tellBrowserRun(info: ScenarioSessionInfo, limits: BrowserRunLimits = {}): Promise<MachineRun | undefined> {
  const lab = browserLabMachines(info)
  const machines = lab.length ? lab : [loneMachine(info)]
  const told = machines.map(({ terminal, run, sessionUser }) => {
    setConsoleUser(terminal, sessionUser)
    return { terminal, booted: setMachineRun(terminal, {
      ...run,
      apps: limits.withoutDesktop ? null : run.apps,
      relay: limits.withoutInternet ? undefined : run.relay
    }) }
  })
  return told.find(m => m.terminal === info.terminal_session_id)?.booted ?? Promise.resolve(undefined)
}

/**
 * The run is built (ocf-core's status has left provisioning): each machine of
 * a lab gives up its build NIC, as Incus removes it, whoever hosts the run:
 * its page, or the editor testing a check on it.
 */
export function browserRunBuilt(info: Pick<ScenarioSessionInfo, 'id' | 'lab'>): void {
  if (!info.lab) return
  finishBrowserLabBuild(info.id).catch(err => console.error('[lab network] build NIC not given up:', err))
}
