/**
 * Tests for SessionDetailModal — the session-detail BaseModal extracted from
 * GroupScenariosTab.vue (commit c6 of #244).
 *
 * Decision: the modal uses useSessionDetail INTERNALLY and loads on open (keeps
 * the parent thinnest — parent just passes visible + result + groupId). It owns
 * exportCommandsCsv (it has the commands data). Emits `close`.
 *
 * Source markup (parent lines 1074–1500): a header info block, a steps/commands
 * tablist, the steps table (one row per step, QuizAnswerReview for quiz steps),
 * the commands tab (all/per-step modes, pagination), the export-commands button.
 *
 * Harness: real createI18n; QuizAnswerReview STUBBED; teacherService mocked so
 * the modal loads its own data on open.
 *
 * i18n note: empty test messages → assert on DOM structure + emits, not text.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const mockGetSessionDetail = vi.fn()
const mockGetSessionCommands = vi.fn()
const mockSkipToStep = vi.fn()
const mockValidateStep = vi.fn()
const mockShowConfirm = vi.fn()

vi.mock('../../src/services/domain/scenario', () => ({
  teacherService: {
    getSessionDetail: (...a: any[]) => mockGetSessionDetail(...a),
    getSessionCommands: (...a: any[]) => mockGetSessionCommands(...a),
    skipToStep: (...a: any[]) => mockSkipToStep(...a),
    validateStep: (...a: any[]) => mockValidateStep(...a),
  },
}))

// Avoid pulling in element-plus etc. via the notification composable.
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError: vi.fn(), showSuccess: vi.fn(), showConfirm: (...a: any[]) => mockShowConfirm(...a) }),
}))

import SessionDetailModal from '../../src/components/Groups/SessionDetailModal.vue'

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

function makeResult(sessionId = 'sess-1') {
  return { session_id: sessionId, user_id: 'u1', user_name: 'Alice', status: 'completed' }
}

function makeDetail(steps: any[]) {
  return {
    session_id: 'sess-1',
    user_id: 'u1',
    user_name: 'Alice',
    status: 'completed',
    started_at: '2026-05-10T10:00:00.000Z',
    steps,
  }
}

function terminalStep(order: number, title: string) {
  return {
    step_order: order,
    step_title: title,
    step_type: 'terminal',
    status: 'completed',
    verify_attempts: 1,
    hints_revealed: 0,
    time_spent_seconds: 10,
  }
}

function mountModal(props: Record<string, unknown> = {}) {
  return mount(SessionDetailModal, {
    props: {
      visible: true,
      result: makeResult('sess-1'),
      groupId: 'g1',
      ...props,
    },
    global: {
      plugins: [createTestI18n()],
      stubs: { QuizAnswerReview: true },
    },
  })
}

describe('SessionDetailModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSessionDetail.mockResolvedValue(makeDetail([terminalStep(0, 'First step'), terminalStep(1, 'Second step')]))
    mockGetSessionCommands.mockResolvedValue({
      commands: [
        { session_uuid: 's', sequence_num: 1, command_text: 'ls -la', executed_at: 1_700_000_000 },
      ],
      total: 1,
      limit: 100,
      offset: 0,
    })
  })

  it('stays closed while visible is false', () => {
    expect(mountModal({ visible: false }).find('[role="dialog"]').exists()).toBe(false)
  })

  it('loads the detail on open and renders one steps-table row per step', async () => {
    const wrapper = mountModal({ visible: true })
    await flushPromises()

    expect(wrapper.find('.base-modal-overlay').exists()).toBe(true)
    expect(mockGetSessionDetail).toHaveBeenCalledWith('g1', 'sess-1')

    const rows = wrapper.findAll('.steps-table tbody tr')
    expect(rows.length).toBeGreaterThanOrEqual(2)
    const text = wrapper.text()
    expect(text).toContain('First step')
    expect(text).toContain('Second step')
  })

  it('switches to the commands tab and renders the commands table', async () => {
    const wrapper = mountModal({ visible: true })
    await flushPromises()

    // Click the commands tab (second tab button).
    const tabs = wrapper.findAll('.detail-tab-btn')
    expect(tabs.length).toBe(2)
    await tabs[1].trigger('click')
    await flushPromises()

    expect(mockGetSessionCommands).toHaveBeenCalledWith('g1', 'sess-1', 100, 0, '')
    const cmdRows = wrapper.findAll('.commands-table tbody tr')
    expect(cmdRows.length).toBe(1)
    expect(cmdRows[0].text()).toContain('ls -la')
  })

  it('disables prev at the first page and enables next when more pages exist', async () => {
    mockGetSessionCommands.mockResolvedValue({
      commands: Array.from({ length: 100 }, (_, i) => ({
        session_uuid: 's', sequence_num: i + 1, command_text: `c${i}`, executed_at: 1_700_000_000 + i,
      })),
      total: 250, limit: 100, offset: 0,
    })
    const wrapper = mountModal({ visible: true })
    await flushPromises()
    await wrapper.findAll('.detail-tab-btn')[1].trigger('click')
    await flushPromises()

    const pageButtons = wrapper.findAll('.commands-page-buttons button')
    expect(pageButtons.length).toBe(2)
    // prev disabled at page 0, next enabled.
    expect(pageButtons[0].attributes('disabled')).toBeDefined()
    expect(pageButtons[1].attributes('disabled')).toBeUndefined()

    // Advancing fetches the next page (offset 100).
    await pageButtons[1].trigger('click')
    await flushPromises()
    expect(mockGetSessionCommands).toHaveBeenLastCalledWith('g1', 'sess-1', 100, 100, '')
  })

  describe('skip to a step', () => {
    function activeDetail() {
      return {
        ...makeDetail([
          { ...terminalStep(0, 'First step'), status: 'completed' },
          { ...terminalStep(1, 'Second step'), status: 'active' },
          { ...terminalStep(2, 'Third step'), status: 'locked' },
        ]),
        status: 'active',
      }
    }

    it('offers the skip only on locked steps of a running session', async () => {
      mockGetSessionDetail.mockResolvedValue(activeDetail())
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      const rows = wrapper.findAll('.steps-table tbody tr')
      expect(rows.map(r => r.find('.ocf-skip-step-btn').exists())).toEqual([false, false, true])
    })

    it('offers nothing on a finished session', async () => {
      mockGetSessionDetail.mockResolvedValue({ ...activeDetail(), status: 'completed' })
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      expect(wrapper.find('.ocf-skip-step-btn').exists()).toBe(false)
    })

    it('skips after confirmation and reloads the detail', async () => {
      mockGetSessionDetail.mockResolvedValue(activeDetail())
      mockShowConfirm.mockResolvedValue(true)
      mockSkipToStep.mockResolvedValue({ step_order: 2 })
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      await wrapper.find('.ocf-skip-step-btn').trigger('click')
      await flushPromises()

      expect(mockSkipToStep).toHaveBeenCalledWith('g1', 'sess-1', 2)
      expect(mockGetSessionDetail).toHaveBeenCalledTimes(2)
    })

    it('does nothing when the confirmation is declined', async () => {
      mockGetSessionDetail.mockResolvedValue(activeDetail())
      mockShowConfirm.mockResolvedValue(false)
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      await wrapper.find('.ocf-skip-step-btn').trigger('click')
      await flushPromises()

      expect(mockSkipToStep).not.toHaveBeenCalled()
    })
  })

  describe('validate the current step', () => {
    function detailOnStep(stepType: string, sessionStatus = 'active') {
      return {
        ...makeDetail([
          { ...terminalStep(0, 'First step'), status: 'completed' },
          { ...terminalStep(1, 'Second step'), step_type: stepType, status: 'active' },
          { ...terminalStep(2, 'Third step'), status: 'locked' },
        ]),
        status: sessionStatus,
      }
    }

    it('offers the validation on the current step only', async () => {
      mockGetSessionDetail.mockResolvedValue(detailOnStep('terminal'))
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      const rows = wrapper.findAll('.steps-table tbody tr')
      expect(rows.map(r => r.find('.ocf-validate-step-btn').exists())).toEqual([false, true, false])
    })

    it.each(['quiz', 'survey'])('offers no validation on a %s step', async (stepType) => {
      mockGetSessionDetail.mockResolvedValue(detailOnStep(stepType))
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      expect(wrapper.find('.ocf-validate-step-btn').exists()).toBe(false)
    })

    it('offers no validation on a finished session', async () => {
      mockGetSessionDetail.mockResolvedValue(detailOnStep('terminal', 'completed'))
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      expect(wrapper.find('.ocf-validate-step-btn').exists()).toBe(false)
    })

    it('validates after confirmation and reloads the detail', async () => {
      mockGetSessionDetail.mockResolvedValue(detailOnStep('flag'))
      mockShowConfirm.mockResolvedValue(true)
      mockValidateStep.mockResolvedValue({ passed: true, next_step: 2 })
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      await wrapper.find('.ocf-validate-step-btn').trigger('click')
      await flushPromises()

      expect(mockValidateStep).toHaveBeenCalledWith('g1', 'sess-1')
      expect(mockGetSessionDetail).toHaveBeenCalledTimes(2)
    })

    it('does nothing when the confirmation is declined', async () => {
      mockGetSessionDetail.mockResolvedValue(detailOnStep('terminal'))
      mockShowConfirm.mockResolvedValue(false)
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      await wrapper.find('.ocf-validate-step-btn').trigger('click')
      await flushPromises()

      expect(mockValidateStep).not.toHaveBeenCalled()
    })
  })

  describe('survey step', () => {
    function surveyStep(order: number) {
      return {
        ...terminalStep(order, 'Feedback'),
        step_type: 'survey',
        quiz_score: null,
        questions: [
          { id: 'q1', order: 0, question_text: 'Any comment?', question_type: 'free_text', student_answer: 'Nice', correct_answer: '', is_correct: false },
        ],
      }
    }

    it('labels the step as a survey, with no score badge', async () => {
      mockGetSessionDetail.mockResolvedValue(makeDetail([terminalStep(0, 'First step'), surveyStep(1)]))
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      const row = wrapper.findAll('.steps-table tbody tr')[1]
      expect(row.find('.step-type-chip').classes()).toContain('step-type-survey')
      expect(row.find('.step-type-label').text()).toBe('Survey')
      expect(row.find('.quiz-score-badge').exists()).toBe(false)
      // Not rendered as a terminal step either.
      expect(row.text()).not.toMatch(/attempt/i)
    })

    it('expands the answers with QuizAnswerReview in survey mode', async () => {
      mockGetSessionDetail.mockResolvedValue(makeDetail([surveyStep(0)]))
      const wrapper = mountModal({ visible: true })
      await flushPromises()

      const toggle = wrapper.find('.quiz-toggle-btn')
      expect(toggle.exists()).toBe(true)
      await toggle.trigger('click')

      const review = wrapper.findComponent({ name: 'QuizAnswerReview' })
      expect(wrapper.find('.quiz-questions-row').exists()).toBe(true)
      expect(review.exists()).toBe(true)
      expect(review.props('survey')).toBe(true)
    })
  })

  it('emits close when the BaseModal close button is clicked', async () => {
    const wrapper = mountModal({ visible: true })
    await flushPromises()
    await wrapper.find('.base-modal-close').trigger('click')
    expect(wrapper.emitted('close')).toBeTruthy()
  })
})
