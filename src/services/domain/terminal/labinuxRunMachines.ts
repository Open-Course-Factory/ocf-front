/**
 * What each machine of a lab run in the learner's browser boots as, read
 * from the run's session info, where ocf-core gives it per machine: its
 * cables, its relays (on the internet switch only), its layers, its apps when
 * it shows a desktop, its memory and console user.
 */
import type { ScenarioSessionInfo } from '../scenario/scenarioSessionService'
import type { MachineRun } from './localMachine'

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
        lab: {
          run: info.id,
          agentTerminal: info.terminal_session_id ?? machine.terminal_session_id,
          name: machine.name,
          layers: machine.layers ?? [],
          templateLayer: machine.template_layer,
          internetPort: nics.find(n => internetSwitches.has(n.switch))?.port,
          nics: nics.map(n => ({ port: n.port, switch: n.switch, vlan: n.vlan, taggedVlans: n.tagged_vlans, connected: n.connected }))
        }
      }
    }
  })
}
