/**
 * The fold a learner saved on a lab's page is theirs to undo there. A panel
 * that cannot fold (a public challenge's) has no button to unfold it, so it
 * must not inherit that fold.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const mockShowConfirm = vi.fn()
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showConfirm: (...a: any[]) => mockShowConfirm(...a),
    showError: vi.fn(),
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn()
  })
}))

const mockGetCurrentStep = vi.fn()
const mockGetScenario = vi.fn()
const mockSkipToStep = vi.fn()

vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getCurrentStep: (...a: any[]) => mockGetCurrentStep(...a),
    getSessionInfo: vi.fn().mockResolvedValue({ id: 'scen-1', scenario_id: 'sc-1', status: 'active' }),
    getScenario: (...a: any[]) => mockGetScenario(...a),
    getStepByOrder: vi.fn(),
    revealHint: vi.fn(),
    verifyStep: vi.fn(),
    reprovisionStep: vi.fn(),
    skipToStep: (...a: any[]) => mockSkipToStep(...a),
    submitFlag: vi.fn(),
    submitQuiz: vi.fn(),
    abandonSession: vi.fn()
  }
}))

import ScenarioPanel from '../../src/components/Terminal/ScenarioPanel.vue'

const STEP = {
  step_order: 0,
  position: 1,
  step_orders: [0],
  title: 'First',
  text: 'Do it.',
  step_type: 'terminal',
  status: 'active',
  total_steps: 1,
  hints_total_count: 0,
  hints_revealed: 0
}

function mountPanel(collapsible: boolean) {
  return mount(ScenarioPanel, {
    props: { scenarioSessionId: 'scen-1', isActive: true, sessionStatus: 'active', collapsible },
    attachTo: document.body,
    global: {
      plugins: [createI18n({
        legacy: false, locale: 'en', fallbackLocale: 'en',
        messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false
      })],
      stubs: { ScenarioElapsedTimer: true }
    }
  })
}

describe('ScenarioPanel — a fold saved on another page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.setItem('scenario_panel_collapsed', 'true')
    mockGetCurrentStep.mockResolvedValue(STEP)
    mockGetScenario.mockResolvedValue({ id: 'sc-1', name: 'lab', title: 'Lab' })
  })

  it('shows the instructions of a panel that cannot fold', async () => {
    const wrapper = mountPanel(false)
    await flushPromises()

    expect(wrapper.find('.panel-content').isVisible()).toBe(true)
  })

  it('keeps the fold of a panel that can fold', async () => {
    const wrapper = mountPanel(true)
    await flushPromises()

    expect(wrapper.find('.panel-content').isVisible()).toBe(false)
  })
})
