/**
 * A teacher can hold the class before a step. A learner who finishes the step
 * before it does not move on: the panel says the step is done and waits, reads
 * the current step every 5 s (plus up to 3 s of jitter, so a class release does
 * not arrive in one burst), and once the gate has opened calls /continue ONCE —
 * it shares the learner's rate limit with verify, quiz and flag — then moves on
 * exactly as after a passed check.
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

// Upper bound of one poll delay: 5 s plus the full 3 s of jitter.
const MAX_POLL_DELAY_MS = 8000

function mountPanel(sessionStatus = 'active') {
  return mount(ScenarioPanel, {
    props: { scenarioSessionId: 'scen-1', isActive: true, sessionStatus },
    global: {
      plugins: [createI18n({
        legacy: false, locale: 'en', fallbackLocale: 'en',
        messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false
      })],
      stubs: { ScenarioElapsedTimer: true }
    }
  })
}

const waiting = (wrapper: ReturnType<typeof mountPanel>) =>
  wrapper.find('[data-testid="scenario-waiting-at-gate"]')

async function mountWaitingAfterVerify() {
  mockVerifyStep.mockResolvedValue({ passed: true, next_step: 1, waiting_at_gate: true })
  const wrapper = mountPanel()
  await flushPromises()
  await wrapper.find('.verify-btn').trigger('click')
  await flushPromises()
  // From here on, the step the backend reports is still held.
  mockGetCurrentStep.mockResolvedValue({ ...STEP, waiting_at_gate: true })
  mockGetCurrentStep.mockClear()
  return wrapper
}

describe('ScenarioPanel — waiting at the teacher\'s gate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    // Pin the jitter: every poll waits exactly 6.5 s, so call counts after a
    // timer advance do not depend on a random draw.
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    mockGetCurrentStep.mockResolvedValue(STEP)
    mockContinue.mockResolvedValue({ passed: true, next_step: 1, waiting_at_gate: false })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('shows the waiting state, with no answer to give, after a passed check', async () => {
    const wrapper = await mountWaitingAfterVerify()

    expect(waiting(wrapper).exists()).toBe(true)
    expect(waiting(wrapper).text()).toContain('Your trainer opens the next step for the whole class at the same time.')
    expect(wrapper.find('[data-testid="scenario-step-title"]').exists()).toBe(false)
    // The backend refuses verify, quiz and flag on a held step: the actions
    // stay in place, as the boards draw them, but none can be used.
    expect(wrapper.findAll('.verify-btn').every(b => b.attributes('disabled') !== undefined)).toBe(true)
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.find('[data-testid="scenario-info-ack"]').exists()).toBe(false)
  })

  it('shows the waiting state after a correct flag too', async () => {
    mockGetCurrentStep.mockResolvedValue({ ...STEP, step_type: 'flag', has_flag: true })
    mockSubmitFlag.mockResolvedValue({ correct: true, next_step: 1, waiting_at_gate: true })
    const wrapper = mountPanel()
    await flushPromises()

    await wrapper.find('input').setValue('FLAG{x}')
    await wrapper.find('input').trigger('keyup.enter')
    await flushPromises()

    expect(waiting(wrapper).exists()).toBe(true)
  })

  it('restores the waiting state when the page loads on a held learner', async () => {
    mockGetCurrentStep.mockResolvedValue({ ...STEP, waiting_at_gate: true })
    const wrapper = mountPanel()
    await flushPromises()

    expect(waiting(wrapper).exists()).toBe(true)
  })

  it('moves on when the page loads on a finished step whose gate has opened since', async () => {
    // The learner was held, the teacher opened the gate while the page was
    // closed: the step is done and nothing holds it any more.
    mockGetCurrentStep
      .mockResolvedValueOnce({ ...STEP, status: 'completed', waiting_at_gate: false })
      .mockResolvedValueOnce({ ...STEP, status: 'completed', waiting_at_gate: false })
      .mockResolvedValue({ ...STEP, step_order: 1, position: 2, title: 'Second' })
    const wrapper = mountPanel()
    await flushPromises()

    // The finished step is not offered again: the backend refuses its answer.
    expect(wrapper.findAll('.verify-btn').every(b => b.attributes('disabled') !== undefined)).toBe(true)

    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS)
    expect(mockContinue).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2000)
    await flushPromises()

    expect(wrapper.find('[data-testid="scenario-step-title"]').text()).toBe('Second')
  })

  it('does not wait on the finished last step of a run that is over', async () => {
    mockGetCurrentStep.mockResolvedValue({ ...STEP, status: 'completed', waiting_at_gate: false })
    const wrapper = mountPanel('completed')
    await flushPromises()

    expect(waiting(wrapper).exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS * 2)
    expect(mockContinue).not.toHaveBeenCalled()
  })

  it('reads the current step every 5 to 8 seconds, without calling continue, while the gate holds', async () => {
    await mountWaitingAfterVerify()

    await vi.advanceTimersByTimeAsync(4999)
    expect(mockGetCurrentStep).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS - 4999)
    expect(mockGetCurrentStep).toHaveBeenCalledTimes(1)
    expect(mockGetCurrentStep).toHaveBeenCalledWith('scen-1')

    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS)
    expect(mockGetCurrentStep).toHaveBeenCalledTimes(2)
    expect(mockContinue).not.toHaveBeenCalled()
  })

  it('calls continue once the gate opens, then moves on to the next step', async () => {
    const wrapper = await mountWaitingAfterVerify()

    // The poll finds the gate open; the load after the move finds step two.
    mockGetCurrentStep
      .mockResolvedValueOnce(STEP)
      .mockResolvedValue({ ...STEP, step_order: 1, position: 2, title: 'Second' })
    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS)

    expect(mockContinue).toHaveBeenCalledTimes(1)
    expect(mockContinue).toHaveBeenCalledWith('scen-1')
    // Same path as a passed check: the validated hold, then the next step.
    expect(waiting(wrapper).exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(2000)
    await flushPromises()

    expect(wrapper.find('[data-testid="scenario-step-title"]').text()).toBe('Second')

    // Released: no more polling.
    const reads = mockGetCurrentStep.mock.calls.length
    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS * 2)
    expect(mockGetCurrentStep).toHaveBeenCalledTimes(reads)
    expect(mockContinue).toHaveBeenCalledTimes(1)
  })

  it('keeps waiting when the gate closes again before continue', async () => {
    const wrapper = await mountWaitingAfterVerify()

    mockGetCurrentStep.mockResolvedValue(STEP)
    mockContinue.mockResolvedValue({ passed: true, waiting_at_gate: true })
    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS)

    expect(mockContinue).toHaveBeenCalledTimes(1)
    expect(waiting(wrapper).exists()).toBe(true)
  })

  it('shows where the run really is when continue answers 409', async () => {
    const wrapper = await mountWaitingAfterVerify()

    mockGetCurrentStep.mockResolvedValue(STEP)
    mockContinue.mockRejectedValue({ response: { status: 409 } })
    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS)
    await flushPromises()

    expect(waiting(wrapper).exists()).toBe(false)
    expect(wrapper.find('[data-testid="scenario-step-title"]').text()).toBe('First')
  })

  it('does not ask while the page is hidden', async () => {
    await mountWaitingAfterVerify()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)

    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS * 2)
    expect(mockGetCurrentStep).not.toHaveBeenCalled()

    hidden.mockRestore()
    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS)
    expect(mockGetCurrentStep).toHaveBeenCalledTimes(1)
  })

  it('stops asking once the panel is gone', async () => {
    const wrapper = await mountWaitingAfterVerify()

    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(MAX_POLL_DELAY_MS * 3)

    expect(mockGetCurrentStep).not.toHaveBeenCalled()
    expect(mockContinue).not.toHaveBeenCalled()
  })
})
