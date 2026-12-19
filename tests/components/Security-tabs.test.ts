/**
 * The security page (board 460): a search over the rules already loaded, and
 * the checks drawn as a report under the page's own title and refresh.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { reactive } from 'vue'

const store = reactive({
  isLoading: false,
  error: '',
  policyOverview: {
    total_policies: 4,
    role_policies: [{ subject: 'member', subject_name: 'Member', policies: [
      { resource: '/api/v1/organizations', methods: ['GET', 'POST'] },
      { resource: '/api/v1/terminals/start-composed-session', methods: ['POST'] }
    ] }],
    user_policies: [{ subject: 'u1', subject_name: 'Lucas Girard', policies: [{ resource: '/api/v1/groups/:id', methods: ['GET'] }] }]
  } as any,
  userPermissions: null,
  entityRoleMatrix: null,
  healthChecks: null as any,
  fetchPolicyOverview: vi.fn(),
  fetchUserPermissions: vi.fn(),
  fetchEntityRoleMatrix: vi.fn(),
  fetchHealthChecks: vi.fn()
})

vi.mock('../../src/stores/securityAdmin', () => ({ useSecurityAdminStore: () => store }))
vi.mock('../../src/services/domain/user', () => ({ userService: { searchUsers: vi.fn() } }))

import Security from '../../src/components/Pages/Admin/Security.vue'

function mountPage() {
  return mount(Security, {
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages: { fr: {}, en: {} }, missingWarn: false, fallbackWarn: false })] }
  })
}

describe('Security', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    store.healthChecks = null
  })

  it('narrows the loaded rules to those matching the search', async () => {
    const wrapper = mountPage()
    await flushPromises()
    expect(wrapper.findAll('[data-testid="rule-subject"]')).toHaveLength(2)

    await wrapper.get('[data-testid="rule-search"]').setValue('composed')

    const subjects = wrapper.findAll('[data-testid="rule-subject"]')
    expect(subjects).toHaveLength(1)
    expect(subjects[0].text()).toContain('Member')
    expect(wrapper.findAll('[data-testid="rule-route"]').map(r => r.text())).toEqual(['/api/v1/terminals/start-composed-session'])
  })

  it('draws the checks as a report, without a second title or refresh', async () => {
    store.fetchHealthChecks.mockImplementation(async () => {
      store.healthChecks = {
        summary: { high_count: 0, medium_count: 1, low_count: 1, info_count: 0 },
        findings: [
          { severity: 'medium', category: 'Rôles', description: 'Le rôle org:teacher n\'a aucune règle.' },
          { severity: 'low', category: 'Routes', description: '2 routes sans vérification.', details: 'GET /api/v1/version' }
        ]
      }
    })
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.get('#tab-checks').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('[data-testid="health-count"]').map(c => c.text()))
      .toEqual(['Élevée\u00a0: 0', 'Moyenne\u00a0: 1', 'Faible\u00a0: 1', 'Information\u00a0: 0'])
    expect(wrapper.findAll('[data-testid="health-finding"]')).toHaveLength(2)
    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.find('[data-testid="health-refresh"]').exists()).toBe(false)
  })
})
