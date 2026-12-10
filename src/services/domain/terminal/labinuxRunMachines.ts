/**
 * What each machine of a lab run in the learner's browser boots as, read
 * from the run's session info (its lab block): the cables of its ports, the
 * port cabled to the internet switch, its layers and its size.
 */
import type { ScenarioSessionInfo } from '../scenario/scenarioSessionService'
import type { MachineRun } from './localMachine'

// labinux-nic, which holds a machine's lab ports, comes with this layer.
const NETWORK_LAYER = 'network'

export function browserLabMachines(info: ScenarioSessionInfo): { terminal: string, run: MachineRun }[] {
  const lab = info.lab
  if (!lab) return []
  const internetSwitches = new Set(lab.switches.filter(sw => sw.kind === 'internet').map(sw => sw.name))
  return lab.machines.map(machine => {
    const cables = lab.cables.filter(c => c.machine === machine.name)
    const internetPort = cables.find(c => internetSwitches.has(c.switch))?.port
    const hasLabPorts = cables.some(c => !internetSwitches.has(c.switch))
    return {
      terminal: machine.terminal_session_id,
      run: {
        // A lab of several machines shows consoles: a desktop is one machine's (step 5b).
        apps: null,
        memoryMiB: machine.memory_mb,
        // unkernel counts whole CPUs.
        cpus: machine.vcpu ? Math.max(1, Math.round(machine.vcpu)) : undefined,
        boot: info.machine_boot,
        // The internet goes through the port cabled to it, and only there.
        relay: internetPort ? info.relay : undefined,
        lab: {
          run: info.id,
          name: machine.name,
          layers: machine.layers ?? (hasLabPorts ? [NETWORK_LAYER] : []),
          internetPort,
          nics: cables.map(c => ({ port: c.port, switch: c.switch, vlan: c.vlan, taggedVlans: c.tagged_vlans, connected: c.connected ?? true }))
        }
      }
    }
  })
}
