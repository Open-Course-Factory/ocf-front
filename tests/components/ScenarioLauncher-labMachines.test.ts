/**
 * A lab of several machines says so on its card: "3 machines", in place of
 * one distribution and one size, which describe only its main machine.
 */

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
  pollProvisioningStatus: vi.fn().mockResolvedValue(undefined),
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
  return { useScenarioEditorAccess: () => ({ canAccessScenarioEditor: ref(false) }) }
})
vi.mock('../../src/components/ScenarioEditor/ScenarioImportButton.vue', () => ({
  default: { template: '<button />' }
}))

vi.mock('../../src/composables/useAdminViewMode', () => ({
  useAdminViewMode: () => ({ isAdmin: { value: false }, shouldFilterAsStandardUser: { value: false } })
}))

import ScenarioLauncher from '../../src/components/Pages/ScenarioLauncher.vue'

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
  return mount(ScenarioLauncher, {
    global: {
      plugins: [createTestI18n()],
      stubs: {
        AdminBadge: true,
        ScenarioProvisioningOverlay: true,
        'router-link': { props: ['to'], template: '<a><slot /></a>' },
      }
    }
  })
}

const NETWORK_LAB = {
  id: 'sc-net', name: 'routing', title: 'Two networks', launchable: true,
  os_type: 'apk', instance_type: 'xs', resolved_distribution: 'alpine', resolved_size: 'xs', machine_count: 3
}
const ONE_MACHINE = { ...NETWORK_LAB, id: 'sc-one', title: 'One machine', machine_count: 1 }

describe('ScenarioLauncher — a lab of several machines', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getMySessionsMock.mockResolvedValue([])
  })

  it('shows how many machines the lab has, not its main machine\'s distribution and size', async () => {
    listScenariosMock.mockResolvedValue([NETWORK_LAB, ONE_MACHINE])
    const wrapper = mountLauncher()
    await flushPromises()
    const [network, single] = wrapper.findAll('[data-testid="scenario-card"]')
    expect(network.get('[data-testid="lab-machine-count"]').text()).toBe('3 machines')
    expect(network.text()).not.toContain('alpine')
    expect(single.find('[data-testid="lab-machine-count"]').exists()).toBe(false)
    expect(single.text()).toContain('alpine')
  })
  it('says, in machines, why the quota cannot start the lab', async () => {
    listScenariosMock.mockResolvedValue([NETWORK_LAB])
    launchScenarioMock.mockRejectedValue({ response: { status: 403, data: {
      source: 'budget', reason: 'budget_exhausted', remaining: { cpu: 1, memory_mb: 1024 },
      lab: { machines: 5, fits: 2, size: 'S' }
    } } })
    const wrapper = mountLauncher()
    await flushPromises()
    await wrapper.get('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    expect(showErrorSpy).toHaveBeenCalledWith(expect.stringContaining('room for 2 S machines; this lab needs 5'))
    expect(wrapper.find('scenario-provisioning-overlay-stub').exists()).toBe(false)
  })
})
