/**
 * What a check found sits in a slot kept next to the Verify button, so the
 * learner sees it without scrolling and nothing moves. A passed check's
 * message shows in the validated pause, about 2 s, before the next step.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const mockGetCurrentStep = vi.fn()
const mockVerifyStep = vi.fn()
const mockSubmitFlag = vi.fn()
const mockContinue = vi.fn()

vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showConfirm: vi.fn(),
    showError: vi.fn(),
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn()
  })
}))

vi.mock('../../src/services/domain/scenario', () => ({
  quizResultAwaitsReview: () => false,
  scenarioSessionService: {
    getCurrentStep: (...a: any[]) => mockGetCurrentStep(...a),
    getSessionInfo: vi.fn().mockResolvedValue({ id: 'scen-1', scenario_id: 'sc-1', status: 'active' }),
    getScenario: vi.fn().mockResolvedValue({ id: 'sc-1', name: 'lab', title: 'Lab' }),
    getStepByOrder: vi.fn(),
    revealHint: vi.fn(),
    verifyStep: (...a: any[]) => mockVerifyStep(...a),
    continueAfterGate: (...a: any[]) => mockContinue(...a),
    reprovisionStep: vi.fn(),
    skipToStep: vi.fn(),
    submitFlag: (...a: any[]) => mockSubmitFlag(...a),
    submitQuiz: vi.fn(),
    abandonSession: vi.fn()
  }
}))

import ScenarioPanel from '../../src/components/Terminal/ScenarioPanel.vue'

const STEP = {
  step_order: 0,
  position: 1,
  step_orders: [0, 1, 2],
  title: 'First',
  text: 'Do it.',
  step_type: 'terminal',
  status: 'active',
  total_steps: 3,
  hints_total_count: 0,
  hints_revealed: 0
}

function mountPanel() {
  return mount(ScenarioPanel, {
    props: { scenarioSessionId: 'scen-1', isActive: true, sessionStatus: 'active' },
    global: {
      plugins: [createI18n({
        legacy: false, locale: 'en', fallbackLocale: 'en',
        messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false
      })],
      stubs: { ScenarioElapsedTimer: true }
    }
  })
}

describe('ScenarioPanel — the check\'s result next to its button', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockGetCurrentStep.mockResolvedValue(STEP)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps an empty slot by the button, and says there why a check failed', async () => {
    mockVerifyStep.mockResolvedValue({ passed: false, output: 'ERROR: no route to 192.168.20.0/24' })
    const wrapper = mountPanel()
    await flushPromises()
    const slot = () => wrapper.get('.step-actions-bar [data-testid="scenario-verify-slot"]')
    expect(slot().text()).toBe('')

    await wrapper.find('.verify-btn').trigger('click')
    await flushPromises()
    expect(slot().text()).toContain('no route to 192.168.20.0/24')
    expect(wrapper.find('.step-content [data-testid="scenario-verify-result"]').exists()).toBe(false)
  })

  it('shows a passed check\'s message in the validated pause about 2 s, then moves on', async () => {
    mockVerifyStep.mockResolvedValue({ passed: true, output: 'OK: the route is there', next_step: 1 })
    const wrapper = mountPanel()
    await flushPromises()
    await wrapper.find('.verify-btn').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="scenario-step-validated-output"]').text()).toBe('OK: the route is there')
    await vi.advanceTimersByTimeAsync(1900)
    expect(wrapper.get('[data-testid="scenario-step-validated-output"]').text()).toBe('OK: the route is there')

    mockGetCurrentStep.mockResolvedValue({ ...STEP, step_order: 1, position: 2, title: 'Second' })
    await vi.advanceTimersByTimeAsync(200)
    await flushPromises()
    expect(wrapper.get('[data-testid="scenario-step-title"]').text()).toContain('Second')
    expect(wrapper.get('[data-testid="scenario-verify-slot"]').text()).toBe('')
  })
})
