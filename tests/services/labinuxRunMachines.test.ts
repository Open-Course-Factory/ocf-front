/**
 * What each machine of a browser lab run boots as, read from the run's
 * session info: its ports and their cables, the port cabled to the internet,
 * its layers and its size.
 */
import { describe, it, expect } from 'vitest'
import { browserLabMachines } from '../../src/services/domain/terminal/labinuxRunMachines'
import type { ScenarioSessionInfo } from '../../src/services/domain/scenario/scenarioSessionService'

const BOOT = { jit: true, verbose: false, display: true, sound: true, append: '', console_hidden: false }
const RELAY = { urls: ['wss://relay.example/'], token: 'jwt' }

const info = {
  id: 'run-1', machine_boot: BOOT, relay: RELAY,
  lab: {
    allow_rewiring: true,
    machines: [
      { name: 'routeur', order: 1, kind: 'router', x: 0, y: 0, terminal_session_id: 'local-r', memory_mb: 512, vcpu: 1, layers: ['network'] },
      { name: 'poste', order: 0, kind: 'client', x: 0, y: 0, terminal_session_id: 'local-p', memory_mb: 256, vcpu: 0.5 }
    ],
    switches: [{ name: 'lan', kind: 'lab', x: 0, y: 0 }, { name: 'internet', kind: 'internet', x: 0, y: 0 }],
    cables: [
      { machine: 'poste', port: 'eth0', switch: 'lan' },
      { machine: 'routeur', port: 'eth0', switch: 'lan', vlan: 10, connected: false },
      { machine: 'routeur', port: 'wan', switch: 'internet' }
    ]
  }
} as unknown as ScenarioSessionInfo

describe('browserLabMachines', () => {
  it('gives each machine its ports, the internet one and its relays, its layers and its size', () => {
    const machines = browserLabMachines(info)
    expect(machines.map(m => m.terminal)).toEqual(['local-r', 'local-p'])
    expect(machines[0].run).toEqual({
      apps: null, memoryMiB: 512, cpus: 1, boot: BOOT, relay: RELAY,
      lab: {
        run: 'run-1', name: 'routeur', layers: ['network'], internetPort: 'wan',
        nics: [
          { port: 'eth0', switch: 'lan', vlan: 10, taggedVlans: undefined, connected: false },
          { port: 'wan', switch: 'internet', vlan: undefined, taggedVlans: undefined, connected: true }
        ]
      }
    })
  })

  it('gives a machine cabled only to the lab no relay, and the network layer its cables need when the run names none', () => {
    const poste = browserLabMachines(info)[1].run
    expect(poste.relay).toBeUndefined()
    expect(poste.cpus).toBe(1)
    expect(poste.lab).toMatchObject({ layers: ['network'], internetPort: undefined })
  })

  it('has nothing for a run without a lab', () => {
    expect(browserLabMachines({ id: 'run-2' } as ScenarioSessionInfo)).toEqual([])
  })
})
