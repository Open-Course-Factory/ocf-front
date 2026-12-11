/**
 * What a page follows of the run it shows, whoever plays it: its status, its
 * lab, its console and its preparation, from ocf-core's answers.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

const machine = vi.hoisted(() => ({ start: vi.fn(), run: vi.fn(), stop: vi.fn() }))
vi.mock('../../src/services/domain/terminal/localMachine', () => ({
  startLocalAgent: (...a: unknown[]) => { machine.start(...a); return { stop: vi.fn() } },
  setConsoleUser: vi.fn(),
  setMachineRun: async (terminal: string, run: unknown) => { machine.run(terminal, run); return run },
  finishBrowserLabBuild: async () => {},
  serveConsoleRelay: () => () => {},
  stopMachineOf: machine.stop
}))

import { useLabRun, type LabRun } from '../../src/composables/useLabRun'

const page = { token: () => 'tok', isActive: () => true, rebuild: vi.fn(), reload: vi.fn(), giveBack: vi.fn() }
const answer = (over: object = {}) => ({
  id: 'run-1', status: 'provisioning', provisioning_phase: 'setup_script', terminal_session_id: 'term-1', runtime: 'local', console: { kind: 'in_page' }, ...over
}) as never

let run: LabRun
let wrapper: ReturnType<typeof mount>
const terminal = ref('term-1')
function follow() {
  wrapper = mount(defineComponent({ setup: () => { run = useLabRun({ terminal: () => terminal.value, page }); return () => h('div') } }))
}

describe('useLabRun', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    terminal.value = 'term-1'
    follow()
  })
  afterEach(() => {
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('holds the console until the run is built, and says so', async () => {
    await run.take(answer())
    expect(run).toMatchObject({ id: 'run-1', status: 'provisioning', phase: 'setup_script', isProvisioning: true, isBuilding: true, consoleHeld: true })
    await run.take(answer({ status: 'active', provisioning_phase: '' }))
    expect(run).toMatchObject({ isBuilding: false, consoleHeld: false })
  })

  it('keeps a failed launch\'s preparation on screen, with no console on its machines', async () => {
    await run.take(answer({ status: 'setup_failed', provisioning_phase: '', preparation: { machines: [{ terminal_session_id: 'term-1', state: 'failed' }] } }))
    expect(run.preparation?.parts.at(-1)).toMatchObject({ state: 'failed' })
    expect(run).toMatchObject({ isProvisioning: false, isBuilding: true, consoleHeld: true })
  })

  it('leaves a step\'s setup to the panel that reports it', async () => {
    await run.take(answer({ status: 'active', provisioning_phase: '' }))
    run.follow('provisioning')
    await run.take(answer({ provisioning_phase: 'step_setup' }))
    expect(run).toMatchObject({ isProvisioning: true, phase: '', isBuilding: false })
  })

  it('starts the machine\'s agent once both the run and its terminal are known', async () => {
    wrapper.unmount()
    terminal.value = ''
    follow()
    await run.take(answer({ terminal_session_id: undefined }))
    await flushPromises()
    expect(machine.start).not.toHaveBeenCalled()
    terminal.value = 'term-1'
    await run.take(answer())
    await flushPromises()
    expect(machine.start).toHaveBeenCalledWith('run-1', 'term-1', 'tok', expect.any(Function))
  })

  it('names the lab\'s machines, the main one first, and hides the machine of a lab that shows none', async () => {
    const m = (name: string, order: number) => ({ name, order, kind: 'server', x: 0, y: 0, terminal_session_id: name })
    await run.take(answer({ lab: { allow_rewiring: false, machines: [m('web', 1), m('router', 0)], switches: [], cables: [] }, machine_display: 'none' }))
    expect(run).toMatchObject({ machineNames: ['router', 'web'], machineHidden: false })
    await run.take(answer({ machine_display: 'none' }))
    expect(run).toMatchObject({ machineNames: [], machineHidden: true })
  })

  it('reads again once, however many times it is asked, and not after the page is gone', async () => {
    const read = vi.fn()
    run.readAgainIn(1000, read)
    run.readAgainIn(1000, read)
    await vi.advanceTimersByTimeAsync(1000)
    expect(read).toHaveBeenCalledTimes(1)
    run.readAgainIn(1000, read)
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(1000)
    expect(read).toHaveBeenCalledTimes(1)
  })
})
