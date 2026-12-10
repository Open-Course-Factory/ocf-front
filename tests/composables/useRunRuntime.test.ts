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
  agentStop: vi.fn(), start: vi.fn(), consoleUser: vi.fn(), relay: vi.fn(), stopRelay: vi.fn(), run: vi.fn(), paste: vi.fn()
}))
vi.mock('../../src/services/domain/terminal/localMachine', () => ({
  startLocalAgent: (...a: unknown[]) => { machine.start(...a); return { stop: machine.agentStop } },
  setConsoleUser: (...a: unknown[]) => machine.consoleUser(...a),
  setMachineRun: async (terminal: string, run: { apps: string[] | null }) => { machine.run(terminal, run); return run },
  pasteOnDesktop: (...a: unknown[]) => machine.paste(...a),
  serveConsoleRelay: (...a: unknown[]) => { machine.relay(...a); return machine.stopRelay }
}))
const deleteSession = vi.fn().mockResolvedValue({})
vi.mock('../../src/services/domain/terminal/terminalService', () => ({
  terminalService: { deleteSession: (...a: unknown[]) => deleteSession(...a) }
}))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ secretToken: 'tok' }) }))

import { useRunRuntime, type RunRuntimeHandle } from '../../src/composables/useRunRuntime'

const page = { isActive: () => true, rebuild: vi.fn(), reload: vi.fn() }

function useIn(terminal: string, sent: Parameters<typeof describeRun>[1] = null) {
  let handle!: RunRuntimeHandle
  const wrapper = mount(defineComponent({
    setup() {
      handle = useRunRuntime(terminal, () => describeRun(terminal, sent), page)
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
    expect(handle.paste('ls')).toBe(true)
    expect(machine.paste).toHaveBeenCalledWith('term-1', 'ls')

    handle.start('run-1')
    handle.start('run-1')
    expect(machine.start).toHaveBeenCalledTimes(1)
    expect(machine.start).toHaveBeenCalledWith('run-1', 'term-1', 'tok', expect.any(Function))

    const leaving = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(leaving)
    expect(leaving.defaultPrevented).toBe(true)

    wrapper.unmount()
    expect(machine.agentStop).toHaveBeenCalled()
    expect(machine.stopRelay).toHaveBeenCalled()
  })

  it('says how the agent ended, and gives back the terminal of a machine that could not boot', () => {
    const { handle } = useIn('term-1', { runtime: 'local', console: { kind: 'in_page' } })
    handle.start('run-1')
    const onEnd = machine.start.mock.calls[0][3] as (why: string, detail?: string) => void

    onEnd('boot_failed', 'no JSPI')
    expect(handle.ended.value).toEqual({ reason: 'machine_failed', detail: 'no JSPI' })
    expect(deleteSession).toHaveBeenCalledWith('term-1')
    onEnd('lost')
    expect(page.rebuild).toHaveBeenCalled()
    onEnd('ended')
    expect(page.reload).toHaveBeenCalled()
  })

  it('boots every machine of a lab run in this page, each with its own settings and the run\'s user', async () => {
    const { handle } = useIn('local-p', { runtime: 'local', console: { kind: 'in_page' } })
    await handle.boot({
      id: 'run-9', terminal_session_id: 'local-p', session_user: 1000,
      lab: {
        allow_rewiring: true,
        machines: [
          { name: 'poste', order: 0, kind: 'client', x: 0, y: 0, terminal_session_id: 'local-p', memory_mb: 256 },
          { name: 'routeur', order: 1, kind: 'router', x: 0, y: 0, terminal_session_id: 'local-r', memory_mb: 512 }
        ],
        switches: [{ name: 'lan', kind: 'lab', x: 0, y: 0 }],
        cables: [{ machine: 'poste', port: 'eth0', switch: 'lan' }, { machine: 'routeur', port: 'eth0', switch: 'lan' }]
      }
    } as never)
    expect(machine.consoleUser.mock.calls).toEqual([['local-p', 1000], ['local-r', 1000]])
    expect(machine.run.mock.calls.map(c => [c[0], c[1].lab?.name, c[1].memoryMiB])).toEqual([['local-p', 'poste', 256], ['local-r', 'routeur', 512]])
    expect(handle.desktop.value).toBe(false)
  })

  it('leaves a machine on a server to ocf-core', async () => {
    const { handle } = useIn('term-1', { runtime: 'incus' })
    await handle.boot({ terminal_session_id: 'term-1', machine_display: 'desktop' } as never)
    handle.start('run-1')
    expect(machine.relay).not.toHaveBeenCalled()
    expect(machine.run).not.toHaveBeenCalled()
    expect(machine.start).not.toHaveBeenCalled()
    expect(handle.desktop.value).toBe(false)
    expect(handle.paste('ls')).toBe(false)
  })
})
