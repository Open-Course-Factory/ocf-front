/**
 * A scenario whose machine_display is "none" is a lab made only of quizzes:
 * the run still has a machine, but the learner never sees it. The console
 * stays mounted (CSS hides it) so the run's lifecycle events keep working.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'

const run = vi.hoisted(() => ({ machine_display: 'terminal' as string, terminalState: 'running', resume_mode: undefined as string | undefined }))

vi.mock('axios', () => ({
  default: {
    get: vi.fn(async () => ({ data: [{ session_id: 'sess-test', status: 'active', state: run.terminalState, expires_at: '2099-01-01T00:00:00Z', name: 'Lab' }] })),
    post: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: 'sess-test' }, query: {} }),
  useRouter: () => ({ push: vi.fn() }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getSessionByTerminal: vi.fn(async () => ({ id: 'run-1', status: 'active', terminal_session_id: 'sess-test', machine_display: run.machine_display, resume_mode: run.resume_mode })),
    abandonSession: vi.fn().mockResolvedValue(undefined)
  }
}))
vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({ userId: 'u-test', userName: 'test', userDisplayName: 'Test', userRoles: ['Member'], secretToken: 'tok' })
}))

import TerminalSessionView from '../../src/components/Pages/TerminalSessionView.vue'

// A panel on a quiz step, as the real one reports it.
const QuizPanelStub = defineComponent({
  setup(_, { expose }) {
    expose({ isQuizStep: true })
    return () => h('div')
  }
})

function mountView() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(TerminalSessionView, {
    global: {
      plugins: [i18n],
      stubs: { Teleport: true, TerminalSessionPanel: true, ScenarioPanel: QuizPanelStub, BaseModal: true, AccountMenu: true, CommandHistory: true, 'router-link': { template: '<a><slot /></a>' } }
    }
  })
}

describe('TerminalSessionView — a scenario that shows no machine', () => {
  beforeEach(() => {
    localStorage.clear()
    Object.assign(run, { machine_display: 'terminal', terminalState: 'running', resume_mode: undefined })
  })

  it('hides the console and its bar', async () => {
    run.machine_display = 'none'
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.get('.terminal-session-layout').classes()).toContain('labinux-no-machine')
    expect(wrapper.find('[data-testid="quiz-terminal-bar"]').exists()).toBe(false)
    expect(wrapper.find('.recording-info-notice').exists()).toBe(false)
    // No machine to give the room to.
    expect(wrapper.find('[data-testid="instructions-window-btn"]').exists()).toBe(false)
  })

  // Resume is drawn over the console: hiding it would leave the learner no way back.
  it('shows the console again when it carries the rebuild banner', async () => {
    Object.assign(run, { machine_display: 'none', terminalState: 'deleted', resume_mode: 'rebuild' })
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.get('.terminal-session-layout').classes()).not.toContain('labinux-no-machine')
    expect(wrapper.get('.terminal-session-layout').classes()).toContain('quiz-terminal-open')
  })

  it('keeps both for a terminal scenario', async () => {
    run.machine_display = 'terminal'
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.get('.terminal-session-layout').classes()).not.toContain('labinux-no-machine')
    expect(wrapper.find('[data-testid="quiz-terminal-bar"]').exists()).toBe(true)
    expect(wrapper.find('.recording-info-notice').exists()).toBe(true)
  })
})
