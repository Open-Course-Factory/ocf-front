/**
 * Scenario history: a paused run reads as paused, and only a resumable run
 * offers Resume.
 *
 * GET /scenario-sessions/my carries `resumable` and `resume_mode` ("live" |
 * "paused", absent when the run cannot be resumed). The page used to offer
 * Resume on `status === 'active'` alone — the same re-derivation that sent the
 * launcher into a container deleted the day before (see
 * ScenarioLauncher-deadRun.test.ts). It must follow the backend's verdict, and
 * show a paused run distinctly.
 */

import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

const routerPushMock = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPushMock }),
}))

const getMySessionsMock = vi.fn()
const abandonSessionMock = vi.fn().mockResolvedValue(undefined)
const launchScenarioMock = vi.fn()
const resumeSessionMock = vi.fn()
const pollProvisioningStatusMock = vi.fn().mockResolvedValue(undefined)
vi.mock('../../src/services/domain/scenario', () => ({
  scenarioSessionService: {
    getMyScenarioSessions: (...args: any[]) => getMySessionsMock(...args),
    abandonSession: (...args: any[]) => abandonSessionMock(...args),
    launchScenario: (...args: any[]) => launchScenarioMock(...args),
    resumeSession: (...args: any[]) => resumeSessionMock(...args),
  },
  pollProvisioningStatus: (...args: any[]) => pollProvisioningStatusMock(...args),
}))

// The quota-full resume message names the machines that use the quota.
vi.mock('../../src/services/domain/terminal', () => ({
  terminalService: {
    getMyUsage: vi.fn().mockResolvedValue({
      active_sessions: [
        { session_id: 't-run', name: 'lab-web', size_key: 'm', counts_toward_quota: true },
        { session_id: 't-paused', name: 'lab-db', size_key: 's', counts_toward_quota: false },
      ],
    }),
  }
}))

// Start over and Abandon ask first — whichever way the page asks, the learner
// says yes here.
const showErrorMock = vi.fn()
const showConfirmMock = vi.fn().mockResolvedValue(true)
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showError: (...args: any[]) => showErrorMock(...args),
    showConfirm: (...args: any[]) => showConfirmMock(...args),
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn(),
    showMessage: vi.fn(),
    showAlert: vi.fn(),
    showPrompt: vi.fn(),
  })
}))

import i18n from '../../src/i18n'
import MyScenarios from '../../src/components/Pages/MyScenarios.vue'

function mountPage(locale: 'en' | 'fr' = 'en') {
  return mount(MyScenarios, {
    global: {
      plugins: [createI18n({
        legacy: false,
        locale,
        fallbackLocale: 'en',
        messages: { en: {}, fr: {} },
        missingWarn: false,
        fallbackWarn: false,
      })],
      stubs: { ...openMenus,
        ProgressBar: true,
        'router-link': { props: ['to'], template: '<a class="router-link-stub" :data-to="JSON.stringify(to)"><slot /></a>' },
      }
    }
  })
}

const BASE_RUN = {
  id: 'sess-1',
  scenario_id: 'sc1',
  scenario_title: 'GameShell',
  status: 'active',
  terminal_session_id: 'term-1',
  current_step: 4,
  total_steps: 36,
  completed_steps: 3,
  started_at: new Date().toISOString(),
}

const stateOf = (wrapper: ReturnType<typeof mountPage>) => wrapper.get('[data-testid="lab-run-state"]').text()

function resumeLinks(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAll('.router-link-stub').filter(a => /Resume|Reprendre/.test(a.text()))
}

describe('MyScenarios — paused and non-resumable runs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows a paused run as paused', async () => {
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, resumable: true, resume_mode: 'paused' }])

    const wrapper = mountPage()
    await flushPromises()

    expect(stateOf(wrapper)).toBe('Paused')
  })

  it('shows the paused state in French', async () => {
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, resumable: true, resume_mode: 'paused' }])

    const wrapper = mountPage('fr')
    await flushPromises()

    expect(stateOf(wrapper)).toBe('En pause')
  })

  it('still offers Resume on a paused run, into its session view', async () => {
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, resumable: true, resume_mode: 'paused' }])

    const wrapper = mountPage()
    await flushPromises()

    const links = resumeLinks(wrapper)
    expect(links).toHaveLength(1)
    expect(links[0].attributes('data-to')).toContain('term-1')
  })

  it('shows no paused badge on a live run', async () => {
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, resumable: true, resume_mode: 'live' }])

    const wrapper = mountPage()
    await flushPromises()

    expect(stateOf(wrapper)).not.toBe('Paused')
    expect(resumeLinks(wrapper)).toHaveLength(1)
  })

  it('offers no Resume on a completed run', async () => {
    getMySessionsMock.mockResolvedValue([
      { ...BASE_RUN, status: 'completed', resumable: false, completed_at: new Date().toISOString(), grade: 100 }
    ])

    const wrapper = mountPage()
    await flushPromises()

    expect(resumeLinks(wrapper)).toHaveLength(0)
    expect(stateOf(wrapper)).not.toBe('Paused')
  })

  it('offers no Resume on an "active" run the backend reports as not resumable', async () => {
    // The row still reads active because nothing has looked at its terminal,
    // which is gone. Resume would lead into a dead container.
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, resumable: false }])

    const wrapper = mountPage()
    await flushPromises()

    expect(resumeLinks(wrapper)).toHaveLength(0)
  })
})

/**
 * A run the backend reports as not resumable is over, whatever its row says:
 * `status` stays 'active' until something looks at the terminal, which is
 * gone. The card must say so — in the launcher's words ("Previous run ended" /
 * "Session précédente terminée") — and the "Active" filter must not count it,
 * or the learner is sent looking for a run they cannot open.
 */
describe('MyScenarios — an "active" run that cannot be resumed', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const DEAD_RUN = { ...BASE_RUN, resumable: false }

  const toResume = (wrapper: ReturnType<typeof mountPage>) => wrapper.get('[data-testid="filter-resumable"]')

  it('reads as ended, not active', async () => {
    getMySessionsMock.mockResolvedValue([DEAD_RUN])

    const wrapper = mountPage()
    await flushPromises()

    expect(stateOf(wrapper)).toBe('Ended')
  })

  it('reads as ended in French', async () => {
    getMySessionsMock.mockResolvedValue([DEAD_RUN])

    const wrapper = mountPage('fr')
    await flushPromises()

    expect(stateOf(wrapper)).toBe('Interrompu')
  })

  it('is not counted or listed under Active', async () => {
    getMySessionsMock.mockResolvedValue([DEAD_RUN, { ...BASE_RUN, id: 'sess-2', scenario_id: 'sc2', resumable: true, resume_mode: 'live' }])

    const wrapper = mountPage()
    await flushPromises()

    const tab = toResume(wrapper)
    expect(tab.find('small').text()).toBe('1')

    await tab.trigger('click')
    expect(wrapper.findAll('[data-testid="lab-history-row"]')).toHaveLength(1)
    expect(stateOf(wrapper)).toBe('In progress')
  })

  it('reads a non-resumable provisioning run as ended too, as the launcher does', async () => {
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, status: 'provisioning', resumable: false }])

    const wrapper = mountPage()
    await flushPromises()

    expect(stateOf(wrapper)).toBe('Ended')
  })

  it('leaves completed runs as they were', async () => {
    getMySessionsMock.mockResolvedValue([
      { ...BASE_RUN, status: 'completed', resumable: false, completed_at: new Date().toISOString(), grade: 100 }
    ])

    const wrapper = mountPage()
    await flushPromises()

    expect(stateOf(wrapper)).toBe('Completed')
    expect(wrapper.get('[data-testid="filter-completed"]').find('small').text()).toBe('1')
  })
})

/**
 * The paused badge names the step to resume at from `completed_steps`. When
 * that field is missing or not a number the badge must fall back to a plain
 * "Paused" — never "resume at step NaN".
 */
describe('MyScenarios — paused badge without a usable step count', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each([
    ['missing', undefined],
    ['not a number', 'three']
  ])('shows a plain Paused badge when completed_steps is %s', async (_label, completedSteps) => {
    getMySessionsMock.mockResolvedValue([
      { ...BASE_RUN, completed_steps: completedSteps, resumable: true, resume_mode: 'paused' }
    ])

    const wrapper = mountPage()
    await flushPromises()

    const details = wrapper.get('[data-testid="lab-history-row"] small').text()
    expect(details).toContain('Paused')
    expect(details).not.toMatch(/NaN/)
    expect(details).not.toMatch(/at step/i)
  })

  it('still names the step when completed_steps is a number', async () => {
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, completed_steps: 3, resumable: true, resume_mode: 'paused' }])

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('[data-testid="lab-history-row"] small').text()).toMatch(/step 4/)
  })
})

/**
 * A run whose container is gone but which is not over (`resume_mode:
 * 'rebuild'`): the history offers the same ways forward as the launcher card —
 * Rebuild and resume, which builds a new machine at the learner's step and
 * opens it at once (the session view shows the replay), and Start over, which
 * abandons the run and launches a fresh one. Abandon stays. Nothing leads into
 * the terminal that is gone: no Resume link, and the card itself is not a
 * control.
 */
describe('MyScenarios — a run to rebuild', () => {
  // GET /scenario-sessions/my also names the run's organization — the one its
  // terminal was filed under, whose trainers supervise it — and the language
  // it is played in (ocf-core MR D).
  const REBUILD_RUN = { ...BASE_RUN, resumable: true, resume_mode: 'rebuild', organization_id: 'org-class', locale: 'fr' }

  const refusal = (status: number, data: Record<string, unknown>) => ({ response: { status, data } })
  const BUDGET = refusal(403, { source: 'budget', reason: 'budget_exhausted', error_code: 403, error_message: 'Resource budget exhausted' })
  const DUNNING = refusal(402, { error_code: 'subscription_past_due', source: 'dunning', error_message: 'Your subscription payment is overdue.' })

  beforeEach(() => {
    vi.clearAllMocks()
    getMySessionsMock.mockResolvedValue([REBUILD_RUN])
    abandonSessionMock.mockResolvedValue(undefined)
    pollProvisioningStatusMock.mockResolvedValue(undefined)
    showConfirmMock.mockResolvedValue(true)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  async function mountAndClick(testid: string) {
    const wrapper = mountPage()
    await flushPromises()
    await wrapper.find(`[data-testid="${testid}"]`).trigger('click')
    await flushPromises()
    return wrapper
  }

  it('says the environment is lost, the progress kept, and at which step', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('[data-testid="lab-history-row"] small').text()).toContain('Environment lost — progress kept (step 4)')
  })

  it('is listed among the labs to resume: the run is not over', async () => {
    const wrapper = mountPage()
    await flushPromises()

    const tab = wrapper.get('[data-testid="filter-resumable"]')
    expect(tab.find('small').text()).toBe('1')
  })

  it('offers Rebuild and resume, Start over and Abandon — no Resume into the gone terminal', async () => {
    const wrapper = mountPage()
    await flushPromises()

    const rebuild = wrapper.find('[data-testid="scenario-rebuild-btn"]')
    expect(rebuild.exists()).toBe(true)
    expect(rebuild.text()).toBe('Rebuild')
    expect(wrapper.find('[data-testid="scenario-start-over-btn"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="lab-history-abandon"]').exists()).toBe(true)
    expect(resumeLinks(wrapper)).toHaveLength(0)
  })

  it('opens the new terminal as soon as the resume answers, without waiting for the replay', async () => {
    resumeSessionMock.mockResolvedValue({
      terminal_session_id: 'term-new',
      scenario_session_id: 'sess-1',
      status: 'provisioning',
      provisioning_phase: 'replay',
      provisioning_timeout_seconds: 900,
    })

    await mountAndClick('scenario-rebuild-btn')

    expect(resumeSessionMock).toHaveBeenCalledWith('sess-1')
    expect(pollProvisioningStatusMock).not.toHaveBeenCalled()
    expect(routerPushMock).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'term-new' } })
  })

  // The run's own organization and language, not whatever the page happens to
  // know: without the organization the new terminal is filed under none, and
  // the learner drops out of their trainer's live view; without the language a
  // French learner starts over in the scenario's source language.
  it('Start over abandons the run, then launches it again in the run\'s organization and language', async () => {
    launchScenarioMock.mockResolvedValue({ terminal_session_id: 'term-fresh', scenario_session_id: 'sess-2', status: 'active' })

    await mountAndClick('scenario-start-over-btn')

    expect(abandonSessionMock).toHaveBeenCalledWith('sess-1')
    expect(launchScenarioMock).toHaveBeenCalledWith('sc1', { organization_id: 'org-class', locale: 'fr' })
    expect(abandonSessionMock.mock.invocationCallOrder[0])
      .toBeLessThan(launchScenarioMock.mock.invocationCallOrder[0])
    expect(routerPushMock).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'term-fresh' }, state: { launched: true, askedAt: expect.any(Number) } })
  })

  it('explains a budget refusal of the rebuild without sending the learner to destroy their progress', async () => {
    resumeSessionMock.mockRejectedValue(BUDGET)

    await mountAndClick('scenario-rebuild-btn')

    expect(showErrorMock).toHaveBeenCalledTimes(1)
    const message = String(showErrorMock.mock.calls[0][0])
    expect(message).toMatch(/quota is full/i)
    expect(message).toMatch(/lab-web \(M\)/)
    expect(message).not.toMatch(/lab-db/)
    expect(message).toMatch(/progress is kept/i)
    expect(message).not.toMatch(/start over|abandon/i)
    expect(routerPushMock).not.toHaveBeenCalled()
  })

  it('offers the subscription dashboard when the rebuild is refused for an overdue payment', async () => {
    resumeSessionMock.mockRejectedValue(DUNNING)

    await mountAndClick('scenario-rebuild-btn')

    expect(showConfirmMock).toHaveBeenCalledWith(
      expect.stringMatching(/past due/i),
      expect.stringMatching(/Payment issue/i),
      expect.anything()
    )
    expect(showErrorMock).not.toHaveBeenCalled()
    expect(routerPushMock).toHaveBeenCalledWith('/subscription-dashboard')
  })

  it('explains a budget refusal of the new launch after Start over in launch words', async () => {
    launchScenarioMock.mockRejectedValue(BUDGET)

    await mountAndClick('scenario-start-over-btn')

    expect(abandonSessionMock).toHaveBeenCalledWith('sess-1')
    expect(showErrorMock).toHaveBeenCalledTimes(1)
    const message = String(showErrorMock.mock.calls[0][0])
    expect(message).toMatch(/budget|in use/i)
    // The run a resume message would name is already abandoned.
    expect(message).not.toMatch(/rebuil|abandon it/i)
    expect(routerPushMock).not.toHaveBeenCalled()
  })

  it('offers the subscription dashboard when the new launch after Start over is refused for an overdue payment', async () => {
    launchScenarioMock.mockRejectedValue(DUNNING)

    await mountAndClick('scenario-start-over-btn')

    expect(showConfirmMock).toHaveBeenCalledWith(
      expect.stringMatching(/past due/i),
      expect.stringMatching(/Payment issue/i),
      expect.anything()
    )
    expect(showErrorMock).not.toHaveBeenCalled()
    expect(routerPushMock).toHaveBeenCalledWith('/subscription-dashboard')
  })

  // Start over has already abandoned the run when the launch is refused: a
  // cause that a retry cannot change is named — in launch words, since there
  // is no run left — never "try again".
  it.each([
    ['the plan no longer covers the machine',
      refusal(403, { reason: 'not_in_plan', error_message: 'Your plan does not cover the machine this scenario needs.' }),
      [/plan no longer covers this machine/i, /ask your trainer/i]],
    ['the learner is no longer a member of the organization',
      refusal(403, { error_message: 'You are not a member of the requested organization' }), [/ask your trainer/i]],
    ['the scenario was archived',
      refusal(409, { error_message: 'scenario is archived' }), [/ask your trainer/i]],
  ])('explains the launch after Start over refused because %s', async (_label, err, expected) => {
    launchScenarioMock.mockRejectedValue(err)

    await mountAndClick('scenario-start-over-btn')

    expect(abandonSessionMock).toHaveBeenCalledWith('sess-1')
    expect(showErrorMock).toHaveBeenCalledTimes(1)
    const message = String(showErrorMock.mock.calls[0][0])
    for (const pattern of expected as RegExp[]) expect(message).toMatch(pattern)
    expect(message).not.toMatch(/try again|abandon|rebuil/i)
    expect(message).not.toContain((err as any).response.data.error_message)
    expect(routerPushMock).not.toHaveBeenCalled()
  })

  it('offers Start over on a paused run too, beside its Resume', async () => {
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, resumable: true, resume_mode: 'paused' }])

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="scenario-start-over-btn"]').exists()).toBe(true)
    expect(resumeLinks(wrapper)).toHaveLength(1)
    expect(wrapper.find('[data-testid="scenario-rebuild-btn"]').exists()).toBe(false)
  })
})

describe('MyScenarios — one row per lab', () => {
  beforeEach(() => vi.clearAllMocks())
  const titles = (wrapper: ReturnType<typeof mountPage>) => wrapper.findAll('[data-testid="lab-history-row"] strong').map(n => n.text())
  const done = (id: string, grade: number) => ({ ...BASE_RUN, id, status: 'completed', grade, terminal_session_id: `term-${id}` })

  it('folds the earlier attempts under the run that counts, with the best grade', async () => {
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, id: 'r3', status: 'abandoned' }, done('r2', 60), done('r1', 90)])
    const wrapper = mountPage()
    await flushPromises()

    expect(titles(wrapper)).toEqual(['GameShell'])
    expect(stateOf(wrapper)).toBe('Completed')
    expect(wrapper.get('[data-testid="grade"]').text()).toBe('60%')
    expect(wrapper.get('[data-testid="best-grade"]').text()).toContain('90%')
    expect(wrapper.find('[data-testid="earlier-attempts"]').exists()).toBe(false)

    await wrapper.get('[data-testid="show-attempts"]').trigger('click')
    const attempts = wrapper.findAll('[data-testid="earlier-attempts"] li').map(li => li.text())
    expect(attempts).toHaveLength(2)
    expect(attempts[0]).toContain('Abandoned')
    expect(attempts[1]).toContain('90%')
  })

  it('puts a run to go back to before a completed one, and shows each of them', async () => {
    getMySessionsMock.mockResolvedValue([
      done('r3', 100),
      { ...BASE_RUN, id: 'r2', resumable: true, resume_mode: 'paused' },
      { ...BASE_RUN, id: 'r1', resumable: true, resume_mode: 'live' }
    ])
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.findAll('[data-testid="lab-run-state"]').map(n => n.text())).toEqual(['Paused', 'In progress'])
    expect(wrapper.findAll('[data-testid="show-attempts"]')).toHaveLength(1)
  })

  it('finds a lab by name, and says when none matches', async () => {
    getMySessionsMock.mockResolvedValue([done('r1', 80), { ...done('r2', 80), scenario_id: 'sc2', scenario_title: 'Docker' }])
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.get('input[type="search"]').setValue('dock')
    expect(titles(wrapper)).toEqual(['Docker'])
    await wrapper.get('input[type="search"]').setValue('nothing')
    expect(wrapper.text()).toContain('No lab matches')
  })
})

describe('MyScenarios — run start time', () => {
  it('shows it in the app language and the saved time zone', async () => {
    // The saved zone, set as the settings store's state (importing the store
    // pulls in the router, which this file mocks).
    const pinia = createPinia()
    pinia.state.value.UserSettings = { settings: { timezone: 'Pacific/Auckland' } }
    setActivePinia(pinia)
    // 11:30 UTC is 00:30 the next day in Auckland (UTC+13).
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, started_at: '2026-03-15T11:30:00Z' }])

    i18n.global.locale.value = 'fr'
    const wrapper = mountPage('fr')
    await flushPromises()

    const started = wrapper.get('[data-testid="lab-history-row"] small').text()
    expect(started).toContain('16 mars 2026')
    expect(started).toContain('00:30')
  })
})
