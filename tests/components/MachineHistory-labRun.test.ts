/**
 * A lab run of several machines is one entry on the learner's terminal list:
 * stopping or deleting any of its machines ends the whole lab, so it gets one
 * set of actions, named by the lab and its machines.
 */
import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

// ---- Mocks (must be before component imports) ----

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() }
    }
  }
}))

// terminalService is the source of truth for action calls
const mockStopSession = vi.fn()
const mockStartSession = vi.fn()
const mockDeleteSession = vi.fn()
vi.mock('../../src/services/domain/terminal', () => ({
  terminalService: {
    stopSession: (...args: any[]) => mockStopSession(...args),
    startSession: (...args: any[]) => mockStartSession(...args),
    deleteSession: (...args: any[]) => mockDeleteSession(...args),
    getDistributions: vi.fn().mockResolvedValue([])
  }
}))

// Notification confirms are not used by the trash flow, but the page imports
// useNotification for legacy paths (discardTerminal, hideAllInactiveSessions)
// `showError` is spied so failure-path tests can assert a notification fired.
const mockShowError = vi.fn()
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showConfirm: vi.fn().mockResolvedValue(true),
    showError: (...args: any[]) => mockShowError(...args),
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn(),
    showMessage: vi.fn(),
    showAlert: vi.fn(),
    showPrompt: vi.fn()
  })
}))

vi.mock('../../src/composables/useFormatters', () => ({
  useFormatters: () => ({
    formatDateTime: (s: string) => s
  })
}))

vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({
    isEnabled: () => false
  })
}))

vi.mock('../../src/stores/classGroups', () => ({
  useClassGroupsStore: () => ({
    entities: [],
    loadEntities: vi.fn()
  })
}))

import axios from 'axios'
import MachineHistory from '../../src/components/Pages/MachineHistory.vue'

function createTestI18n() {
  return createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false
  })
}

type SessionFixture = {
  id: string
  session_id: string
  status?: string
  state?: 'running' | 'stopped' | 'deleted'
  idle_until?: string
  expires_at?: string
  name?: string
  // persistence_mode='persistent' enables the Stop button; default
  // (undefined) treats the session as ephemeral and disables Stop.
  persistence_mode?: 'ephemeral' | 'persistent'
  lab_run_id?: string
  lab_machine?: string
  instance_type?: string
  machine_size?: string
}

// A row of GET /scenario-sessions/my: the run whose main terminal it names.
type RunFixture = { id: string, status: string, terminal_session_id: string, is_preview?: boolean, ends_on_stop?: boolean }

function mountPage(sessions: SessionFixture[], runs: RunFixture[] = []) {
  setActivePinia(createPinia())
  ;(axios.get as any).mockImplementation((url: string) =>
    Promise.resolve({ data: url === '/scenario-sessions/my' ? runs : sessions }))
  ;(axios.post as any).mockResolvedValue({ data: {} })
  ;(axios.delete as any).mockResolvedValue({ data: {} })
  return mount(MachineHistory, {
    global: {
      plugins: [createTestI18n()],
      stubs: { ...openMenus,
        // Avoid pulling vue-router into the test setup
        'router-link': {
          props: ['to'],
          template: '<a class="router-link-stub" :data-to="to"><slot /></a>'
        },
        ErrorAlert: true
      }
    }
  })
}

describe('MachineHistory — a lab run of several machines', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows one entry, with its machines and one Stop, for a lab run\'s terminals', async () => {
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'running', name: 'Routing lab', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'running', name: 'Routing lab', lab_run_id: 'lr-1', lab_machine: 'web' },
      { id: 'o', session_id: 'term-other', state: 'running', name: 'Other' }
    ])
    await flushPromises()

    expect(wrapper.findAll('[data-testid^="machine-term-"] strong').map(n => n.text())).toEqual(['Routing lab', 'Other'])
    expect(wrapper.findAll('[data-testid^="delete-term-"]').map(b => b.attributes('data-testid')))
      .toEqual(['delete-term-other'])
  })
  it('shows no internal prefix, and names a lab run after its lab', async () => {
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'running', name: 'scenario-Routing lab · router', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'running', name: 'scenario-Routing lab · web', lab_run_id: 'lr-1', lab_machine: 'web' },
      { id: 'p', session_id: 'term-p', state: 'running', name: 'preview-Firewall basics' },
      { id: 't', session_id: 'term-t', state: 'stopped', name: 'template-test-FRR router' }
    ])
    await flushPromises()
    expect(wrapper.findAll('[data-testid^="machine-term-"] strong').map(n => n.text())).toEqual(['Routing lab', 'Firewall basics', 'FRR router'])
  })
  it('stops the whole lab from its entry, naming its machines, main one first', async () => {
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'running', persistence_mode: 'persistent', name: 'Routing lab · router', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'running', persistence_mode: 'persistent', name: 'Routing lab · web', lab_run_id: 'lr-1', lab_machine: 'web' }
    ], [{ id: 'run-1', status: 'active', terminal_session_id: 'term-web' }])
    await flushPromises()
    expect(wrapper.find('[data-testid="pause-term-router"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid^="delete-term-"]').exists()).toBe(false)

    await wrapper.get('[data-testid="lab-run-stop"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Stop the lab?')
    expect(wrapper.text()).toContain('The 2 machines of the lab (web, router)')

    await wrapper.get('[data-testid="lab-run-stop-confirm"]').trigger('click')
    await flushPromises()
    expect(axios.delete).toHaveBeenCalledWith('/terminals/term-web')
    expect(axios.post).not.toHaveBeenCalled()
  })
  it('opens the lab run on its main machine, whatever machine the list shows first', async () => {
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'running', name: 'Routing lab · router', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'running', name: 'Routing lab · web', lab_run_id: 'lr-1', lab_machine: 'web' }
    ], [{ id: 'run-1', status: 'active', terminal_session_id: 'term-web' }])
    await flushPromises()

    const pageLinks = wrapper.findAll('[data-testid^="machine-"] .router-link-stub')
    expect(pageLinks.map(link => link.attributes('data-to'))).toEqual(['/terminal-session/term-web'])
    expect(pageLinks[0].attributes('data-testid')).toBe('open-term-router')
  })
  it('ends a finished lab through its run, keeping the result', async () => {
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'running', name: 'Routing lab · router', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'running', name: 'Routing lab · web', lab_run_id: 'lr-1', lab_machine: 'web' }
    ], [{ id: 'run-1', status: 'completed', terminal_session_id: 'term-router' }])
    await flushPromises()

    const end = wrapper.get('[data-testid="lab-run-stop"]')
    expect(end.text()).toBe('End the lab')
    await end.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('The 2 machines of the lab (router, web) will be deleted. Your result is kept.')

    await wrapper.get('[data-testid="lab-run-stop-confirm"]').trigger('click')
    await flushPromises()
    expect(axios.post).toHaveBeenCalledWith('/scenario-sessions/run-1/abandon')
    expect(axios.delete).not.toHaveBeenCalled()
  })
  it('opens each machine\'s console from the lab\'s entry, which keeps no single-terminal action', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'running', name: 'Routing lab · router', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'running', name: 'Routing lab · web', lab_run_id: 'lr-1', lab_machine: 'web' }
    ])
    await flushPromises()

    const consoles = wrapper.findAll('[data-testid^="lab-machine-console-"]')
    expect(consoles.map(button => button.text())).toEqual(['router', 'web'])
    await consoles[1].trigger('click')
    expect(open.mock.calls[0][0]).toContain('term-web')

    const card = wrapper.get('[data-testid^="machine-"]')
    expect(card.findAll('.ocf-dropdown-item').map(b => b.attributes('data-testid'))).toEqual(['lab-run-stop'])
    open.mockRestore()
  })
  it('names a machine\'s console window after the machine and its lab', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'running', name: 'scenario-Routing lab · router', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'running', name: 'scenario-Routing lab · web', lab_run_id: 'lr-1', lab_machine: 'web' }
    ])
    await flushPromises()

    await wrapper.get('[data-testid="lab-machine-console-term-web"]').trigger('click')
    expect(new URL(open.mock.calls[0][0] as string).searchParams.get('label')).toBe('web · Routing lab')
    open.mockRestore()
  })

  it('opens a paused lab from its page, where it resumes', async () => {
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'stopped', persistence_mode: 'persistent', name: 'Routing lab · router', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'stopped', persistence_mode: 'persistent', name: 'Routing lab · web', lab_run_id: 'lr-1', lab_machine: 'web' }
    ])
    await flushPromises()

    expect(wrapper.find('[data-testid^="resume-"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="open-term-router"]').attributes('data-to')).toBe('/terminal-session/term-router')
  })

  it('ends the run through abandon when ocf-core says stopping it ends it', async () => {
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'running', name: 'Routing lab · router', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'running', name: 'Routing lab · web', lab_run_id: 'lr-1', lab_machine: 'web' }
    ], [{ id: 'run-1', status: 'active', terminal_session_id: 'term-router', ends_on_stop: true }])
    await flushPromises()

    await wrapper.get('[data-testid="lab-run-stop"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('This run ends: it cannot be resumed.')

    await wrapper.get('[data-testid="lab-run-stop-confirm"]').trigger('click')
    await flushPromises()
    expect(axios.post).toHaveBeenCalledWith('/scenario-sessions/run-1/abandon')
    expect(axios.delete).not.toHaveBeenCalled()
  })

  it('sums the lab\'s machines and their sizes, instead of the main machine\'s alone', async () => {
    const wrapper = mountPage([
      { id: 'r', session_id: 'term-router', state: 'running', instance_type: 'alpine', machine_size: 'xs', name: 'Routing lab · router', lab_run_id: 'lr-1', lab_machine: 'router' },
      { id: 'w', session_id: 'term-web', state: 'running', instance_type: 'debian', machine_size: 's', name: 'Routing lab · web', lab_run_id: 'lr-1', lab_machine: 'web' },
      { id: 'f', session_id: 'term-files', state: 'running', instance_type: 'debian', machine_size: 's', name: 'Routing lab · files', lab_run_id: 'lr-1', lab_machine: 'files' }
    ])
    await flushPromises()

    const card = wrapper.get('[data-testid^="machine-"]')
    expect(card.get('small').text()).toBe('3 machines · 1 XS + 2 S')
    expect(card.text()).not.toContain('alpine')
  })
})
