/**
 * RED — dunning (past-due) rejection UX on the scenario-launch flow
 * (issue #255 / MR !243).
 *
 * A scenario launch calls StartComposedSession server-side, so the same 402
 * dunning contract { error_code: 'subscription_past_due', source: 'dunning' }
 * surfaces on POST /scenario-sessions/start. Today MyLabs's launch
 * catch just does `showError(error_message || launchError)` — the raw backend
 * text, with no route to fix billing. Desired: a DEDICATED dunning treatment
 * offering the subscription dashboard (same contract as the other two flows),
 * pinned loosely on the route target.
 *
 * EXPECTED STATE against current code: RED — the raw English message is toasted
 * and nothing routes to the dashboard.
 *
 * The #guard pins that a NON-dunning launch error still surfaces as a plain
 * error toast with no dashboard redirect.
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
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    listScenarios: (...args: any[]) => listScenariosMock(...args),
    getMyScenarioSessions: vi.fn().mockResolvedValue([]),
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

vi.mock('../../src/composables/useLearnsHere', () => ({ useLearnsHere: () => ({ learnsHere: false }) }))
vi.mock('../../src/composables/useAdminViewMode', () => ({
  useAdminViewMode: () => ({ isAdmin: { value: false }, shouldFilterAsStandardUser: { value: false } })
}))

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

const SCENARIO = { id: 'sc1', name: 'Intro', title: 'Intro', launchable: true }
listScenariosMock.mockResolvedValue([SCENARIO])

describe('MyLabs — dunning (past-due) launch handling', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    listScenariosMock.mockResolvedValue([SCENARIO])
    showConfirmSpy.mockResolvedValue(true)
  })

  it('offers the subscription dashboard (not a raw error toast) on a 402 dunning launch', async () => {
    launchScenarioMock.mockRejectedValue({
      response: {
        status: 402,
        data: {
          error_code: 'subscription_past_due',
          error_message: 'Subscription payment is past due',
          source: 'dunning'
        }
      }
    })

    const wrapper = mountLauncher()
    await flushPromises()

    await wrapper.get('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()

    // Dedicated dunning treatment routes to the dashboard to settle billing.
    expect(mockRouterPush).toHaveBeenCalledWith('/subscription-dashboard')

    // The raw English backend message must NOT be surfaced as a plain toast.
    const errorArgs = showErrorSpy.mock.calls.map((c) => String(c[0]))
    expect(errorArgs).not.toContain('Subscription payment is past due')
  })

  it('uncovers the launcher before it asks about the payment', async () => {
    launchScenarioMock.mockRejectedValue({ response: { status: 402, data: { error_code: 'subscription_past_due', source: 'dunning' } } })
    let answer!: (confirmed: boolean) => void
    showConfirmSpy.mockImplementation(() => new Promise(resolve => { answer = resolve }))
    const wrapper = mountLauncher()
    await flushPromises()
    const launch = wrapper.get('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()
    expect(showConfirmSpy).toHaveBeenCalled()
    expect(wrapper.find('scenario-provisioning-overlay-stub').exists()).toBe(false)
    answer(false)
    await launch
  })

  it('[guard] a non-dunning launch error still surfaces a plain error toast, no dashboard redirect', async () => {
    launchScenarioMock.mockRejectedValue({
      response: {
        status: 500,
        data: { error_code: 500, error_message: 'Internal error' }
      }
    })

    const wrapper = mountLauncher()
    await flushPromises()

    await wrapper.get('[data-testid="scenario-launch-btn"]').trigger('click')
    await flushPromises()

    expect(showErrorSpy).toHaveBeenCalledTimes(1)
    expect(mockRouterPush).not.toHaveBeenCalledWith('/subscription-dashboard')
  })
})
