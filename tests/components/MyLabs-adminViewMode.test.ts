/**
 * The launcher lists every lab to a platform administrator and flags the ones
 * the role alone shows (admin_only). An administrator viewing as a standard
 * user sees only what a standard user would.
 */

import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
  useRoute: () => ({ query: {} }),
}))

const showErrorSpy = vi.fn()
const showConfirmSpy = vi.fn().mockResolvedValue(true)
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showError: showErrorSpy,
    showConfirm: showConfirmSpy,
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn(),
    showMessage: vi.fn(),
    showAlert: vi.fn(),
    showPrompt: vi.fn(),
  })
}))

const launchScenarioMock = vi.fn()
const listScenariosMock = vi.fn()
const getMySessionsMock = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    listScenarios: (...args: any[]) => listScenariosMock(...args),
    getMyScenarioSessions: (...args: any[]) => getMySessionsMock(...args),
    launchScenario: (...args: any[]) => launchScenarioMock(...args),
    abandonSession: vi.fn().mockResolvedValue(undefined),
  },
}))

vi.mock('../../src/services/domain/terminal/terminalService', () => ({
  terminalService: {
    getSessionOptions: vi.fn().mockResolvedValue({ allowed_sizes: [] }),
    getSizes: vi.fn().mockResolvedValue([]),
  }
}))

vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ currentOrganization: null })
}))

vi.mock('../../src/stores/subscriptions', () => ({
  useSubscriptionsStore: () => ({ currentSubscription: null })
}))

// The catalogue's authoring controls (Import, the access rule behind them)
// pull in the router and the membership stores; a learner's view is tested here.
vi.mock('../../src/composables/useScenarioEditorAccess', async () => {
  const { ref } = await import('vue')
  return { useScenarioEditorAccess: () => ({ canAccessScenarioEditor: ref(false), canExportScenario: () => false }) }
})
vi.mock('../../src/components/ScenarioEditor/ScenarioImportButton.vue', () => ({
  default: { template: '<button />' }
}))

const viewAsStandardUser = { value: false }
vi.mock('../../src/composables/useLearnsHere', () => ({ useLearnsHere: () => ({ learnsHere: false }) }))
vi.mock('../../src/composables/useAdminViewMode', async () => {
  const { computed } = await import('vue')
  return { useAdminViewMode: () => ({
    isAdmin: computed(() => true),
    shouldFilterAsStandardUser: computed(() => viewAsStandardUser.value),
  }) }
})

import MyLabs from '../../src/components/Pages/MyLabs.vue'

function createTestI18n() {
  return createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false,
  })
}

function mountLauncher() {
  return mount(MyLabs, {
    global: {
      plugins: [createTestI18n()],
      stubs: {
        ...openMenus,
        AdminBadge: true,
        ScenarioProvisioningOverlay: true,
        'router-link': { props: ['to'], template: '<a><slot /></a>' },
      }
    }
  })
}

const CARDS = [
  { id: 'sc1', name: 'catalogue-lab', title: 'Catalogue lab', launchable: true },
  { id: 'sc2', name: 'challenge-lab', title: 'Challenge lab', launchable: true, admin_only: true },
]

const shownNames = (wrapper: any) =>
  wrapper.findAll('[data-testid="scenario-card"]').map((card: any) => card.attributes('data-scenario-name'))

describe('MyLabs — admin view mode', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getMySessionsMock.mockResolvedValue([])
    listScenariosMock.mockResolvedValue(CARDS)
  })

  it('shows the admin-only labs in the admin view', async () => {
    viewAsStandardUser.value = false
    const wrapper = mountLauncher()
    await flushPromises()
    expect(shownNames(wrapper), 'the others wait folded').toEqual(['catalogue-lab'])
    await wrapper.get('[data-section="admin"] [data-testid="fold-section"]').trigger('click')
    expect(shownNames(wrapper)).toEqual(['catalogue-lab', 'challenge-lab'])
  })

  it('hides the admin-only labs when viewing as a standard user', async () => {
    viewAsStandardUser.value = true
    const wrapper = mountLauncher()
    await flushPromises()
    expect(shownNames(wrapper)).toEqual(['catalogue-lab'])
    expect(wrapper.find('[data-section="admin"]').exists()).toBe(false)
  })
})
