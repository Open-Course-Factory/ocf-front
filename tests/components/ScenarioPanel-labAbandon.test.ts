/**
 * Abandoning a lab run of several machines deletes them all and the work on
 * them: the confirm says so, naming the machines.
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

describe('ScenarioPanel — abandoning a lab run of several machines', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetCurrentStep.mockResolvedValue(step(0, 'active', 0))
    showConfirm.mockResolvedValue(false)
  })

  it('names the machines the abandon deletes', async () => {
    const wrapper = mountPanel({ labMachines: ['router', 'web', 'files'] })
    await flushPromises()
    await (wrapper.vm as unknown as { abandon(): Promise<void> }).abandon()
    expect(showConfirm.mock.calls[0][0]).toContain('the 3 machines of the lab (router, web, files)')
  })

  it('keeps its usual words for a run of one machine', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    await (wrapper.vm as unknown as { abandon(): Promise<void> }).abandon()
    expect(showConfirm.mock.calls[0][0]).toContain('This attempt ends and cannot be resumed.')
  })
})
