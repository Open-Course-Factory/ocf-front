/**
 * "Recommencer l'étape" runs the step's own setup again. A step without one
 * has nothing to reset: ocf-core says so (resettable), and the panel shows no
 * button rather than one the server refuses.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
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
  total_steps: 3,
  hints_total_count: 0,
  hints_revealed: 0
}

function mountPanel(options: { props?: Record<string, unknown>; realVerify?: boolean } = {}) {
  return mount(ScenarioPanel, {
    props: { scenarioSessionId: 'scen-1', isActive: true, ...options.props },
    global: {
      plugins: [createI18n({
        legacy: false,
        locale: 'en',
        fallbackLocale: 'en',
        messages: { en: {}, fr: {} },
        missingWarn: false,
        fallbackWarn: false
      })],
      stubs: {
        ScenarioElapsedTimer: true,
        // Both expose what the panel lets them do, and can submit regardless —
        // as a click racing a prop update would.
        ScenarioFlagSubmit: {
          name: 'ScenarioFlagSubmit',
          props: ['isActive', 'modelValue'],
          emits: ['update:modelValue', 'submit'],
          template: '<button class="flag-stub" :data-active="String(isActive)" @click="$emit(\'update:modelValue\', \'FLAG{x}\'); $nextTick(() => $emit(\'submit\'))"></button>'
        },
        ScenarioQuizPanel: {
          name: 'ScenarioQuizPanel',
          props: ['isActive'],
          emits: ['submit'],
          template: '<button class="quiz-stub" :data-active="String(isActive)" @click="$emit(\'submit\', { q1: \'a\' })"></button>'
        },
        ScenarioHintPanel: true,
        ProvisioningPhaseList: true,
        ScenarioVerifyButton: options.realVerify ? false : {
          name: 'ScenarioVerifyButton',
          emits: ['verify'],
          template: '<button class="verify-stub" @click="$emit(\'verify\')"></button>'
        }
      }
    }
  })
}

describe('ScenarioPanel step reset', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('offers no reset on a step without a setup of its own', async () => {
    mockGetCurrentStep.mockResolvedValue({ ...STEP, resettable: false })
    const wrapper = mountPanel({ props: { sessionStatus: 'active' } })
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-reset-step"]').exists()).toBe(false)
  })

  it('offers the reset on a step that has one', async () => {
    mockGetCurrentStep.mockResolvedValue({ ...STEP, resettable: true })
    const wrapper = mountPanel({ props: { sessionStatus: 'active' } })
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-reset-step"]').exists()).toBe(true)
  })
})
