/**
 * In a lab of several machines, each step says which machine it runs on: the
 * panel tells the page, so the learner lands on that machine's terminal.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showConfirm: vi.fn(),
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

describe('ScenarioPanel — the machine a step runs on', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetStepByOrder.mockResolvedValue(step(0, 'completed', 0))
  })

  it('tells the page the current step\'s machine', async () => {
    mockGetCurrentStep.mockResolvedValue({ ...step(1, 'active', 0), machine: 'web' })
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.emitted('step-machine')).toEqual([['web']])
  })

  it('says the main machine for a step that names none', async () => {
    mockGetCurrentStep.mockResolvedValue(step(1, 'active', 0))
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.emitted('step-machine')).toEqual([['']])
  })

  it('leaves the terminals alone while the learner reviews a past step', async () => {
    mockGetCurrentStep.mockResolvedValue({ ...step(1, 'active', 0), machine: 'web' })
    mockGetStepByOrder.mockResolvedValue({ ...step(0, 'completed', 0), machine: 'router' })
    const wrapper = mountPanel()
    await flushPromises()
    await wrapper.findAll('[data-testid="scenario-progress-dot"]')[0].trigger('click')
    await flushPromises()
    expect(wrapper.emitted('step-machine')).toEqual([['web']])
  })
})
