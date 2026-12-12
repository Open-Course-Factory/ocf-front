/**
 * The lifecycle of a run page's machine, whatever runs it. A machine the page
 * runs boots here: its settings, its agent, its console relay, and how its
 * agent ended. A machine on a server needs none of that from the page.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { describeRun } from '../../src/services/domain/terminal/runDescriptor'

const machine = vi.hoisted(() => ({
  agentStop: vi.fn(), start: vi.fn(), consoleUser: vi.fn(), relay: vi.fn(), stopRelay: vi.fn(), run: vi.fn(), finish: vi.fn(), stop: vi.fn()
}))
vi.mock('../../src/services/domain/terminal/localMachine', () => ({
  startLocalAgent: (...a: unknown[]) => { machine.start(...a); return { stop: machine.agentStop } },
  setConsoleUser: (...a: unknown[]) => machine.consoleUser(...a),
  setMachineRun: async (terminal: string, run: { apps: string[] | null }) => { machine.run(terminal, run); return run },
  stopMachineOf: (...a: unknown[]) => machine.stop(...a),
  finishBrowserLabBuild: async (...a: unknown[]) => machine.finish(...a),
  serveConsoleRelay: (...a: unknown[]) => { machine.relay(...a); return machine.stopRelay }
}))

import { useRunRuntime, type RunPage, type RunRuntimeHandle } from '../../src/composables/useRunRuntime'

const page = { token: () => 'tok', isActive: () => true, rebuild: vi.fn(), reload: vi.fn(), giveBack: vi.fn() }

function useIn(terminal: string, sent: Parameters<typeof describeRun>[1] = null, settings: Partial<RunPage> = {}) {
  let handle!: RunRuntimeHandle
  const wrapper = mount(defineComponent({
    setup() {
      handle = useRunRuntime(() => terminal, () => describeRun(terminal, sent), { ...page, ...settings })
      return () => h('div')
    }
  }))
  return { wrapper, handle }
}

describe('useRunRuntime', () => {
  beforeEach(() => vi.clearAllMocks())

  it('boots a machine the page runs, starts its agent once, and stops it all on leaving', async () => {
    const { wrapper, handle } = useIn('term-1', { runtime: 'local', console: { kind: 'in_page' } })
    expect(machine.relay).toHaveBeenCalledWith('term-1')

    await handle.boot({ terminal_session_id: 'term-1', session_user: 1000, machine_display: 'desktop', machine_apps: ['python'] } as never)
    expect(machine.consoleUser).toHaveBeenCalledWith('term-1', 1000)
    expect(handle.desktop.value).toBe(true)

    handle.start('run-1')
    handle.start('run-1')
    expect(machine.start).toHaveBeenCalledTimes(1)
    expect(machine.start).toHaveBeenCalledWith('run-1', 'term-1', 'tok', expect.any(Function))

    const leaving = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(leaving)
    expect(leaving.defaultPrevented).toBe(true)

    wrapper.unmount()
    expect(machine.agentStop).toHaveBeenCalled()
    // The learner may come back to the run in this tab: its machine stays.
    expect(machine.stop).not.toHaveBeenCalled()
    expect(machine.stopRelay).toHaveBeenCalled()
  })

  it('gives a machine alone in its lab the layers ocf-core says it boots over the base', async () => {
    const { handle } = useIn('term-1', { runtime: 'local', console: { kind: 'in_page' } })
    const template_layer = { url: 'https://builds.example/s/labinux-template-a-b.erofs', size: 13, on: ['a', 'b'] }
    await handle.boot({ terminal_session_id: 'term-1', layers: ['network'], template_layer } as never)
    expect(machine.run.mock.calls[0][1]).toMatchObject({ layers: ['network'], templateLayer: template_layer })
  })

  it('says how the agent ended, and gives back the terminal of a machine that could not boot', () => {
    const { handle } = useIn('term-1', { runtime: 'local', console: { kind: 'in_page' } })
    handle.start('run-1')
    const onEnd = machine.start.mock.calls[0][3] as (why: string, detail?: string) => void

    onEnd('boot_failed', 'no JSPI')
    expect(handle.ended.value).toEqual({ reason: 'machine_failed', detail: 'no JSPI' })
    expect(page.giveBack).toHaveBeenCalled()
    onEnd('lost')
    expect(page.rebuild).toHaveBeenCalled()
    onEnd('ended')
    expect(page.reload).toHaveBeenCalled()
  })

  it('boots every machine of a lab run in this page, each with its own settings and console user, and ends its build once built', async () => {
    const { handle } = useIn('local-p', { runtime: 'local', console: { kind: 'in_page' } })
    const run = (status: string) => ({
      id: 'run-9', status, terminal_session_id: 'local-p',
      lab: {
        allow_rewiring: true,
        machines: [
          { name: 'poste', order: 0, kind: 'client', x: 0, y: 0, terminal_session_id: 'local-p', memory_mib: 1024, nics: [{ port: 'eth0', switch: 'lan', connected: true }] },
          { name: 'routeur', order: 1, kind: 'router', x: 0, y: 0, terminal_session_id: 'local-r', memory_mib: 2048, session_user: 1000, nics: [{ port: 'eth0', switch: 'lan', connected: true }] }
        ],
        switches: [{ name: 'lan', kind: 'lab', x: 0, y: 0 }],
        cables: []
      }
    }) as never
    await handle.boot(run('provisioning'))
    expect(machine.consoleUser.mock.calls).toEqual([['local-p', undefined], ['local-r', 1000]])
    expect(machine.run.mock.calls.map(c => [c[0], c[1].lab?.name, c[1].memoryMiB])).toEqual([['local-p', 'poste', 1024], ['local-r', 'routeur', 2048]])
    expect(handle.desktop.value).toBe(false)
    expect(machine.finish).not.toHaveBeenCalled()

    await handle.boot(run('active'))
    expect(machine.finish).toHaveBeenCalledWith('run-9')
  })

  it('tells every machine of a lab run before waiting on any, so they boot side by side', () => {
    const { handle } = useIn('local-p', { runtime: 'local', console: { kind: 'in_page' } })
    void handle.boot({
      id: 'run-9', status: 'provisioning', terminal_session_id: 'local-p',
      lab: {
        allow_rewiring: true, switches: [], cables: [],
        machines: ['local-p', 'local-r'].map((terminal, order) => ({ name: terminal, order, kind: 'client', x: 0, y: 0, terminal_session_id: terminal }))
      }
    } as never)
    expect(machine.run.mock.calls.map(c => c[0])).toEqual(['local-p', 'local-r'])
  })

  it('boots the run\'s own machine when its lab block lists no machine', async () => {
    const { handle } = useIn('local-p', { runtime: 'local', console: { kind: 'in_page' } })
    await handle.boot({ id: 'run-9', status: 'provisioning', terminal_session_id: 'local-p', lab: { allow_rewiring: false, switches: [], cables: [], machines: [] } } as never)
    expect(machine.run.mock.calls.map(c => c[0])).toEqual(['local-p'])
  })

  it('shows the page\'s own machine of a lab run as a desktop when its console is one, whatever the other machines show', async () => {
    const run = (shown: Record<string, string>) => ({
      id: 'run-9', status: 'provisioning', terminal_session_id: 'local-p',
      lab: {
        allow_rewiring: true, switches: [], cables: [],
        machines: Object.entries(shown).map(([terminal, kind], order) =>
          ({ name: terminal, order, kind: 'client', x: 0, y: 0, terminal_session_id: terminal, console: { kind } }))
      }
    }) as never
    const main = useIn('local-p', { runtime: 'local', console: { kind: 'in_page' } }).handle
    await main.boot(run({ 'local-p': 'in_page_desktop', 'local-r': 'in_page' }))
    expect(main.desktop.value).toBe(true)

    const other = useIn('local-p', { runtime: 'local', console: { kind: 'in_page' } }).handle
    await other.boot(run({ 'local-p': 'in_page', 'local-r': 'in_page_desktop' }))
    expect(other.desktop.value).toBe(false)
  })

  it('leaves a machine on a server to ocf-core', async () => {
    const { handle } = useIn('term-1', { runtime: 'incus' })
    await handle.boot({ terminal_session_id: 'term-1', machine_display: 'desktop' } as never)
    handle.start('run-1')
    expect(machine.relay).not.toHaveBeenCalled()
    expect(machine.run).not.toHaveBeenCalled()
    expect(machine.start).not.toHaveBeenCalled()
    expect(handle.desktop.value).toBe(false)
  })

  it('frees the machine with the page for a run nobody comes back to, which keeps it until then', async () => {
    const { wrapper, handle } = useIn('term-1', { runtime: 'local', console: { kind: 'in_page' } }, { freesMachine: true })
    handle.start('run-1')
    expect(machine.start.mock.calls[0][5]).toEqual({ keepEndedMachine: true })
    const leaving = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(leaving)
    expect(leaving.defaultPrevented).toBe(false)
    wrapper.unmount()
    expect(machine.stop).toHaveBeenCalledWith('term-1')
  })

  it('gives no way to the internet to a run that may have none', async () => {
    const { handle } = useIn('term-1', { runtime: 'local', console: { kind: 'in_page' } }, { withoutInternet: true })
    await handle.boot({ terminal_session_id: 'term-1', relay: { urls: ['wss://relay.example'], token: 'r' } } as never)
    expect(machine.run.mock.calls[0][1].relay).toBeUndefined()
  })
})
