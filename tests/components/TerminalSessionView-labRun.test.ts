/**
 * A lab run of several machines: the page wraps its own console in the lab
 * workspace (the drawing, one tab per machine). A run without a lab block is
 * exactly the page it always was.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import axios from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, ref } from 'vue'

// The terminal the page opens on.
const page = vi.hoisted(() => ({ terminal: 'term-router' }))
const run = vi.hoisted(() => ({ lab: undefined as any, status: 'active', preview: false, display: 'terminal' }))

vi.mock('axios', () => ({
  default: {
    get: vi.fn(async () => ({ data: [{ session_id: page.terminal, status: 'active', state: 'running', expires_at: '2099-01-01T00:00:00Z', name: 'Lab' }] })),
    post: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: page.terminal }, query: {} }),
  useRouter: () => ({ push: vi.fn() }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getSessionByTerminal: vi.fn(async () => ({ id: 'run-1', status: run.status, is_preview: run.preview, terminal_session_id: 'term-router', machine_display: run.display, lab: run.lab })),
    abandonSession: (...a: unknown[]) => abandonSession(...a)
  }
}))
vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({ userId: 'u-test', userName: 'test', userDisplayName: 'Test', userRoles: ['Member'], secretToken: 'tok' })
}))

const abandonSession = vi.fn()
import { ElMessageBox } from 'element-plus'
import { scenarioSessionService } from '../../src/services/domain/scenario'
import TerminalSessionView from '../../src/components/Pages/TerminalSessionView.vue'

const quizStep = ref(false)
const PanelStub = defineComponent({
  name: 'ScenarioPanel',
  props: ['quizTarget', 'clockStartedAt', 'machines'],
  emits: ['step-machine', 'paste-command', 'scenario-info-loaded'],
  setup: (_, { expose }) => {
    expose({ isQuizStep: quizStep, canAbandon: true })
    return () => h('div')
  }
})
const pastes = vi.hoisted(() => ({ workspace: [] as string[], page: [] as string[], workspaceTakes: false }))
const network = vi.hoisted(() => ({ asked: [] as string[] }))
const WorkspaceStub = defineComponent({
  name: 'LabRunWorkspace',
  props: ['lab', 'scenarioSessionId', 'pageTerminalId', 'stepMachine', 'consoleHeld', 'sessionInfo', 'labTitle', 'mapAway'],
  setup: (_, { slots, expose }) => {
    expose({
      pasteText: (text: string) => { if (pastes.workspaceTakes) pastes.workspace.push(text); return pastes.workspaceTakes },
      network: { lab, active: 'router', cut: [], rewiring: 'allowed' }, cableStatus: { tone: '', text: '' },
      open: (name: string) => network.asked.push(`open ${name}`), toggleCable: (key: string) => network.asked.push(`cable ${key}`)
    })
    return () => h('div', { 'data-testid': 'workspace' }, slots.default?.())
  }
})
const ConsoleStub = defineComponent({
  name: 'TerminalSessionPanel',
  props: ['title', 'windowLabel', 'showStopButton', 'showDestroyButton'],
  setup: (_, { expose }) => {
    expose({ pasteText: (text: string) => pastes.page.push(text) })
    return () => h('div', { 'data-testid': 'page-console' })
  }
})

const lab = {
  allow_rewiring: false,
  machines: [
    { name: 'router', order: 0, kind: 'router', x: 0, y: 0, terminal_session_id: 'term-router' },
    { name: 'web', order: 1, kind: 'server', x: 300, y: 0, terminal_session_id: 'term-web' }
  ],
  switches: [],
  cables: []
}

function mountView() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(TerminalSessionView, {
    global: {
      plugins: [i18n],
      stubs: {
        Teleport: true, TerminalSessionPanel: ConsoleStub,
        ScenarioPanel: PanelStub, LabRunWorkspace: WorkspaceStub,
        BaseModal: { props: ['visible', 'title', 'errorMessage'], template: '<div v-if="visible" data-testid="modal">{{ title }} {{ errorMessage }} <slot /><slot name="footer" /></div>' }, AccountMenu: true, CommandHistory: true,
        'router-link': { template: '<a><slot /></a>' }
      }
    }
  })
}

describe('TerminalSessionView — a lab run of several machines', () => {
  beforeEach(() => {
    localStorage.clear()
    run.lab = undefined
    run.status = 'active'
    run.preview = false
    page.terminal = 'term-router'
    run.display = 'terminal'
    quizStep.value = false
    abandonSession.mockReset().mockResolvedValue(undefined)
    vi.mocked(axios.delete).mockClear()
  })

  it('stays the page it always was without a lab block', async () => {
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('[data-testid="workspace"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="page-console"]').exists()).toBe(true)
    expect(wrapper.get('.terminal-main-area').element.querySelector('[data-testid="page-console"]')).not.toBeNull()
  })

  it('puts its console inside the lab workspace, with the run and the page\'s terminal', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    const workspace = wrapper.getComponent(WorkspaceStub)
    expect(workspace.props()).toMatchObject({ lab, scenarioSessionId: 'run-1', pageTerminalId: 'term-router', stepMachine: '' })
    expect(workspace.find('[data-testid="page-console"]').exists()).toBe(true)
  })

  it('keeps the lab on the page when its main machine alone is set to show nothing', async () => {
    run.lab = lab
    run.display = 'none'
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.find('.labinux-no-machine').exists()).toBe(false)
  })

  it('hands the workspace the machine the current step runs on', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    wrapper.getComponent(PanelStub).vm.$emit('step-machine', 'web')
    await flushPromises()
    expect(wrapper.getComponent(WorkspaceStub).props('stepMachine')).toBe('web')
  })

  describe('with its instructions in their own window', () => {
    const popup = { closed: false, postMessage: vi.fn(), focus: vi.fn() }
    const hears = async (ask: unknown[]) => {
      window.dispatchEvent(new MessageEvent('message', { data: { labinuxInstructions: 'ask', ask: JSON.stringify(ask) }, source: popup as never, origin: window.location.origin }))
      await flushPromises()
    }
    const said = () => JSON.parse(popup.postMessage.mock.calls.at(-1)![0].state)
    async function away() {
      run.lab = lab
      popup.closed = false
      popup.postMessage.mockClear()
      vi.spyOn(window, 'open').mockReturnValue(popup as never)
      const wrapper = mountView()
      await flushPromises()
      await wrapper.get('[data-testid="instructions-window-btn"]').trigger('click')
      window.dispatchEvent(new MessageEvent('message', { data: { labinuxInstructions: 'hello' }, source: popup as never, origin: window.location.origin }))
      await flushPromises()
      return wrapper
    }

    it('gives the page to the machines, with the abandon still on the bar, and takes the instructions back when the window closes', async () => {
      const wrapper = await away()
      expect(wrapper.findComponent(PanelStub).exists()).toBe(false)
      expect(wrapper.getComponent(WorkspaceStub).props('mapAway')).toBe(true)
      expect(wrapper.find('[data-testid="scenario-abandon-btn"]').exists()).toBe(true)
      popup.closed = true
      await vi.waitFor(() => expect(wrapper.findComponent(PanelStub).exists()).toBe(true), 1500)
      expect(wrapper.getComponent(WorkspaceStub).props('mapAway')).toBe(false)
    })

    it('abandons the lab from the bar, the instructions being away', async () => {
      const wrapper = await away()
      const confirm = vi.spyOn(ElMessageBox, 'confirm').mockResolvedValue('confirm' as never)
      await wrapper.get('[data-testid="scenario-abandon-btn"]').trigger('click')
      await flushPromises()
      expect(confirm.mock.calls[0][0]).toContain('the 2 machines of the lab (router, web)')
      expect(abandonSession).toHaveBeenCalledWith('run-1')
      expect(wrapper.find('[data-testid="scenario-abandon-btn"]').exists()).toBe(false)
    })

    it('reads the run again when the instructions move while a step is prepared: no one else watches it', async () => {
      const wrapper = await away()
      await hears(['session-status', 'provisioning'])
      const reads = vi.mocked(scenarioSessionService.getSessionByTerminal).mock.calls.length
      popup.closed = true
      await vi.waitFor(() => expect(wrapper.findComponent(PanelStub).exists()).toBe(true), 1500)
      await flushPromises()
      expect(vi.mocked(scenarioSessionService.getSessionByTerminal).mock.calls.length).toBeGreaterThan(reads)
    })

    it('tells the window the open machine and the cables, and opens and cuts what it asks', async () => {
      await away()
      expect(said()).toMatchObject({ run: 'run-1', isActive: true, machine: { name: 'router' }, network: { active: 'router' }, endsWithPage: false })
      await hears(['open-machine', 'web'])
      await hears(['toggle-cable', 'web:eth0'])
      expect(network.asked).toEqual(['open web', 'cable web:eth0'])
      await hears(['paste-command', 'ls'])
      expect(pastes.page).toContain('ls')
      await hears(['step-machine', 'web'])
      await hears(['constructor'])
      await hears(['session-status', 'provisioning'])
      expect(said()).toMatchObject({ status: 'provisioning' })
    })
  })

  it('asks before Stop, which ends the whole lab, and never pauses it', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    vi.mocked(axios.post).mockClear()
    wrapper.getComponent({ name: 'TerminalSessionPanel' }).vm.$emit('stop')
    await flushPromises()
    expect(vi.mocked(axios.post).mock.calls.some(([url]) => String(url).endsWith('/stop'))).toBe(false)
    expect(wrapper.get('[data-testid="modal"]').text()).toContain('The 2 machines of the lab (router, web)')
  })
  it('pastes a clicked command into the machine tab the learner has open, else into its own console', async () => {
    run.lab = lab
    pastes.workspace = []
    pastes.page = []
    const wrapper = mountView()
    await flushPromises()

    pastes.workspaceTakes = true
    wrapper.getComponent(PanelStub).vm.$emit('paste-command', 'hostname')
    expect(pastes).toMatchObject({ workspace: ['hostname'], page: [] })

    pastes.workspaceTakes = false
    wrapper.getComponent(PanelStub).vm.$emit('paste-command', 'ip a')
    expect(pastes).toMatchObject({ workspace: ['hostname'], page: ['ip a'] })
  })
  it('opens the machine of a command\'s section and types it there, never elsewhere', async () => {
    run.lab = lab
    Object.assign(pastes, { workspace: [], page: [], workspaceTakes: true })
    network.asked = []
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.getComponent(PanelStub).props('machines')).toEqual(lab.machines)
    const click = async (command: string, machine?: string) => {
      wrapper.getComponent(PanelStub).vm.$emit('paste-command', command, machine)
      await flushPromises()
    }

    await click('ip a', 'web')
    expect(network.asked).toEqual(['open web'])
    expect(pastes).toMatchObject({ workspace: ['ip a'], page: [] })

    // The workspace leaves its page's own machine to the page.
    pastes.workspaceTakes = false
    await click('ip route', 'router')
    expect(pastes.page).toEqual(['ip route'])

    // The other machine has no console: its command goes nowhere.
    await click('reboot', 'web')
    expect(pastes.page).toEqual(['ip route'])
  })
  it('keeps a quiz in the instructions column, so the machines keep the main area', async () => {
    run.lab = lab
    quizStep.value = true
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.getComponent(PanelStub).props('quizTarget')).toBeFalsy()
    expect(wrapper.find('.quiz-wide').exists()).toBe(false)
  })

  it('still gives a quiz the main area on a run of one machine', async () => {
    quizStep.value = true
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.getComponent(PanelStub).props('quizTarget')).toBe('#labinux-quiz-main')
    expect(wrapper.find('.quiz-wide').exists()).toBe(true)
  })
  it('stops the whole lab from the run\'s header, naming its machines, never one machine', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    const pageConsole = wrapper.getComponent(ConsoleStub)
    expect(pageConsole.props('showStopButton')).toBe(false)
    expect(pageConsole.props('showDestroyButton')).toBe(false)

    const stop = wrapper.get('[data-testid="lab-stop-btn"]')
    expect(stop.text()).toBe('Stop the machines (2), keep my progress')
    await stop.trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="modal"]').text()).toContain('The 2 machines of the lab (router, web)')
  })

  it('tells stopping the machines, which keeps progress, from abandoning the attempt', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()

    const stop = wrapper.get('[data-testid="lab-stop-btn"]')
    const abandon = wrapper.get('[data-testid="scenario-abandon-btn"]')
    expect(stop.text()).toBe('Stop the machines (2), keep my progress')
    expect(abandon.text()).toBe('Abandon the attempt')
    // Only the action that ends the attempt is marked as dangerous.
    expect(stop.classes()).not.toContain('labinux-bar-btn-danger')
    expect(abandon.classes()).toContain('labinux-bar-btn-danger')

    await stop.trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="modal"]').text()).toContain('Your progress is kept')
  })

  it('says in each button\'s tooltip what it keeps and what it ends', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.get('[data-testid="lab-stop-btn"]').attributes('title'))
      .toBe('Your machines will be deleted. The steps you have validated will be kept, and the lab will be rebuilt at your step when you resume.')
    expect(wrapper.get('[data-testid="scenario-abandon-btn"]').attributes('title'))
      .toBe('This attempt will end and cannot be resumed. You can start a new attempt later.')
  })

  it('names the console after its machine, not after the lab', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.getComponent(ConsoleStub).props('title')).toBe('router')
  })

  it('names the console after the machine of the terminal the page opens on', async () => {
    run.lab = lab
    page.terminal = 'term-web'
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.getComponent(ConsoleStub).props('title')).toBe('web')
    expect(wrapper.getComponent(ConsoleStub).props('windowLabel')).toBe('web')
  })

  it('names the main machine\'s popped-out window after it, then after its lab once the lab is known', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.getComponent(ConsoleStub).props('windowLabel')).toBe('router')

    wrapper.getComponent(PanelStub).vm.$emit('scenario-info-loaded', { id: 'sc-1', title: 'Lab', intro_text: 'Two networks and a router.' })
    await flushPromises()
    expect(wrapper.getComponent(ConsoleStub).props('windowLabel')).toBe('router · Lab')
    expect(wrapper.getComponent(WorkspaceStub).props('labTitle')).toBe('Lab')
  })

  it('ends a finished lab through its run, keeping the result, and says so when that fails', async () => {
    run.lab = lab
    run.status = 'completed'
    abandonSession.mockRejectedValueOnce({ response: { status: 502, data: { error_message: 'tt-backend did not answer' } } })
    const wrapper = mountView()
    await flushPromises()
    const end = wrapper.get('[data-testid="lab-stop-btn"]')
    expect(end.text()).toBe('End the lab')
    await end.trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="modal"]').text()).toContain('Your result is kept')
    await wrapper.get('[data-testid="confirm-delete-cta"]').trigger('click')
    await flushPromises()

    expect(abandonSession).toHaveBeenCalledWith('run-1')
    expect(vi.mocked(axios.delete)).not.toHaveBeenCalled()
    expect(wrapper.get('[data-testid="modal"]').text()).toContain('tt-backend did not answer')
  })

  it('starts the lab\'s clock when the learner closes the briefing, not while they read it', async () => {
    // The page the launch opened (runPageRoute's history state).
    history.replaceState({ ...history.state, launched: true }, '')
    const wrapper = mountView()
    await flushPromises()
    const panel = wrapper.getComponent(PanelStub)
    panel.vm.$emit('scenario-info-loaded', { id: 'sc-1', title: 'Lab', intro_text: 'Two networks and a router.' })
    await flushPromises()
    expect(panel.props('clockStartedAt')).toBeNull()

    const before = Date.now()
    await wrapper.get('[data-testid="briefing-close"]').trigger('click')
    expect(new Date(panel.props('clockStartedAt')).getTime()).toBeGreaterThanOrEqual(before)

    // Read again on a reload: the same start.
    expect(localStorage.getItem('lab-clock-start-run-1')).toBe(panel.props('clockStartedAt'))
  })
  it('narrows the instructions on a lab run, so the terminal keeps 80 columns on a small screen', async () => {
    const width = window.innerWidth
    try {
      window.innerWidth = 1366
      run.lab = lab
      const wrapper = mountView()
      await flushPromises()
      expect(wrapper.getComponent(PanelStub).attributes('style')).toContain('width: 464px')
    } finally {
      window.innerWidth = width
    }
  })

  it('keeps the width the learner chose for the instructions', async () => {
    localStorage.setItem('scenario-panel-width', '520')
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.getComponent(PanelStub).attributes('style')).toContain('width: 520px')
  })

  it('counts from the run\'s start when reopened where the clock never started, never from now', async () => {
    history.replaceState({ ...history.state, launched: undefined }, '')
    const wrapper = mountView()
    await flushPromises()
    const panel = wrapper.getComponent(PanelStub)
    panel.vm.$emit('scenario-info-loaded', { id: 'sc-1', title: 'Lab', intro_text: 'Two networks and a router.' })
    await flushPromises()
    // undefined: the panel counts from the run's own start, as the server has it.
    expect(panel.props('clockStartedAt')).toBeUndefined()

    await wrapper.get('[data-testid="briefing-close"]').trigger('click')
    expect(panel.props('clockStartedAt')).toBeUndefined()
    expect(localStorage.getItem('lab-clock-start-run-1')).toBeNull()
  })
})
