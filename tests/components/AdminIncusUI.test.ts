/**
 * The Infrastructure frame (board 460, decision 18): a failed identification
 * with the Incus interface used to pass unseen; it is now said, with a retry.
 * The backends page opens a given backend through ?backend=.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { reactive } from 'vue'

const route = reactive({ query: {} as Record<string, string> })
vi.mock('vue-router', () => ({ useRoute: () => route }))

const backends = reactive({
  backends: [
    { id: 'a', name: 'backend-a', connected: true },
    { id: 'b', name: 'backend-b', connected: true }
  ] as any[],
  isLoading: false,
  error: '',
  fetchBackends: vi.fn()
})
vi.mock('../../src/stores/terminalBackends', () => ({ useTerminalBackendsStore: () => backends }))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userRoles: ['administrator'] }) }))
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ userOrganizations: [], loadOrganizations: vi.fn().mockResolvedValue(undefined) })
}))
vi.mock('../../src/services/auth', () => ({ tokenService: { getAccessToken: () => 'token' } }))
vi.mock('../../src/services/domain/terminal', () => ({ terminalService: { getBackends: vi.fn() } }))

import AdminIncusUI from '../../src/components/Pages/Admin/AdminIncusUI.vue'

const fetchMock = vi.fn()

function mountPage() {
  return mount(AdminIncusUI, {
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages: { fr: {}, en: {} }, missingWarn: false, fallbackWarn: false })] }
  })
}

describe('AdminIncusUI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    route.query = {}
    backends.fetchBackends.mockResolvedValue(undefined)
    vi.stubGlobal('fetch', fetchMock)
  })

  it('says it could not identify you to the Incus interface, and offers to try again', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401 }).mockResolvedValueOnce({ ok: true })
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('[data-testid="infrastructure-message"]').text()).toContain('Impossible d\'ouvrir l\'interface Incus.')
    expect(wrapper.find('iframe').exists()).toBe(false)

    await wrapper.get('[data-testid="infrastructure-retry"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('iframe').exists()).toBe(true)
  })

  it('opens the backend named in the link', async () => {
    fetchMock.mockResolvedValue({ ok: true })
    route.query = { backend: 'b' }
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('iframe').attributes('src')).toBe('/api/v1/incus-ui/b/ui/')
  })
})
