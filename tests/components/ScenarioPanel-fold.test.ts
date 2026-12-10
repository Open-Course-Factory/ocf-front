/**
 * The instructions fold to a rail from a button at their top right, the
 * mirror of a lab run's network column, folded from its top left.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const showConfirm = vi.fn()
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showConfirm: (...a: unknown[]) => showConfirm(...a),
    showError: vi.fn(),
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn()
  })
}))

const mockGetCurrentStep = vi.fn()
const mockGetStepByOrder = vi.fn()
const mockRevealHint = vi.fn()

vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getCurrentStep: (...a: any[]) => mockGetCurrentStep(...a),
    getSessionInfo: vi.fn().mockResolvedValue({ id: 'scen-1', scenario_id: 'sc-1', status: 'active' }),
    getScenario: vi.fn().mockResolvedValue({ id: 'sc-1', name: 'lab', title: 'Lab' }),
    getStepByOrder: (...a: any[]) => mockGetStepByOrder(...a),
    revealHint: (...a: any[]) => mockRevealHint(...a),
    verifyStep: vi.fn(),
    reprovisionStep: vi.fn(),
    skipToStep: vi.fn(),
    submitFlag: vi.fn(),
    submitQuiz: vi.fn(),
    abandonSession: vi.fn()
  }
}))

import ScenarioPanel from '../../src/components/Terminal/ScenarioPanel.vue'

const step = (order: number, status: string, revealed: number) => ({
  step_order: order,
  position: order + 1,
  step_orders: [0, 1],
  title: `Step ${order}`,
  text: 'Do it.',
  step_type: 'terminal',
  status,
  total_steps: 2,
  hints_total_count: 3,
  hints_revealed: revealed
})

function mountPanel(props: Record<string, unknown> = {}) {
  return mount(ScenarioPanel, {
    props: { scenarioSessionId: 'scen-1', isActive: true, sessionStatus: 'active', ...props },
    global: {
      plugins: [createI18n({
        legacy: false, locale: 'en', fallbackLocale: 'en',
        messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false
      })],
      stubs: { ScenarioElapsedTimer: true }
    }
  })
}

describe('ScenarioPanel — folding the instructions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    mockGetCurrentStep.mockResolvedValue(step(0, 'active', 0))
  })

  it('folds from a button on the line of its title, which stays on the rail to unfold it', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    const fold = () => wrapper.get('.labinux-scenario-panel-fold [data-testid="scenario-panel-fold"]')
    expect(fold().attributes('aria-expanded')).toBe('true')

    await fold().trigger('click')
    expect(wrapper.get('.scenario-panel').classes()).toContain('collapsed')
    expect(fold().isVisible()).toBe(true)
    expect(fold().attributes('aria-expanded')).toBe('false')
    expect(wrapper.emitted('collapsed')).toEqual([[true]])

    await fold().trigger('click')
    expect(wrapper.get('.scenario-panel').classes()).not.toContain('collapsed')
  })

  it('has no fold button where the page keeps the instructions open', async () => {
    const wrapper = mountPanel({ collapsible: false })
    await flushPromises()
    expect(wrapper.find('[data-testid="scenario-panel-fold"]').exists()).toBe(false)
  })
})
