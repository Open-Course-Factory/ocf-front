/**
 * What each machine of a browser lab run boots as, read from the run's
 * session info: its cables, the one to the internet, its relays, layers,
 * memory and console user, as ocf-core gives them per machine.
 */
import { describe, it, expect } from 'vitest'
import { browserLabMachines } from '../../src/services/domain/terminal/labinuxRunMachines'
import type { ScenarioSessionInfo } from '../../src/services/domain/scenario/scenarioSessionService'

const BOOT = { jit: true, verbose: false, display: true, sound: true, append: '', console_hidden: false }
const RELAY = { urls: ['wss://relay.example/'], token: 'jwt' }

const info = {
  id: 'run-1', terminal_session_id: 'local-p', machine_boot: BOOT,
  lab: {
    allow_rewiring: true,
    machines: [
      {
        name: 'routeur', order: 1, kind: 'router', x: 0, y: 0, terminal_session_id: 'local-r', vcpu: 1,
        memory_mib: 1024, layers: ['network'], internet: true, relay: RELAY, session_user: 1000,
        nics: [
          { port: 'eth0', switch: 'lan', vlan: 10, connected: false },
          { port: 'wan', switch: 'internet', connected: true }
        ]
      },
      {
        name: 'poste', order: 0, kind: 'client', x: 0, y: 0, terminal_session_id: 'local-p', vcpu: 0.5,
        memory_mib: 1024, layers: ['network'], nics: [{ port: 'eth0', switch: 'lan', connected: true }]
      }
    ],
    switches: [{ name: 'lan', kind: 'lab', x: 0, y: 0 }, { name: 'internet', kind: 'internet', x: 0, y: 0 }],
    cables: []
  }
} as unknown as ScenarioSessionInfo

describe('browserLabMachines', () => {
  it('gives each machine its cables, its internet port and relays, its layers, memory and console user', () => {
    const [routeur] = browserLabMachines(info)
    expect(routeur).toEqual({
      terminal: 'local-r',
      sessionUser: 1000,
      run: {
        apps: null, memoryMiB: 1024, cpus: 1, boot: BOOT, relay: RELAY,
        lab: {
          run: 'run-1', agentTerminal: 'local-p', name: 'routeur', layers: ['network'], internetPort: 'wan',
          nics: [
            { port: 'eth0', switch: 'lan', vlan: 10, taggedVlans: undefined, connected: false },
            { port: 'wan', switch: 'internet', vlan: undefined, taggedVlans: undefined, connected: true }
          ]
        }
      }
    })
  })

  it('gives a machine cabled only to the lab no relay and no internet port, and its console to root', () => {
    const poste = browserLabMachines(info)[1]
    expect(poste.sessionUser).toBeUndefined()
    expect(poste.run.relay).toBeUndefined()
    expect(poste.run.cpus).toBe(1)
    expect(poste.run.lab?.internetPort).toBeUndefined()
  })

  it('boots as a desktop the machine whose console is one, with its apps, and the others as consoles', () => {
    const [routeur, poste] = info.lab!.machines
    const withDesktop = (apps?: string[]) => ({ ...info, lab: { ...info.lab!, machines: [routeur, { ...poste, apps, console: { kind: 'in_page_desktop' } }] } }) as ScenarioSessionInfo
    expect(browserLabMachines(withDesktop(['python'])).map(m => m.run.apps)).toEqual([null, ['python']])
    // ocf-core leaves out an empty list.
    expect(browserLabMachines(withDesktop())[1].run.apps).toEqual([])
  })

  it('gives a machine its template\'s prepared layer, when ocf-core offers one', () => {
    const layer = { url: 'https://builds.example/s/labinux-template-a-b.erofs', size: 13, on: ['a', 'b'] }
    const [routeur, poste] = info.lab!.machines
    const machines = browserLabMachines({ ...info, lab: { ...info.lab!, machines: [{ ...routeur, template_layer: layer }, poste] } } as ScenarioSessionInfo)
    expect(machines.map(m => m.run.lab?.templateLayer)).toEqual([layer, undefined])
  })

  it('falls back on the lab\'s cables when the run gives a machine no nics (an older ocf-core)', () => {
    const older = { ...info, lab: { ...info.lab!, machines: [{ name: 'poste', order: 0, kind: 'client', x: 0, y: 0, terminal_session_id: 'local-p' }], cables: [{ machine: 'poste', port: 'eth0', switch: 'lan', connected: false }] } } as ScenarioSessionInfo
    expect(browserLabMachines(older)[0].run.lab?.nics).toEqual([{ port: 'eth0', switch: 'lan', vlan: undefined, taggedVlans: undefined, connected: false }])
  })

  it('has nothing for a run without a lab', () => {
    expect(browserLabMachines({ id: 'run-2' } as ScenarioSessionInfo)).toEqual([])
  })
})
