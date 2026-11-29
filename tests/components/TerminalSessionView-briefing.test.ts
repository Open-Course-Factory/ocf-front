/**
 * The run's briefing opens with the run. Its own buttons only ever close it:
 * a double click on "Start" once toggled it shut and open again, and the E2E
 * that closes it on sight hung on the reopened modal (two of its waits each
 * ran the close handler, one click per wait).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, onMounted } from 'vue'

vi.mock('axios', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: [{ session_id: 'sess-test', status: 'active', state: 'running', expires_at: '2099-01-01T00:00:00Z', name: 'Lab' }] }),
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
    getSessionByTerminal: vi.fn().mockResolvedValue({ id: 'run-1', status: 'active', terminal_session_id: 'sess-test' }),
    abandonSession: vi.fn().mockResolvedValue(undefined)
  }
}))
vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({ userId: 'u-test', userName: 'test', userDisplayName: 'Test', userRoles: ['Member'], secretToken: 'tok' })
}))

import TerminalSessionView from '../../src/components/Pages/TerminalSessionView.vue'

// The panel announces its scenario, as the real one does once loaded.
const ScenarioPanelStub = defineComponent({
  emits: ['scenario-info-loaded'],
  setup(_, { emit }) {
    onMounted(() => emit('scenario-info-loaded', { id: 'sc-1', title: 'Lab', intro_text: 'Read me first.' }))
    return () => h('div')
  }
})
const BaseModalStub = defineComponent({
  props: { visible: Boolean },
  setup(props, { slots }) {
    return () => (props.visible ? h('div', [slots.default?.(), slots.footer?.()]) : null)
  }
})

function mountView() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(TerminalSessionView, {
    global: {
      plugins: [i18n],
      stubs: { Teleport: true, TerminalSessionPanel: true, ScenarioPanel: ScenarioPanelStub, BaseModal: BaseModalStub, AccountMenu: true, CommandHistory: true, 'router-link': { template: '<a><slot /></a>' } }
    }
  })
}

describe('TerminalSessionView — the briefing', () => {
  beforeEach(() => localStorage.clear())

  it('stays closed when its Start button is clicked twice', async () => {
    const wrapper = mountView()
    await flushPromises()
    const close = wrapper.get('[data-testid="briefing-close"]')
    await close.trigger('click')
    await close.trigger('click')
    expect(wrapper.find('[data-testid="briefing-modal"]').exists()).toBe(false)
    expect(localStorage.getItem('briefing-dismissed-run-1')).toBe('1')
  })

  it('still opens and closes from the top bar button', async () => {
    const wrapper = mountView()
    await flushPromises()
    await wrapper.get('[data-testid="briefing-close"]').trigger('click')
    await wrapper.get('[data-testid="briefing-toggle"]').trigger('click')
    expect(wrapper.find('[data-testid="briefing-modal"]').exists()).toBe(true)
    await wrapper.get('[data-testid="briefing-toggle"]').trigger('click')
    expect(wrapper.find('[data-testid="briefing-modal"]').exists()).toBe(false)
  })
})
