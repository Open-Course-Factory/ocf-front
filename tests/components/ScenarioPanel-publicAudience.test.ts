/**
 * The same panel serves a class lab and a public challenge. A challenge's
 * visitor has no account and no trainer: the panel says "lab", keeps its one
 * clock out (the page header has it), offers no list of runs at the end, and
 * shows what the page puts above the steps.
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
  total_steps: 1,
  hints_total_count: 0,
  hints_revealed: 0
}

function mountPanel(audience: 'class' | 'public') {
  return mount(ScenarioPanel, {
    props: { scenarioSessionId: 'scen-1', isActive: true, audience },
    slots: { banner: '<div class="banner-stub">The server will not boot</div>' },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: {
        ScenarioElapsedTimer: { template: '<span class="timer-stub"></span>' },
        ScenarioHintPanel: true,
        ProvisioningPhaseList: true,
        ScenarioVerifyButton: { emits: ['verify'], template: '<button class="verify-stub" @click="$emit(\'verify\')"></button>' },
        'router-link': { template: '<a class="router-link-stub"><slot /></a>' }
      }
    }
  })
}

describe('ScenarioPanel — whether the step has a command to click', () => {
  it.each([
    ['Tapez `top`, puis `climat`.', false],
    ['Copiez `climat`{{copy}}.', false],
    ['Lancez `climat`{{exec}}.', true]
  ])('%s', async (text, clickable) => {
    mockGetCurrentStep.mockResolvedValue({ ...STEP, text })
    mockGetSessionInfo.mockResolvedValue({})
    const wrapper = mountPanel('public')
    await flushPromises()
    expect((wrapper.vm as unknown as { hasCommands: boolean }).hasCommands).toBe(clickable)
  })
})

describe('ScenarioPanel for a public challenge', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the page banner above the step, and no clock of its own', async () => {
    mockGetCurrentStep.mockResolvedValue(STEP)
    const wrapper = mountPanel('public')
    await flushPromises()

    expect(wrapper.find('.banner-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('Find the key')
    expect(wrapper.find('.timer-stub').exists()).toBe(false)
  })

  it('keeps the clock in a class lab', async () => {
    mockGetCurrentStep.mockResolvedValue(STEP)
    const wrapper = mountPanel('class')
    await flushPromises()

    expect(wrapper.find('.timer-stub').exists()).toBe(true)
  })

  it('ends without the link to "my scenarios", which needs an account', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    mockGetCurrentStep.mockResolvedValue(STEP)
    mockVerifyStep.mockResolvedValue({ passed: true })
    const pub = mountPanel('public')
    const cls = mountPanel('class')
    await flushPromises()
    await pub.get('.verify-stub').trigger('click')
    await cls.get('.verify-stub').trigger('click')
    await flushPromises()
    // The last step says it is validated first.
    vi.advanceTimersByTime(2000)
    vi.useRealTimers()
    await flushPromises()

    expect(pub.get('[data-testid="scenario-completed"]').text()).toContain('Lab terminé')
    expect(pub.find('.router-link-stub').exists()).toBe(false)
    expect(cls.find('.router-link-stub').exists()).toBe(true)
  })

  it('says "lab" when the step cannot be loaded', async () => {
    mockGetCurrentStep.mockRejectedValue(new Error('down'))
    const wrapper = mountPanel('public')
    await flushPromises()

    expect(wrapper.get('[data-testid="scenario-panel-error"]').text()).toContain('Le lab n\'a pas pu être chargé.')
  })
})
