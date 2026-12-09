/**
 * The end of a lab shows one time: the lab clock's, stopped when the lab ends.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showConfirm: vi.fn().mockResolvedValue(true),
    showError: vi.fn(),
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn()
  })
}))

const mockGetCurrentStep = vi.fn()
const mockGetSessionInfo = vi.fn()
const mockVerifyStep = vi.fn()
const mockReprovisionStep = vi.fn()
const mockSubmitFlag = vi.fn()
const mockSubmitQuiz = vi.fn()

vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getCurrentStep: (...a: any[]) => mockGetCurrentStep(...a),
    getSessionInfo: (...a: any[]) => mockGetSessionInfo(...a),
    getScenario: vi.fn().mockResolvedValue(null),
    getStepByOrder: vi.fn(),
    revealHint: vi.fn(),
    verifyStep: (...a: any[]) => mockVerifyStep(...a),
    reprovisionStep: (...a: any[]) => mockReprovisionStep(...a),
    submitFlag: (...a: any[]) => mockSubmitFlag(...a),
    submitQuiz: (...a: any[]) => mockSubmitQuiz(...a),
    abandonSession: vi.fn()
  }
}))

import ScenarioPanel from '../../src/components/Terminal/ScenarioPanel.vue'

const STEP = {
  step_order: 1,
  title: 'Find the key',
  text: 'Look around.',
  step_type: 'terminal',
  status: 'active',
  total_steps: 1,
  hints_total_count: 0,
  hints_revealed: 0
}

function mountPanel(clockStartedAt?: string | null, sessionStatus?: string) {
  return mount(ScenarioPanel, {
    props: { scenarioSessionId: 'scen-1', isActive: !sessionStatus, audience: 'class', clockStartedAt, sessionStatus },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: {
        ScenarioHintPanel: true,
        ProvisioningPhaseList: true,
        ScenarioVerifyButton: { emits: ['verify'], template: '<button class="verify-stub" @click="$emit(\'verify\')"></button>' },
        'router-link': { template: '<a class="router-link-stub"><slot /></a>' }
      }
    }
  })
}

const T0 = new Date('2026-12-06T10:00:00Z').getTime()

describe('ScenarioPanel — the clock at the end of a lab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout'] })
    vi.setSystemTime(T0)
    mockGetCurrentStep.mockResolvedValue(STEP)
    mockGetSessionInfo.mockResolvedValue({ id: 'scen-1', started_at: new Date(T0).toISOString() })
    mockVerifyStep.mockResolvedValue({ passed: true })
  })
  afterEach(() => vi.useRealTimers())

  it('shows one time, counted from the lab clock\'s start and frozen when the lab ends', async () => {
    const wrapper = mountPanel(new Date(T0 + 60_000).toISOString())
    await flushPromises()

    vi.setSystemTime(T0 + 600_000)
    await wrapper.get('.verify-stub').trigger('click')
    await flushPromises()
    vi.advanceTimersByTime(2000)
    await flushPromises()
    vi.setSystemTime(T0 + 900_000)
    await wrapper.setProps({ isActive: false })
    await flushPromises()

    expect(wrapper.findAll('[role="timer"]')).toHaveLength(0)
    expect(wrapper.get('[data-testid="scenario-completed"]').text()).toContain('09:00')
  })

  it('shows no running clock on an abandoned run', async () => {
    const wrapper = mountPanel(undefined, 'abandoned')
    await flushPromises()

    expect(wrapper.findAll('[role="timer"]')).toHaveLength(0)
  })

  it('says the last step is validated before the end screen', async () => {
    const wrapper = mountPanel()
    await flushPromises()

    await wrapper.get('.verify-stub').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-step-validated"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="scenario-completed"]').exists()).toBe(false)

    vi.advanceTimersByTime(2000)
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-completed"]').exists()).toBe(true)
  })
})
