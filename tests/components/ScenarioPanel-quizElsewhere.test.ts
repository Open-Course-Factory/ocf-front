/**
 * On a quiz step the quiz is drawn in the page's main area, and the panel says
 * where to answer. It mentions the terminal only when the run shows one.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showConfirm: vi.fn(), showError: vi.fn(), showSuccess: vi.fn(), showInfo: vi.fn(), showWarning: vi.fn() })
}))

vi.mock('../../src/services/domain/scenario', async importOriginal => {
  const actual = await importOriginal<typeof import('../../src/services/domain/scenario')>()
  return {
    quizResultAwaitsReview: actual.quizResultAwaitsReview,
    scenarioSessionService: {
      getCurrentStep: vi.fn().mockResolvedValue({
        step_order: 1, title: 'QCM', text: '', step_type: 'quiz', status: 'active', total_steps: 1,
        hints_total_count: 0, hints_revealed: 0, show_immediate_feedback: false,
        questions: [{ id: 'q1', order: 0, question_text: 'Q?', question_type: 'multiple_choice', options: '["a","b"]' }]
      }),
      getSessionInfo: vi.fn().mockResolvedValue({ status: 'active' }),
      getScenario: vi.fn().mockResolvedValue(null),
      getStepByOrder: vi.fn(), revealHint: vi.fn(), verifyStep: vi.fn(), reprovisionStep: vi.fn(),
      submitFlag: vi.fn(), submitQuiz: vi.fn(), abandonSession: vi.fn()
    }
  }
})

import ScenarioPanel from '../../src/components/Terminal/ScenarioPanel.vue'

async function hint(machineHidden: boolean) {
  const wrapper = mount(ScenarioPanel, {
    props: { scenarioSessionId: 'scen-1', isActive: true, sessionStatus: 'active', quizTarget: 'body', machineHidden },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { ScenarioElapsedTimer: true, ScenarioQuizPanel: true, ScenarioHintPanel: true, ProvisioningPhaseList: true, Teleport: true }
    }
  })
  await flushPromises()
  return wrapper.get('[data-testid="quiz-elsewhere"]').text()
}

describe('ScenarioPanel — where to answer a quiz', () => {
  it('says the terminal stays underneath on a run that shows it', async () => {
    expect(await hint(false)).toContain('terminal')
  })

  it('never mentions a terminal on a run that hides its machine', async () => {
    expect(await hint(true)).not.toContain('terminal')
  })
})
