/**
 * A run being built shows a status in the learner's language, never the raw
 * API word.
 */

import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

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

describe('MyScenarios — a run being built', () => {
  beforeEach(() => vi.clearAllMocks())

  it('says the run is being prepared, in French and in English', async () => {
    getMySessionsMock.mockResolvedValue([{ ...BASE_RUN, status: 'provisioning', resumable: true }])
    const fr = mountPage('fr')
    await flushPromises()
    expect(fr.find('[data-testid="lab-run-state"]').text()).toContain('En préparation')
    expect(fr.find('[data-testid="lab-run-state"]').text()).not.toContain('provisioning')

    const en = mountPage('en')
    await flushPromises()
    expect(en.find('[data-testid="lab-run-state"]').text()).toContain('Being prepared')
  })
})
