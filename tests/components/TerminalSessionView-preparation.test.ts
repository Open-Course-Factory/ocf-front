/**
 * The run page while ocf-core builds the run: what each machine is doing,
 * under every machine's tab, until the lab opens by itself; and once the
 * launch failed, which machine failed and Retry.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'

const fake = vi.hoisted(() => ({ run: {} as any, query: {} as Record<string, string>, terminalState: 'running' }))
vi.mock('axios', () => ({
  default: {
    get: vi.fn(async () => ({ data: [{ session_id: 'term-a', state: fake.terminalState, expires_at: '2099-01-01T00:00:00Z', name: 'Lab' }] })),
    post: vi.fn().mockResolvedValue({ data: {} }),
    defaults: { baseURL: '', headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
const router = { push: vi.fn(), replace: vi.fn(), resolve: () => ({ name: 'ClassScenarios', meta: { requiresAuth: true } }) }
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: 'term-a' }, query: fake.query }),
  useRouter: () => router,
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))
const calls: string[] = []
const service = vi.hoisted(() => ({
  getSessionByTerminal: vi.fn(), abandonSession: vi.fn(), launchScenario: vi.fn(), previewScenario: vi.fn(), getMyScenarioSessions: vi.fn()
}))
vi.mock('../../src/services/domain/scenario', () => ({ scenarioSessionService: service }))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userId: 'u', userRoles: ['Member'], secretToken: 'tok' }) }))

import TerminalSessionView from '../../src/components/Pages/TerminalSessionView.vue'

const WorkspaceStub = defineComponent({
  name: 'LabRunWorkspace',
  props: ['covered', 'consoleHeld'],
  setup: (_, { slots }) => () => h('div', slots.default?.())
})
const ConsoleStub = defineComponent({
  name: 'TerminalSessionPanel',
  props: ['holdConsole'],
  setup: (_, { slots }) => () => h('div', { 'data-testid': 'console' }, slots['console-overlay']?.())
})
const PanelStub = defineComponent({ name: 'ScenarioPanel', emits: ['scenario-info-loaded', 'session-status'], setup: () => () => h('div') })

const machine = (name: string, order: number) => ({ name, order, kind: 'server', x: 0, y: 0, terminal_session_id: `term-${name}`, console: { kind: 'proxied', url: '' } })
const lab = {
  allow_rewiring: false,
  machines: [machine('a', 0), machine('b', 1)],
  switches: [{ name: 'lan', kind: 'lab', x: 0, y: 0 }],
  cables: [{ machine: 'a', port: 'eth0', switch: 'lan' }]
}
const building = (a?: string, b?: string, over: object = {}) => ({
  id: 'run-1', scenario_id: 'sc-1', terminal_session_id: 'term-a', current_step: 1, status: 'provisioning', provisioning_phase: 'setup_script',
  scenario_text: { title: 'Mon lab' }, lab,
  preparation: { elapsed_seconds: 4, machines: [{ name: 'a', terminal_session_id: 'term-a', state: a }, { name: 'b', terminal_session_id: 'term-b', state: b }] },
  ...over
})
const failed = (over: object = {}) => building('ready', 'failed', { status: 'setup_failed', provisioning_phase: '', ...over })
const built = { ...building(), status: 'active', provisioning_phase: '', preparation: undefined }

let wrapper: ReturnType<typeof mountView>
function mountView() {
  setActivePinia(createPinia())
  return mount(TerminalSessionView, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: {
        Teleport: true, TerminalSessionPanel: ConsoleStub, ScenarioPanel: PanelStub, LabRunWorkspace: WorkspaceStub, AccountMenu: true, CommandHistory: true,
        BaseModal: { props: ['visible'], template: '<div v-if="visible"><slot /><slot name="footer" /></div>' },
        'router-link': { template: '<a><slot /></a>' }
      }
    }
  })
}
async function open(run: object) {
  fake.run = run
  wrapper = mountView()
  await flushPromises()
}
const read = async (ms: number) => { await vi.advanceTimersByTimeAsync(ms); await flushPromises() }
const lines = () => wrapper.findAll('[data-testid="lab-preparation-part"]').map(l => l.text())
const screen = () => wrapper.find('[data-testid="lab-preparation"]')

describe('TerminalSessionView — a run being prepared', () => {
  beforeEach(() => {
    // Timers only: a faked clock breaks vue-i18n's message compilation.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })
    localStorage.clear()
    fake.query = {}
    fake.terminalState = 'running'
    calls.length = 0
    router.push.mockReset()
    router.replace.mockReset()
    service.getSessionByTerminal.mockReset().mockImplementation(async () => fake.run)
    service.abandonSession.mockReset().mockImplementation(async () => { calls.push('abandon') })
    service.launchScenario.mockReset().mockImplementation(async () => { calls.push('launch'); return { terminal_session_id: 'term-new', scenario_session_id: 'run-2', status: 'provisioning' } })
    service.previewScenario.mockReset().mockResolvedValue({ terminal_session_id: 'term-new', scenario_session_id: 'run-2', status: 'provisioning' })
    service.getMyScenarioSessions.mockReset().mockResolvedValue([{ id: 'run-1', scenario_id: 'sc-1', organization_id: 'org-1', locale: 'fr', current_step: 3 }])
  })
  afterEach(() => {
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('says what each machine is doing, under every tab, and keeps up with ocf-core every 2 s', async () => {
    await open(building('setup'))
    expect(screen().text()).toContain('Preparing the lab "Mon lab"')
    expect(lines()).toEqual([expect.stringContaining('Switch lan created'), expect.stringContaining('Installing the lab\'s tools'), expect.stringContaining('Starting the machine')])
    expect(wrapper.getComponent(WorkspaceStub).props()).toMatchObject({ covered: true, consoleHeld: true })

    fake.run = building('ready', 'setup')
    await read(2000)
    expect(lines()[1]).toContain('Machine ready')
  })

  it('goes on from the click on the launcher, not from zero', async () => {
    history.replaceState({ ...history.state, askedAt: Date.now() - 90_000 }, '')
    try {
      await open(building('setup'))
    } finally {
      history.replaceState({ ...history.state, askedAt: undefined }, '')
    }
    expect(screen().text()).toContain('1:30')
  })

  it('opens the lab by itself once it is built', async () => {
    await open(building('setup'))
    fake.run = built
    await read(2000)
    expect(wrapper.find('[data-testid="scenario-provisioning-overlay"]').exists()).toBe(false)
    expect(wrapper.getComponent(WorkspaceStub).props()).toMatchObject({ covered: false, consoleHeld: false })
  })

  it('keeps the briefing for when the lab is ready: it would hide the preparation and start the lab\'s clock', async () => {
    await open(building('setup'))
    wrapper.getComponent(PanelStub).vm.$emit('scenario-info-loaded', { id: 'sc-1', title: 'Mon lab', intro_text: 'Bienvenue' })
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-briefing"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="briefing-toggle"]').attributes('disabled')).toBeDefined()
    fake.run = built
    await read(2000)
    expect(wrapper.find('[data-testid="scenario-briefing"]').exists()).toBe(true)
  })

  it('names the machine that failed, stays there, and opens no console', async () => {
    await open(building('ready', 'setup'))
    fake.run = failed()
    fake.terminalState = 'deleted'
    await read(2000)
    expect(lines()[2]).toContain('The installation stopped on an error')
    expect(wrapper.getComponent(WorkspaceStub).props()).toMatchObject({ covered: true, consoleHeld: true })
  })

  it('relaunches the whole lab on Retry, in the run\'s organization and language, in place of the failed run', async () => {
    await open(failed())
    await wrapper.get('[data-testid="lab-preparation-retry"]').trigger('click')
    await flushPromises()
    expect(calls).toEqual(['abandon', 'launch'])
    expect(service.launchScenario).toHaveBeenCalledWith('sc-1', { organization_id: 'org-1', locale: 'fr' })
    expect(router.replace).toHaveBeenCalledWith(expect.objectContaining({ params: { sessionId: 'term-new' } }))
  })

  it('relaunches once, however many times Retry is clicked', async () => {
    await open(failed())
    const retry = wrapper.get('[data-testid="lab-preparation-retry"]')
    await Promise.all([retry.trigger('click'), retry.trigger('click')])
    await flushPromises()
    expect(service.launchScenario).toHaveBeenCalledTimes(1)
  })

  it('shows the launch under way while it is asked, and Retry again if it is refused', async () => {
    let refuse!: (err: Error) => void
    service.launchScenario.mockImplementation(() => new Promise((_, reject) => { refuse = reject }))
    await open(failed())
    await wrapper.get('[data-testid="lab-preparation-retry"]').trigger('click')
    await flushPromises()
    expect(lines()).toEqual([expect.stringContaining('Creating the switch lan'), expect.stringMatching(/^a.*Starting the machine/), expect.stringMatching(/^b.*Starting the machine/)])
    expect(wrapper.find('[data-testid="provisioning-cancel"]').exists()).toBe(false)
    refuse(new Error('refused'))
    await flushPromises()
    expect(wrapper.find('[data-testid="lab-preparation-retry"]').exists()).toBe(true)
  })

  it('keeps the lines of the launch under way when the run it replaces is read as abandoned', async () => {
    service.launchScenario.mockImplementation(() => new Promise(() => {}))
    await open(building('setup', 'failed'))
    await wrapper.get('[data-testid="lab-preparation-retry"]').trigger('click')
    fake.run = { ...built, status: 'abandoned' }
    await read(2000)
    expect(lines()).toHaveLength(3)
    expect(lines()[2]).toContain('Starting the machine')
  })

  it('relaunches an author\'s preview as a preview, at its step, with the way back to the editor', async () => {
    fake.query = { returnTo: '/scenario-editor?scenarioId=sc-1' }
    service.getMyScenarioSessions.mockResolvedValue([{ id: 'run-1', scenario_id: 'sc-1', is_preview: true, current_step: 3 }])
    await open(failed({ is_preview: true }))
    await wrapper.get('[data-testid="lab-preparation-retry"]').trigger('click')
    await flushPromises()
    expect(service.launchScenario).not.toHaveBeenCalled()
    expect(service.previewScenario).toHaveBeenCalledWith('sc-1', { organization_id: undefined, from_step_order: 3 })
    expect(router.replace).toHaveBeenCalledWith(expect.objectContaining({ query: { returnTo: '/scenario-editor?scenarioId=sc-1' } }))
  })

  it('cancels a launch: the run is abandoned and the page goes back to the labs', async () => {
    await open(building('setup'))
    await wrapper.get('[data-testid="provisioning-cancel"]').trigger('click')
    await flushPromises()
    expect(service.abandonSession).toHaveBeenCalledWith('run-1')
    expect(router.push).toHaveBeenCalledWith({ name: 'MyLabs' })
  })

  it('cancels a launch back to the page the person came from', async () => {
    window.history.replaceState({ back: '/classes/g-1/labs' }, '')
    try {
      await open(building('setup'))
      await wrapper.get('[data-testid="provisioning-cancel"]').trigger('click')
      await flushPromises()
      expect(router.push).toHaveBeenCalledWith('/classes/g-1/labs')
    } finally {
      window.history.replaceState(null, '')
    }
  })

  it('offers no Cancel on a rebuild, which would lose the learner\'s progress', async () => {
    await open(building('setup', undefined, { provisioning_phase: 'replay' }))
    expect(screen().exists()).toBe(true)
    expect(wrapper.find('[data-testid="provisioning-cancel"]').exists()).toBe(false)
  })
})
