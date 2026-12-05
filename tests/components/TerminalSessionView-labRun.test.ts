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

const run = vi.hoisted(() => ({ lab: undefined as any }))

vi.mock('axios', () => ({
  default: {
    get: vi.fn(async () => ({ data: [{ session_id: 'term-router', status: 'active', state: 'running', expires_at: '2099-01-01T00:00:00Z', name: 'Lab' }] })),
    post: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: 'term-router' }, query: {} }),
  useRouter: () => ({ push: vi.fn() }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getSessionByTerminal: vi.fn(async () => ({ id: 'run-1', status: 'active', terminal_session_id: 'term-router', machine_display: 'terminal', lab: run.lab })),
    abandonSession: vi.fn().mockResolvedValue(undefined)
  }
}))
vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({ userId: 'u-test', userName: 'test', userDisplayName: 'Test', userRoles: ['Member'], secretToken: 'tok' })
}))

import TerminalSessionView from '../../src/components/Pages/TerminalSessionView.vue'

const quizStep = ref(false)
const PanelStub = defineComponent({
  name: 'ScenarioPanel',
  props: ['quizTarget'],
  emits: ['step-machine', 'paste-command'],
  setup: (_, { expose }) => {
    expose({ isQuizStep: quizStep })
    return () => h('div')
  }
})
const pastes = vi.hoisted(() => ({ workspace: [] as string[], page: [] as string[], workspaceTakes: false }))
const WorkspaceStub = defineComponent({
  name: 'LabRunWorkspace',
  props: ['lab', 'scenarioSessionId', 'pageTerminalId', 'stepMachine', 'consoleHeld', 'sessionInfo'],
  setup: (_, { slots, expose }) => {
    expose({ pasteText: (text: string) => { if (pastes.workspaceTakes) pastes.workspace.push(text); return pastes.workspaceTakes } })
    return () => h('div', { 'data-testid': 'workspace' }, slots.default?.())
  }
})
const ConsoleStub = defineComponent({
  name: 'TerminalSessionPanel',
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
        BaseModal: { props: ['visible', 'title'], template: '<div v-if="visible" data-testid="modal">{{ title }} <slot /></div>' }, AccountMenu: true, CommandHistory: true,
        'router-link': { template: '<a><slot /></a>' }
      }
    }
  })
}

describe('TerminalSessionView — a lab run of several machines', () => {
  beforeEach(() => {
    localStorage.clear()
    run.lab = undefined
    quizStep.value = false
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

  it('hands the workspace the machine the current step runs on', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    wrapper.getComponent(PanelStub).vm.$emit('step-machine', 'web')
    await flushPromises()
    expect(wrapper.getComponent(WorkspaceStub).props('stepMachine')).toBe('web')
  })
  it('asks before Stop, which ends the whole lab, and never pauses it', async () => {
    run.lab = lab
    const wrapper = mountView()
    await flushPromises()
    vi.mocked(axios.post).mockClear()
    wrapper.getComponent({ name: 'TerminalSessionPanel' }).vm.$emit('stop')
    await flushPromises()
    expect(vi.mocked(axios.post).mock.calls.some(([url]) => String(url).endsWith('/stop'))).toBe(false)
    expect(wrapper.get('[data-testid="modal"]').text()).toContain('every machine of the lab')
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
    expect(wrapper.getComponent(PanelStub).props('quizTarget')).toBe('#ocf-quiz-main')
    expect(wrapper.find('.quiz-wide').exists()).toBe(true)
  })
})
