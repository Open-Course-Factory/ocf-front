/**
 * The scenario editor's play-as-learner preview navigates to the session
 * view in the same tab (a noopener tab does not inherit the sessionStorage
 * JWT, so it used to land on the login screen). The trainer needs a way
 * back to the editor, so the view honours a `returnTo` query for its back
 * link instead of always pointing at My Sessions.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

const mockAxiosGet = vi.fn()

vi.mock('axios', () => ({
  default: {
    get: (...args: any[]) => mockAxiosGet(...args),
    post: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))

const routeQuery: Record<string, string> = {}
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: 'sess-test' }, query: routeQuery }),
  useRouter: () => ({
    push: vi.fn(),
    resolve: (path: string) => ({ name: path === '/my-machines' ? 'MyMachines' : undefined, meta: { requiresAuth: true } })
  }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))

vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showConfirm: vi.fn().mockResolvedValue(true),
    showError: vi.fn(), showSuccess: vi.fn(), showInfo: vi.fn(),
    showWarning: vi.fn(), showMessage: vi.fn(), showAlert: vi.fn(), showPrompt: vi.fn()
  })
}))

vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getSessionByTerminal: vi.fn().mockResolvedValue(null),
    abandonSession: vi.fn().mockResolvedValue(undefined)
  }
}))

vi.mock('../../src/services/domain/terminal/terminalService', () => ({
  terminalService: {
    startSession: vi.fn(), stopSession: vi.fn(), deleteSession: vi.fn(), syncSession: vi.fn()
  }
}))

vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({
    userId: 'u-test', userName: 'test', userDisplayName: 'Test',
    userEmail: 'test@example.com', userRoles: ['Member'], secretToken: 'tok'
  })
}))

import TerminalSessionView from '../../src/components/Pages/TerminalSessionView.vue'

async function mountWithQuery(query: Record<string, string>, sessions?: unknown[]) {
  for (const key of Object.keys(routeQuery)) delete routeQuery[key]
  Object.assign(routeQuery, query)
  // A failed load renders the error state, whose back link is the one under test.
  if (sessions) mockAxiosGet.mockResolvedValue({ data: sessions })
  else mockAxiosGet.mockRejectedValue(new Error('boom'))
  setActivePinia(createPinia())
  const wrapper = mount(TerminalSessionView, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: {
        TerminalSessionPanel: true, ScenarioPanel: true,
        CommandHistory: true, BaseModal: true,
        'router-link': RouterLinkStub
      }
    }
  })
  await flushPromises()
  return wrapper
}

describe('TerminalSessionView — back link', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.history.replaceState(null, '')
  })

  it('sends the end screen back to the same page as the top link', async () => {
    window.history.replaceState({ back: '/my-machines' }, '')
    const revoked = { session_id: 'sess-test', status: 'revoked', state: 'revoked', expires_at: new Date(Date.now() + 3600_000).toISOString() }
    const wrapper = await mountWithQuery({}, [revoked])
    const backLinks = wrapper.findAllComponents(RouterLinkStub).filter(link => link.text().includes('Back to my machines'))
    expect(backLinks.map(link => link.props('to'))).toEqual(['/my-machines', '/my-machines'])
    expect(wrapper.text()).not.toContain('Back to Sessions')
  })

  it('goes back to My Sessions by default', async () => {
    const wrapper = await mountWithQuery({})
    const link = wrapper.findComponent(RouterLinkStub)
    expect(link.props('to')).toEqual({ name: 'TerminalSessions' })
    expect(link.text()).toContain('Back to My Sessions')
  })

  it('goes back to the page named by returnTo, with a neutral label', async () => {
    const wrapper = await mountWithQuery({ returnTo: '/lab-editor?scenarioId=abc' })
    const link = wrapper.findComponent(RouterLinkStub)
    expect(link.props('to')).toBe('/lab-editor?scenarioId=abc')
    expect(link.text()).toContain('Back')
    expect(link.text()).not.toContain('My Sessions')
  })

  it('goes back to the class view named by returnTo in supervisor mode', async () => {
    const wrapper = await mountWithQuery({ group: 'g-1', returnTo: '/class-groups/g-1?tab=live&view=progress' })
    const links = wrapper.findAllComponents(RouterLinkStub).map(l => l.props('to'))
    expect(links).toContain('/class-groups/g-1?tab=live&view=progress')
    expect(links.filter(link => String(link).startsWith('/classes/'))).toEqual([])
  })

  it.each([
    'https://evil.example/phish',
    '//example.com',
    '/\\example.com'
  ])('ignores a returnTo of %j, which is not an in-app path', async (returnTo) => {
    const wrapper = await mountWithQuery({ returnTo })
    expect(wrapper.findComponent(RouterLinkStub).props('to')).toEqual({ name: 'TerminalSessions' })
  })
})
