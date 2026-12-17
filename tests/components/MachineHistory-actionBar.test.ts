/**
 * Tests for the actions of each machine (resume, pause, delete, and the menu
 * of the less common ones) on the MachineHistory page. Focuses on user-visible behavior:
 *   - Which buttons appear for each session state
 *   - Trash confirmation actually triggers terminalService.deleteSession
 *   - Cancelling the trash confirmation does NOT call deleteSession
 *   - Backward compatibility with sessions that lack the new `state` field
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
  runtime?: 'local'
}

function mountPage(sessions: SessionFixture[]) {
  setActivePinia(createPinia())
  ;(axios.get as any).mockResolvedValue({ data: sessions })
  ;(axios.post as any).mockResolvedValue({ data: {} })
  ;(axios.delete as any).mockResolvedValue({ data: {} })
  return mount(MachineHistory, {
    global: {
      plugins: [createTestI18n()],
      stubs: { ...openMenus,
        // Avoid pulling vue-router into the test setup
        'router-link': {
          props: ['to'],
          template: '<a class="router-link-stub"><slot /></a>'
        },
        ErrorAlert: true
      }
    }
  })
}

describe('MachineHistory — actions of a machine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('button visibility per state', () => {
    it('running → pause and delete, no resume', async () => {
      const wrapper = mountPage([
        { id: 'a', session_id: 'sess-running', state: 'running', persistence_mode: 'persistent' }
      ])
      await flushPromises()

      expect(wrapper.find('[data-testid="resume-sess-running"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="pause-sess-running"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="delete-sess-running"]').exists()).toBe(true)
    })

    it('paused → resume and delete, no pause', async () => {
      const wrapper = mountPage([
        { id: 'b', session_id: 'sess-stopped', state: 'stopped' }
      ])
      await flushPromises()

      expect(wrapper.find('[data-testid="resume-sess-stopped"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="pause-sess-stopped"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="delete-sess-stopped"]').exists()).toBe(true)
    })

    it('deleted → its commands only', async () => {
      const wrapper = mountPage([
        { id: 'c', session_id: 'sess-deleted', state: 'deleted' }
      ])
      await flushPromises()

      expect(wrapper.find('[data-testid="resume-sess-deleted"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="pause-sess-deleted"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="delete-sess-deleted"]').exists()).toBe(false)
    })
  })

  // A machine in the learner's browser lives in its run page: no standalone
  // terminal tab to open, no link or embed code to share, nothing to sync.
  const menuOf = async (wrapper: ReturnType<typeof mountPage>, id: string) => {
    const menu = wrapper.get(`[data-testid="more-${id}"]`)
    return menu.findAll('.ocf-dropdown-item').map(item => item.attributes('data-testid'))
  }
  const FUTURE = new Date(Date.now() + 3_600_000).toISOString()

  it('local machine → opens in its run page only, with no window, link, embed or sync', async () => {
    const wrapper = mountPage([
      { id: 'l', session_id: 'local-abc', state: 'running', expires_at: FUTURE },
      { id: 'i', session_id: 'sess-incus', state: 'running', expires_at: FUTURE }
    ])
    await flushPromises()

    expect(wrapper.find('[data-testid="open-local-abc"]').exists()).toBe(true)
    expect(await menuOf(wrapper, 'local-abc')).toEqual(['rename', 'delete-local-abc'])
    expect(await menuOf(wrapper, 'sess-incus')).toEqual(['rename', 'new-window', 'copy-link', 'copy-iframe', 'sync', 'delete-sess-incus'])
  })

  it('reads where the machine runs from ocf-core, not from the session id', async () => {
    const wrapper = mountPage([{ id: 'b', session_id: 'sess-browser', runtime: 'local', state: 'running', expires_at: FUTURE }])
    await flushPromises()

    expect(await menuOf(wrapper, 'sess-browser')).toEqual(['rename', 'delete-sess-browser'])
  })

  it('renames a machine from its menu', async () => {
    const wrapper = mountPage([{ id: 'a', session_id: 's-1', name: 'Old', state: 'running', expires_at: FUTURE }])
    await flushPromises()
    await menuOf(wrapper, 's-1')
    await wrapper.get('[data-testid="rename"]').trigger('click')
    await wrapper.get('.labinux-history-rename input').setValue(' New ')
    await wrapper.get('.labinux-history-rename').trigger('submit')
    await flushPromises()

    expect(axios.patch).toHaveBeenCalledWith('/terminals/a', { name: 'New' })
    expect(wrapper.find('.labinux-history-rename').exists()).toBe(false)
  })

  it('finds a machine by name and by state, each state with how many it holds', async () => {
    const wrapper = mountPage([
      { id: 'a', session_id: 's-1', name: 'Web one', state: 'running', expires_at: FUTURE },
      { id: 'b', session_id: 's-2', name: 'Web two', state: 'stopped' },
      { id: 'c', session_id: 's-3', name: 'Router', state: 'deleted' }
    ])
    await flushPromises()
    const names = () => wrapper.findAll('[data-testid^="machine-s-"] strong').map(n => n.text())
    const counts = () => wrapper.findAll('[data-testid^="filter-"] small').map(n => n.text())

    expect(counts()).toEqual(['3', '1', '1', '1'])
    await wrapper.get('input[type="search"]').setValue('web')
    expect(names()).toEqual(['Web one', 'Web two'])
    expect(counts()).toEqual(['2', '1', '1', '0'])
    await wrapper.get('[data-testid="filter-stopped"]').trigger('click')
    expect(names()).toEqual(['Web two'])
    await wrapper.get('[data-testid="filter-ended"]').trigger('click')
    expect(wrapper.text()).toContain('No machine matches')
  })

  it('shows twenty machines, and the next ones on demand', async () => {
    const wrapper = mountPage(Array.from({ length: 25 }, (_, n) => ({ id: `i${n}`, session_id: `s-${n}`, state: 'deleted' as const })))
    await flushPromises()
    const rows = () => wrapper.findAll('[data-testid^="machine-s-"]').length

    expect(rows()).toBe(20)
    await wrapper.get('.labinux-row-list-more').trigger('click')
    expect(rows()).toBe(25)
  })

  it('hides the ended machines, and those alone', async () => {
    const wrapper = mountPage([
      { id: 'a', session_id: 's-1', state: 'running', expires_at: FUTURE },
      { id: 'b', session_id: 's-2', state: 'deleted' }
    ])
    await flushPromises()
    await wrapper.get('[data-testid="hide-ended"]').trigger('click')
    await flushPromises()

    expect((axios.post as any).mock.calls.map((c: any[]) => c[0])).toEqual(['/terminals/b/hide'])
  })

  describe('missing state field (post MR !239: legacy `status` parallel field was removed)', () => {
    it('row with no `state` defaults to deleted — no action buttons rendered', async () => {
      const wrapper = mountPage([
        { id: 'd', session_id: 'sess-no-state' }
      ])
      await flushPromises()

      // Without a `state` value, getEffectiveSessionState falls through to
      // 'deleted'. The legacy `status` fallback was removed in MR !239, so
      // there is nothing left to rescue the row.
      expect(wrapper.find('[data-testid="pause-sess-no-state"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="resume-sess-no-state"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="delete-sess-no-state"]').exists()).toBe(false)
    })
  })

  describe('expires_at invariant (defensive)', () => {
    it('state="running" but expires_at in the past → treated as deleted (no primary actions)', async () => {
      const pastDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
      const wrapper = mountPage([
        { id: 'k', session_id: 'sess-stale-running', state: 'running', expires_at: pastDate }
      ])
      await flushPromises()

      expect(wrapper.find('[data-testid="pause-sess-stale-running"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="resume-sess-stale-running"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="delete-sess-stale-running"]').exists()).toBe(false)
    })
  })

  describe('trash confirmation', () => {
    it('clicking trash opens a confirmation modal but does not call deleteSession yet', async () => {
      const wrapper = mountPage([
        { id: 'f', session_id: 'sess-running', state: 'running' }
      ])
      await flushPromises()

      await wrapper.find('[data-testid="delete-sess-running"]').trigger('click')

      // Modal opens
      expect(wrapper.find('[data-testid="confirm-delete-cta"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="cancel-delete-cta"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="delete-warning"]').exists()).toBe(true)

      // No delete fired yet
      expect(mockDeleteSession).not.toHaveBeenCalled()
    })

    it('cancelling the modal does NOT call deleteSession', async () => {
      const wrapper = mountPage([
        { id: 'g', session_id: 'sess-running', state: 'running' }
      ])
      await flushPromises()

      await wrapper.find('[data-testid="delete-sess-running"]').trigger('click')
      await wrapper.find('[data-testid="cancel-delete-cta"]').trigger('click')
      await flushPromises()

      expect(mockDeleteSession).not.toHaveBeenCalled()
      // Modal should be closed
      expect(wrapper.find('[data-testid="confirm-delete-cta"]').exists()).toBe(false)
    })

    it('confirming the modal calls terminalService.deleteSession with the session id', async () => {
      mockDeleteSession.mockResolvedValueOnce({})
      const wrapper = mountPage([
        { id: 'h', session_id: 'sess-running', state: 'running' }
      ])
      await flushPromises()

      await wrapper.find('[data-testid="delete-sess-running"]').trigger('click')
      await wrapper.find('[data-testid="confirm-delete-cta"]').trigger('click')
      await flushPromises()

      expect(mockDeleteSession).toHaveBeenCalledTimes(1)
      expect(mockDeleteSession).toHaveBeenCalledWith('sess-running')
    })
  })

  describe('start / stop wiring', () => {
    it('clicking Stop on a running persistent session calls terminalService.stopSession', async () => {
      mockStopSession.mockResolvedValueOnce({})
      // Stop only makes sense for persistent sessions (Stop preserves the disk);
      // ephemeral sessions render the button as disabled — see ephemeral test below.
      const wrapper = mountPage([
        { id: 'i', session_id: 'sess-running', state: 'running', persistence_mode: 'persistent' }
      ])
      await flushPromises()

      await wrapper.find('[data-testid="pause-sess-running"]').trigger('click')
      await flushPromises()

      expect(mockStopSession).toHaveBeenCalledWith('sess-running')
      expect(mockStartSession).not.toHaveBeenCalled()
      expect(mockDeleteSession).not.toHaveBeenCalled()
    })

    it('clicking Play on a stopped session calls terminalService.startSession', async () => {
      mockStartSession.mockResolvedValueOnce({})
      const wrapper = mountPage([
        { id: 'j', session_id: 'sess-stopped', state: 'stopped' }
      ])
      await flushPromises()

      await wrapper.find('[data-testid="resume-sess-stopped"]').trigger('click')
      await flushPromises()

      expect(mockStartSession).toHaveBeenCalledWith('sess-stopped')
      expect(mockStopSession).not.toHaveBeenCalled()
      expect(mockDeleteSession).not.toHaveBeenCalled()
    })
  })

  it('offers no pause to a machine whose disk is not kept', async () => {
    const wrapper = mountPage([{ id: 'e', session_id: 'sess-eph', state: 'running', persistence_mode: 'ephemeral' }])
    await flushPromises()

    expect(wrapper.find('[data-testid="pause-sess-eph"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="delete-sess-eph"]').exists()).toBe(true)
  })

  // The handlers must NOT optimistically flip the visible state when the
  // backend rejects the action. Failures must surface via showError, the row
  // must stay as it was, and the per-session transitioning flag must clear.
  describe('failure paths (no optimistic state flip)', () => {
    function rejectWith(status: number, errorMessage = 'session is busy') {
      return Object.assign(new Error('Request failed'), {
        response: { status, data: { error_message: errorMessage } }
      })
    }

    it('Stop returning 409 → row stays "running", showError fired, transitioning cleared', async () => {
      mockStopSession.mockRejectedValueOnce(rejectWith(409, 'session is provisioning'))
      const wrapper = mountPage([
        { id: 'i', session_id: 'sess-running', state: 'running', persistence_mode: 'persistent' }
      ])
      await flushPromises()

      await wrapper.find('[data-testid="pause-sess-running"]').trigger('click')
      await flushPromises()

      // No optimistic flip: Stop button is still there, Play is not.
      expect(wrapper.find('[data-testid="pause-sess-running"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="resume-sess-running"]').exists()).toBe(false)

      // User-visible error notification fired with backend message.
      expect(mockShowError).toHaveBeenCalledTimes(1)
      expect(mockShowError.mock.calls[0][0]).toBe('session is provisioning')

      // Stop button is enabled again (transitioning cleared).
      const stopBtn = wrapper.find('[data-testid="pause-sess-running"]').element as HTMLButtonElement
      expect(stopBtn.disabled).toBe(false)
    })

    it('Start returning 409 → row stays "stopped", showError fired, transitioning cleared', async () => {
      mockStartSession.mockRejectedValueOnce(rejectWith(409, 'capacity exhausted'))
      const wrapper = mountPage([
        { id: 'j', session_id: 'sess-stopped', state: 'stopped' }
      ])
      await flushPromises()

      await wrapper.find('[data-testid="resume-sess-stopped"]').trigger('click')
      await flushPromises()

      // No optimistic flip: Play button still there, Stop not.
      expect(wrapper.find('[data-testid="resume-sess-stopped"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="pause-sess-stopped"]').exists()).toBe(false)

      expect(mockShowError).toHaveBeenCalledTimes(1)
      expect(mockShowError.mock.calls[0][0]).toBe('capacity exhausted')

      const playBtn = wrapper.find('[data-testid="resume-sess-stopped"]').element as HTMLButtonElement
      expect(playBtn.disabled).toBe(false)
    })

    it('Delete returning 409 → modal stays open, row preserved, showError fired', async () => {
      mockDeleteSession.mockRejectedValueOnce(rejectWith(409, 'session is locked by another action'))
      const wrapper = mountPage([
        { id: 'h', session_id: 'sess-running', state: 'running' }
      ])
      await flushPromises()

      await wrapper.find('[data-testid="delete-sess-running"]').trigger('click')
      await wrapper.find('[data-testid="confirm-delete-cta"]').trigger('click')
      await flushPromises()

      // Row is still here in its previous state (modal stays open so the user
      // can either retry or cancel; the action was NOT optimistically applied).
      expect(wrapper.find('[data-testid="delete-sess-running"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="confirm-delete-cta"]').exists()).toBe(true)

      expect(mockShowError).toHaveBeenCalledTimes(1)
      expect(mockShowError.mock.calls[0][0]).toBe('session is locked by another action')
    })
  })
})

// The date of a running machine means two things: an ephemeral one is erased
// then, a persistent one only goes to sleep. A paused one shows no date: the
// moment has passed.
describe('MachineHistory — what the end date says', () => {
  const FUTURE = new Date(Date.now() + 3_600_000).toISOString()
  const PAST = new Date(Date.now() - 3_600_000).toISOString()

  it.each([
    ['ephemeral', 'erased on'],
    ['persistent', 'paused on'],
  ] as const)('%s running machine', async (persistence_mode, wording) => {
    const wrapper = mountPage([{ id: 'a', session_id: 's-1', state: 'running', persistence_mode, expires_at: FUTURE }])
    await flushPromises()
    expect(wrapper.get('[data-testid="machine-s-1"]').text()).toContain(`${wording} ${FUTURE}`)
  })

  it('paused machine: how long its work is kept, no stale date', async () => {
    const wrapper = mountPage([{ id: 'c', session_id: 's-stop', state: 'stopped', persistence_mode: 'persistent', expires_at: PAST,
      idle_until: new Date(Date.now() + 50.5 * 3_600_000).toISOString() }])
    await flushPromises()
    const row = wrapper.get('[data-testid="machine-s-stop"]').text()
    expect(row).toContain('deleted in 2 d 2 h')
    expect(row).not.toContain(PAST)
  })
})
