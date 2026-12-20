/**
 * "My machines": what the member has running or paused, and one place to start
 * any machine, a blank system or a ready-made template.
 */
import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed, defineComponent, ref } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const templates: Record<string, any>[] = [
  { id: 't1', name: 'debian-web', title: 'Web server', description: 'nginx ready', category: { id: 'c-web', name: 'Web' }, kind: 'server', instance_kind: 'container', browser_ready: false,
    organization_id: 'org-1', instance_type: 'M', required_features: '["docker"]', compatible_instance_types: [{ instance_type: 'debian-12' }] },
  { id: 't2', name: 'pg', title: 'PostgreSQL', category: { id: 'c-db', name: 'Database' }, kind: 'server', instance_kind: 'container', browser_ready: false,
    is_public: true, instance_type: 'S', compatible_instance_types: [{ instance_type: 'ubuntu-24.04' }] },
  { id: 't3', name: 'scratch', title: 'Scratch box', kind: 'server', instance_kind: 'container', browser_ready: false,
    organization_id: 'org-1', instance_type: 'S', compatible_instance_types: [{ instance_type: 'alpine-3' }] },
  { id: 't4', name: 'elsewhere', title: 'Other org', category: { id: 'c-web', name: 'Web' }, kind: 'server', instance_kind: 'container', browser_ready: false,
    organization_id: 'org-2', instance_type: 'S' },
  { id: 't6', name: 'legacy', title: 'Legacy box', kind: 'server', instance_kind: 'container', browser_ready: false,
    is_public: true, instance_type: 'S', compatible_instance_types: [{ instance_type: 'gone-image' }] }
]

// ocf-core's verdict for each template a start would give: its size and whether it is allowed.
const startOptions = [
  { template_id: 't1', size_key: 'm', size: { name: 'M', cpu_mcpu: 2000, memory: '4GB' }, allowed: true, features: [{ key: 'docker', allowed: true }] },
  { template_id: 't6', size_key: '', size: { name: '', cpu_mcpu: 0, memory: '' }, allowed: false, reason: 'declared_image_unavailable', features: [] },
  { template_id: 't2', size_key: 'l', size: { name: 'L', cpu_mcpu: 4000, memory: '8GB' }, allowed: false, reason: 'size_over_plan', features: [] }
]

const categories = [
  { id: 'c-db', name: 'Database', display_order: 2 },
  { id: 'c-web', name: 'Web', display_order: 1 }
]

// What GET /machine-templates/:id/boots/:bootId answers, poll after poll.
let boots: unknown[] = []
const readyBoot = { boot_id: 'b1', status: 'ready', elapsed_seconds: 3, terminal_session_id: 'sess-42', setup_output: '', setup_exit_code: null, setup_from_build: false }

// The platform switches that are off.
let flagsOff: string[] = []
// What GET /terminals/user-sessions answers.
let sessions: Record<string, unknown>[] = []
const { mockSelect, mockRefreshBudget } = vi.hoisted(() => ({ mockSelect: vi.fn(), mockRefreshBudget: vi.fn() }))
const { mockGet, mockPost, mockPush } = vi.hoisted(() => ({ mockGet: vi.fn(), mockPost: vi.fn(), mockPush: vi.fn() }))
vi.mock('axios', () => ({
  default: {
    get: mockGet,
    post: mockPost,
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('vue-router', async (importOriginal) => ({ ...(await importOriginal<object>()), useRouter: () => ({ push: mockPush }) }))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
const { mockShowError } = vi.hoisted(() => ({ mockShowError: vi.fn() }))
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError: mockShowError, showConfirm: vi.fn(() => Promise.resolve(false)) })
}))
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ isEnabled: (key: string) => !flagsOff.includes(key), createReactiveFlag: (key: string) => computed(() => !flagsOff.includes(key)) })
}))
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ currentOrganization: { id: 'org-1' }, userOrganizations: [{ id: 'org-1', name: 'Shared org' }] })
}))
vi.mock('../../src/stores/userSettings', () => ({
  useUserSettingsStore: () => ({ settings: { recording_acknowledged_at: '2026-01-01T00:00:00Z' }, updateSettings: vi.fn() })
}))

import MyMachines from '../../src/components/Pages/MyMachines.vue'
import { useSubscriptionsStore } from '../../src/stores/subscriptions'
import { useTerminalBackendsStore } from '../../src/stores/terminalBackends'

const debian = { name: 'debian-12', prefix: 'deb', description: 'Debian Bookworm', is_global: true }
const ubuntu = { name: 'ubuntu-24.04', prefix: 'ubu', description: 'Ubuntu Noble', is_global: true }

// The settings of a blank system are TerminalStarter's, tested on their own.
const TerminalStarterStub = defineComponent({
  name: 'TerminalStarter',
  props: ['busy'],
  emits: ['starting', 'session-started', 'start-failed', 'back'],
  setup(_props, { expose }) {
    const selected = ref(debian)
    expose({
      distributions: [debian, ubuntu],
      loadingDistributions: false,
      selectedDistribution: selected,
      selectDistribution: (d: typeof debian) => { selected.value = d; mockSelect(d.name) },
      reloadDistributions: vi.fn(),
      remainingResourcesLabel: 'You have 4 vCPU and 8 GiB of RAM remaining',
      remainingOf: (key: string) => (key === 'm' ? 2 : undefined),
      refreshBudget: mockRefreshBudget
    })
    return {}
  },
  template: '<div data-testid="system-settings" />'
})

async function mountPage() {
  const wrapper = mount(MyMachines, {
    global: { plugins: [createTestI18n()], stubs: { ...openMenus,
      RouterLink: { name: 'RouterLink', props: ['to'], template: '<a><slot /></a>' },
      TerminalStarter: TerminalStarterStub,
      BaseModal: {
        props: ['visible', 'confirmText'],
        emits: ['confirm', 'close'],
        template: '<div v-if="visible"><slot /><slot name="footer"><button data-test="confirm" @click="$emit(\'confirm\')">{{ confirmText }}</button></slot></div>'
      }
    } }
  })
  await flushPromises()
  return wrapper
}
type Page = Awaited<ReturnType<typeof mountPage>>

const tile = (page: Page, name: string) => page.get(`[data-testid="machine-tile-${name}"]`)
const offered = (page: Page) => page.findAll('[data-testid^="machine-tile-"]').map(t => t.get('strong').text())
const panel = (page: Page) => page.get('[data-testid="template-settings"]')
const startButton = (page: Page) => panel(page).get('.launch-button')
async function startMachine(page: Page, name: string) {
  await tile(page, name).trigger('click')
  await startButton(page).trigger('click')
  await flushPromises()
}

describe('My machines', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
    setActivePinia(createPinia())
    boots = [readyBoot]
    flagsOff = []
    sessions = []
    mockGet.mockImplementation((url: string) => Promise.resolve({ data:
      url.startsWith('/machine-template-categories') ? { data: categories, totalPages: 1 }
        : url.startsWith('/terminals/user-sessions') ? sessions
        : url.startsWith('/terminals/distributions') ? [debian, ubuntu]
          : url.startsWith('/machine-templates/start-options') ? startOptions
            : url.includes('/boots/') ? boots.shift()
              : url.startsWith('/terminals/catalog-features') ? [{ key: 'docker', name: 'Docker engine' }]
                : { data: templates, totalPages: 1 } }))
  })

  describe('what can be started', () => {
    it('offers the blank systems first, then the templates the member can start, then those they cannot', async () => {
      const page = await mountPage()

      expect(offered(page)).toEqual(['debian-12', 'ubuntu-24.04', 'Web server', 'Scratch box', 'PostgreSQL', 'Legacy box'])
      expect(page.get('[data-testid="locked-machines"]').text()).toContain('Not available to you')
      expect(page.text()).not.toContain('Other org')
      expect(tile(page, 'debian-web').text()).toContain('M · Debian Bookworm · Web')
    })

    it('does not offer a desktop machine while the platform shows no desktop', async () => {
      flagsOff = ['local_machine_desktop']
      templates[1].machine_display = 'desktop'
      const page = await mountPage()
      delete templates[1].machine_display

      expect(offered(page)).toContain('Web server')
      expect(offered(page)).not.toContain('PostgreSQL')
    })

    it('says on its one line that a system is dedicated to the chosen server', async () => {
      useTerminalBackendsStore().backends = [{ id: 'a' }, { id: 'b' }] as never
      ubuntu.is_global = false
      const page = await mountPage()
      ubuntu.is_global = true

      expect(tile(page, 'ubuntu-24.04').get('.labinux-machine-tile-desc').text()).toBe('Dedicated to this server · Ubuntu Noble')
      expect(tile(page, 'debian-12').get('.labinux-machine-tile-desc').text()).toBe('Debian Bookworm')
    })

    it('filters by type of machine, each with how many it holds', async () => {
      const page = await mountPage()
      const types = () => page.findAll('.labinux-filter-chips button')

      expect(types().map(b => b.text().replace(/\s+/g, ' '))).toEqual(['All 6', 'Blank systems 2', 'Web 1', 'Database 1', 'Uncategorised 2'])
      await types()[2].trigger('click')
      expect(offered(page)).toEqual(['Web server'])
      await types()[1].trigger('click')
      expect(offered(page)).toEqual(['debian-12', 'ubuntu-24.04'])
    })

    it('searches systems and templates alike, and says when nothing matches', async () => {
      const page = await mountPage()
      const search = page.get('input[type="search"]')

      await search.setValue('noble')
      expect(offered(page)).toEqual(['ubuntu-24.04'])
      await search.setValue('nginx')
      expect(offered(page)).toEqual(['Web server'])
      await search.setValue('nothing like it')
      expect(page.text()).toContain('No machine matches')
    })

    it('offers the blank systems alone, without a filter, while templates are off', async () => {
      flagsOff = ['machine_templates']
      const page = await mountPage()

      expect(offered(page)).toEqual(['debian-12', 'ubuntu-24.04'])
      expect(page.find('input[type="search"]').exists()).toBe(false)
      expect(mockGet.mock.calls.some(([url]) => url.startsWith('/machine-templates'))).toBe(false)
    })
  })

  describe('the settings beside the list', () => {
    it('shows a system\'s settings first, then those of the machine picked', async () => {
      const page = await mountPage()
      expect(page.get('[data-testid="system-settings"]').isVisible()).toBe(true)
      expect(tile(page, 'debian-12').attributes('aria-pressed')).toBe('true')

      await tile(page, 'debian-web').trigger('click')
      expect(panel(page).text()).toContain('nginx ready')
      expect(panel(page).text()).toContain('M · 2 vCPU, 4GB')
      expect(panel(page).text()).toContain('Docker engine')
      expect(panel(page).text()).toContain('You can still start 2 of this size')
      expect(tile(page, 'debian-12').attributes('aria-pressed')).toBe('false')

      await tile(page, 'ubuntu-24.04').trigger('click')
      expect(page.find('[data-testid="template-settings"]').exists()).toBe(false)
      expect(mockSelect).toHaveBeenCalledWith('ubuntu-24.04')
    })

    it('says before any click on Start which machine the plan will not start, and why', async () => {
      const page = await mountPage()

      await tile(page, 'pg').trigger('click')
      expect(panel(page).text()).toContain('Your plan does not include this machine\'s size.')
      expect(startButton(page).attributes('disabled')).toBeDefined()
    })

    it('tags what ocf-core would start as available, and nothing it gave no verdict on', async () => {
      const page = await mountPage()

      expect(tile(page, 'debian-web').text()).toContain('Available')
      expect(tile(page, 'scratch').text()).not.toContain('Available')
      expect(tile(page, 'pg').text()).not.toContain('Available')
    })

    it('writes on the tile why a machine cannot start', async () => {
      const page = await mountPage()

      expect(tile(page, 'pg').text()).toContain('Your plan does not include this machine\'s size.')
      expect(tile(page, 'legacy').text()).toContain('None of your servers has this machine\'s image.')
    })

    it('links to the plans with servers when a plan of their own keeps a machine locked', async () => {
      const page = await mountPage()

      const link = page.get('[data-testid="locked-machines"]').findComponent({ name: 'RouterLink' })
      expect(link.text()).toBe('See the plans')
      expect(link.props('to')).toEqual({ name: 'AccountPlans', query: { highlight: 'servers' } })
    })

    it('offers no plans to a member whose plan an organization provides', async () => {
      useSubscriptionsStore().currentSubscription = { subscription_type: 'organization' }
      const page = await mountPage()

      expect(page.find('[data-testid="locked-machines"] a').exists()).toBe(false)
    })

    it('offers no plans when no plan would unlock the locked machines', async () => {
      const pg = startOptions[2]
      startOptions[2] = { ...pg, reason: 'offline' }
      const page = await mountPage()
      startOptions[2] = pg

      expect(page.find('[data-testid="locked-machines"] a').exists()).toBe(false)
    })

    it('locks a machine that needs our servers on a free plan, and says why in full beside the list', async () => {
      const web = startOptions[0]
      startOptions[0] = { ...web, allowed: false, reason: 'needs_paid_plan' }
      const page = await mountPage()
      startOptions[0] = web

      expect(page.get('[data-testid="locked-machines"]').text()).toContain('Web server')
      expect(tile(page, 'debian-web').text()).toContain('This machine needs our servers.')
      await tile(page, 'debian-web').trigger('click')
      expect(panel(page).text()).toContain('Your free plan runs labs in your browser. This machine needs our servers.')
      expect(startButton(page).attributes('disabled')).toBeDefined()
    })

    it('locks every blank system on a free plan without a trial, and says so once with a way to the labs and the plans', async () => {
      useSubscriptionsStore().currentSubscription = { subscription_type: 'personal', subscription_plan: { local_machines: 'browser_only' } }
      const page = await mountPage()

      expect(page.find('[data-testid="blank-systems"]').exists()).toBe(false)
      const systems = page.get('[data-testid="locked-systems"]')
      expect(systems.text()).toContain('Your free plan runs labs in your browser. This machine needs our servers.')
      expect(systems.findAll('.labinux-machine-tile-lock')).toHaveLength(2)
      expect(systems.findComponent({ name: 'RouterLink' }).props('to')).toEqual({ name: 'AccountPlans', query: { highlight: 'servers' } })
      const note = page.get('[data-testid="free-plan-note"]')
      expect(note.text()).toContain('With the free plan, your labs run in your browser, and you can start the machines marked Available. The others need a paid plan.')
      expect(note.findComponent({ name: 'RouterLink' }).props('to')).toEqual({ name: 'Welcome' })
    })

    it('leaves the budget line empty on a free plan when no machine can start, keeping its place', async () => {
      useSubscriptionsStore().currentSubscription = { subscription_type: 'personal', subscription_plan: { local_machines: 'browser_only' } }
      const web = startOptions[0]
      startOptions[0] = { ...web, allowed: false, reason: 'needs_paid_plan' }
      const page = await mountPage()
      startOptions[0] = web

      expect(page.get('.labinux-my-machines-left').text()).toBe('')
    })

    it('lets a free plan start the blank systems of its trial, first, and locks only the others', async () => {
      useSubscriptionsStore().currentSubscription = { subscription_type: 'personal', subscription_plan: { local_machines: 'browser_only', trial_distributions: ['debian-12'] } }
      const page = await mountPage()

      expect(offered(page)).toEqual(['debian-12', 'Web server', 'Scratch box', 'PostgreSQL', 'Legacy box', 'ubuntu-24.04'])
      expect(tile(page, 'debian-12').find('.labinux-machine-tile-lock').exists()).toBe(false)
      expect(tile(page, 'ubuntu-24.04').find('.labinux-machine-tile-lock').exists()).toBe(true)
      expect(page.get('[data-testid="locked-systems"]').text()).toContain('Your free plan runs labs in your browser. This machine needs our servers.')
    })

    it('puts the blank systems after the ready-made machines on a free plan, and opens on one it can start', async () => {
      useSubscriptionsStore().currentSubscription = { subscription_type: 'personal', subscription_plan: { local_machines: 'browser_only' } }
      const page = await mountPage()

      expect(offered(page)).toEqual(['Web server', 'Scratch box', 'PostgreSQL', 'Legacy box', 'debian-12', 'ubuntu-24.04'])
      expect(panel(page).text()).toContain('Web server')
      expect(tile(page, 'debian-web').attributes('aria-pressed')).toBe('true')
    })

    it('starts on a free plan the ready-made machine ocf-core allows, and then shows the budget', async () => {
      useSubscriptionsStore().currentSubscription = { subscription_type: 'personal', subscription_plan: { local_machines: 'browser_only' } }
      const page = await mountPage()

      expect(page.get('[data-testid="ready-machines"]').text()).toContain('Web server')
      expect(tile(page, 'debian-web').text()).toContain('Available')
      await tile(page, 'debian-web').trigger('click')
      expect(startButton(page).attributes('disabled')).toBeUndefined()
      expect(page.get('.labinux-my-machines-left').text()).toBe('You have 4 vCPU and 8 GiB of RAM remaining')
    })

    it('neither locks the blank systems nor shows the free plan note on a paid plan', async () => {
      useSubscriptionsStore().currentSubscription = { subscription_type: 'personal', subscription_plan: { local_machines: 'allowed' } }
      const page = await mountPage()

      expect(page.get('[data-testid="blank-systems"]').findAll('.labinux-machine-tile-lock')).toHaveLength(0)
      expect(page.find('[data-testid="free-plan-note"]').exists()).toBe(false)
      expect(page.get('.labinux-my-machines-left').text()).toBe('You have 4 vCPU and 8 GiB of RAM remaining')
    })

    it('keeps the size a template asks for when it resolves on no server', async () => {
      const page = await mountPage()

      await tile(page, 'legacy').trigger('click')
      expect(panel(page).findAll('dd').map(d => d.text())).toContain('S')
      expect(panel(page).text()).toContain('image')
    })
  })

  describe('starting a ready-made machine', () => {
    beforeEach(() => {
      mockPost.mockImplementation(() => {
        sessions = [{ session_id: 'sess-42', name: 'Web server', state: 'running', instance_type: 'deb', machine_size: 'm' }]
        return Promise.resolve({ data: { session_id: 'sess-42', boot_id: 'b1' } })
      })
    })

    it('adds it to the running machines, organization and name included, then opens it', async () => {
      const page = await mountPage()
      await tile(page, 'debian-web').trigger('click')
      await panel(page).get('input#terminalName').setValue('  Demo  ')
      await startButton(page).trigger('click')
      await flushPromises()

      expect(mockPost).toHaveBeenCalledWith('/machine-templates/t1/start-session', { name: 'Demo', organization_id: 'org-1' })
      expect(page.get('[data-testid="machine-sess-42"]').text()).toContain('debian-12 · M')
      expect(mockRefreshBudget).toHaveBeenCalled()
      expect(mockPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'sess-42' } })
    })

    it('marks a running machine with the brand stripe, and not one still in preparation', async () => {
      vi.useFakeTimers()
      boots = [{ ...readyBoot, status: 'running_setup', elapsed_seconds: 72 }, readyBoot]
      const page = await mountPage()

      await startMachine(page, 'debian-web')
      expect(page.get('[data-testid="machine-sess-42"]').attributes('style')).toBeUndefined()

      await vi.advanceTimersByTimeAsync(2000)
      expect(page.get('[data-testid="machine-sess-42"]').attributes('style')).toContain('--row-accent: var(--gradient-brand)')
    })

    it('says how long it has been prepared while its setup runs, then opens it', async () => {
      vi.useFakeTimers()
      boots = [{ ...readyBoot, status: 'running_setup', elapsed_seconds: 72 }, readyBoot]
      const page = await mountPage()

      await startMachine(page, 'debian-web')
      const row = page.get('[data-testid="machine-sess-42"]')
      expect(row.text()).toContain('Preparing (01:12)')
      expect(row.get('[data-testid="open-sess-42"]').attributes('disabled')).toBeDefined()

      await vi.advanceTimersByTimeAsync(2000)
      expect(mockPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'sess-42' } })
    })

    it('opens the machine started last, not one the member started before it', async () => {
      vi.useFakeTimers()
      const slow = { ...readyBoot, status: 'running_setup' }
      mockGet.mockImplementation((url: string) => Promise.resolve({ data:
        url.includes('t1/boots/') ? (boots.shift() ?? readyBoot)
          : url.includes('t3/boots/') ? slow
            : url.startsWith('/terminals/user-sessions') ? sessions
              : url.startsWith('/terminals/') || url.includes('start-options') ? []
                : { data: url.startsWith('/machine-template-categories') ? categories : templates, totalPages: 1 } }))
      boots = [slow]
      const page = await mountPage()
      await startMachine(page, 'debian-web')
      mockPost.mockResolvedValue({ data: { session_id: 'sess-43', boot_id: 'b2' } })
      await startMachine(page, 'scratch')

      await vi.advanceTimersByTimeAsync(4000)
      expect(mockPush).not.toHaveBeenCalled()
      page.unmount()
    })

    it('stops reading the setup once the member leaves the page', async () => {
      vi.useFakeTimers()
      boots = [{ ...readyBoot, status: 'running_setup' }, { ...readyBoot, status: 'running_setup' }]
      const page = await mountPage()
      await startMachine(page, 'debian-web')
      const reads = () => mockGet.mock.calls.filter(([url]) => url.includes('/boots/')).length
      const before = reads()

      page.unmount()
      await vi.advanceTimersByTimeAsync(10000)
      expect(reads()).toBe(before)
    })

    it('says the setup script failed, with its output, and still offers its session', async () => {
      boots = [{ ...readyBoot, setup_exit_code: 2, setup_output: 'apt: package nginx-extras not found' }]
      const page = await mountPage()
      await startMachine(page, 'debian-web')

      const failure = page.get('[data-testid="setup-failed"]')
      expect(failure.text()).toContain('Exit code 2')
      expect(failure.text()).toContain('nginx-extras not found')
      expect(mockPush).not.toHaveBeenCalled()
      await page.get('[data-test="confirm"]').trigger('click')
      expect(mockPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'sess-42' } })
    })

    it('says why a start was refused, and lets the member try again', async () => {
      mockPost.mockRejectedValue({ response: { status: 403, data: { source: 'budget', reason: 'plan_restriction' } } })
      const page = await mountPage()
      await startMachine(page, 'scratch')

      expect(mockShowError).toHaveBeenCalledWith("This size isn't included in your plan", 'Size not in plan')
      expect(page.find('[data-testid="starting-machine"]').exists()).toBe(false)
      expect(startButton(page).attributes('disabled')).toBeUndefined()
    })
  })

  describe('starting a blank system', () => {
    it('shows it in preparation, then opens it', async () => {
      const page = await mountPage()
      const starter = page.findComponent(TerminalStarterStub)

      starter.vm.$emit('starting', { name: 'debian-s', system: 'debian-12', size: 's' })
      await flushPromises()
      expect(page.get('[data-testid="starting-machine"]').text()).toContain('debian-s')
      expect(starter.props('busy')).toBe(true)

      starter.vm.$emit('session-started', 'sess-9')
      await flushPromises()
      expect(mockPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'sess-9' } })
    })

    it('drops the row when the start is refused', async () => {
      const page = await mountPage()
      const starter = page.findComponent(TerminalStarterStub)
      starter.vm.$emit('starting', { name: 'debian-s', system: 'debian-12', size: 's' })
      starter.vm.$emit('start-failed')
      await flushPromises()

      expect(page.find('[data-testid="starting-machine"]').exists()).toBe(false)
    })
  })

  describe('the running and paused machines', () => {
    it('shows three, newest first, and the others on demand', async () => {
      sessions = [1, 2, 3, 4].map(n => ({ session_id: `s${n}`, name: `Machine ${n}`, state: 'running', created_at: `2026-01-0${n}T00:00:00Z` }))
      const page = await mountPage()
      const names = () => page.findAll('[data-testid^="machine-s"] strong').map(n => n.text())

      expect(names()).toEqual(['Machine 4', 'Machine 3', 'Machine 2'])
      await page.get('.labinux-row-list-more').trigger('click')
      expect(names()).toHaveLength(4)
    })

    it('leaves out the deleted ones', async () => {
      sessions = [{ session_id: 's1', name: 'Gone', state: 'deleted' }]
      const page = await mountPage()

      expect(page.text()).toContain('No machine running')
    })

    it('resumes a paused machine, and reads the budget again', async () => {
      sessions = [{ session_id: 's1', name: 'Web project', state: 'stopped', persistence_mode: 'persistent' }]
      mockPost.mockResolvedValue({ data: {} })
      const page = await mountPage()
      expect(page.get('[data-testid="machine-s1"]').text()).toContain('work kept')

      await page.get('[data-testid="resume-s1"]').trigger('click')
      await flushPromises()
      expect(mockPost.mock.calls[0][0]).toContain('s1')
      expect(mockRefreshBudget).toHaveBeenCalled()
    })

    it('offers a pause only to a machine whose work is kept', async () => {
      sessions = [
        { session_id: 's1', name: 'Kept', state: 'running', persistence_mode: 'persistent' },
        { session_id: 's2', name: 'Erased', state: 'running', persistence_mode: 'ephemeral' }
      ]
      const page = await mountPage()

      expect(page.find('[data-testid="pause-s1"]').exists()).toBe(true)
      expect(page.find('[data-testid="pause-s2"]').exists()).toBe(false)
    })

    it('asks before it deletes', async () => {
      sessions = [{ session_id: 's1', name: 'Kept', state: 'running' }]
      const page = await mountPage()

      await page.get('[data-testid="delete-s1"]').trigger('click')
      expect(page.find('[data-testid="confirm-delete-cta"]').exists()).toBe(true)
    })
  })

  describe('on a small screen', () => {
    it('opens a machine\'s settings as a page, goes back to the list, and shows the machines once started', async () => {
      const page = await mountPage()
      const view = () => page.get('.labinux-my-machines').attributes('data-view')
      expect(view()).toBe('start')

      await tile(page, 'debian-12').trigger('click')
      expect(view()).toBe('settings')
      page.findComponent(TerminalStarterStub).vm.$emit('back')
      await flushPromises()
      expect(view()).toBe('start')

      page.findComponent(TerminalStarterStub).vm.$emit('starting', { name: 'd', system: 'debian-12', size: 's' })
      await flushPromises()
      expect(view()).toBe('running')
    })
  })
})
