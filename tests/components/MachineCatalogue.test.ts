/**
 * The machine catalogue: every member of an organization starts one of its
 * templates, or a public one, as a terminal session.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const templates = [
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
  useFeatureFlags: () => ({ createReactiveFlag: (key: string) => computed(() => !flagsOff.includes(key)) })
}))
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ currentOrganization: { id: 'org-1' }, userOrganizations: [{ id: 'org-1', name: 'Shared org' }] })
}))
vi.mock('../../src/stores/userSettings', () => ({
  useUserSettingsStore: () => ({ settings: { recording_acknowledged_at: '2026-01-01T00:00:00Z' }, updateSettings: vi.fn() })
}))

import MachineCatalogue from '../../src/components/Pages/MachineCatalogue.vue'

async function mountPage() {
  const wrapper = mount(MachineCatalogue, {
    global: { plugins: [createTestI18n()], stubs: {
      RouterLink: true,
      BaseModal: {
        props: ['visible', 'confirmText'],
        emits: ['confirm', 'close'],
        template: '<div v-if="visible"><slot /><button data-test="confirm" @click="$emit(\'confirm\')">{{ confirmText }}</button></div>'
      }
    } }
  })
  await flushPromises()
  return wrapper
}

describe('MachineCatalogue page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
    setActivePinia(createPinia())
    boots = [readyBoot]
    flagsOff = []
    mockGet.mockImplementation((url: string) => Promise.resolve({ data:
      url.startsWith('/machine-template-categories') ? { data: categories, totalPages: 1 }
        : url.startsWith('/terminals/distributions') ? [{ name: 'debian-12', description: 'Debian Bookworm' }]
          : url.startsWith('/machine-templates/start-options') ? startOptions
            : url.includes('/boots/') ? boots.shift()
            : url.startsWith('/terminals/catalog-features') ? [{ key: 'docker', name: 'Docker engine' }]
          : { data: templates, totalPages: 1 } }))
  })

  it('lists the organization\'s and the public templates by category in display order, the uncategorised last', async () => {
    const wrapper = await mountPage()

    const groups = wrapper.findAll('[data-testid="catalogue-group"]')
    expect(groups.map(g => g.find('h2').text())).toEqual(['Web', 'Database', 'Uncategorised'])
    expect(groups[2].text()).toContain('Scratch box')
    expect(wrapper.text()).not.toContain('Other org')
    const web = wrapper.get('[data-testid="catalogue-card-debian-web"]').text()
    expect(web).toContain('Debian Bookworm')
    expect(web).toContain('M · 2 vCPU, 4GB')
    expect(web).toContain('Docker engine')
    expect(web).toContain('nginx ready')
  })
  it('does not offer a desktop machine while the platform shows no desktop', async () => {
    flagsOff = ['local_machine_desktop']
    mockGet.mockImplementation((url: string) => Promise.resolve({ data: url.startsWith('/terminals/') || url.includes('start-options') ? []
      : url.startsWith('/machine-template-categories') ? { data: categories, totalPages: 1 }
        : { data: [templates[0], { ...templates[1], machine_display: 'desktop' }], totalPages: 1 } }))
    const wrapper = await mountPage()

    expect(wrapper.find('[data-testid="catalogue-card-debian-web"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="catalogue-card-pg"]').exists()).toBe(false)
  })
  it('opens the session a started machine gets, organization included', async () => {
    mockPost.mockResolvedValue({ data: { session_id: 'sess-42', console_url: '', expires_at: '', status: 'running', boot_id: 'b1' } })
    const wrapper = await mountPage()

    await wrapper.get('[data-testid="catalogue-start-debian-web"]').trigger('click')
    await flushPromises()

    expect(mockPost).toHaveBeenCalledWith('/machine-templates/t1/start-session', { organization_id: 'org-1' })
    expect(mockGet).toHaveBeenCalledWith('/machine-templates/t1/boots/b1')
    expect(mockPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'sess-42' } })
  })

  it('says why a start was refused, and lets the member try again', async () => {
    mockPost.mockRejectedValue({ response: { status: 403, data: { source: 'budget', reason: 'plan_restriction' } } })
    const wrapper = await mountPage()

    await wrapper.get('[data-testid="catalogue-start-scratch"]').trigger('click')
    await flushPromises()

    expect(mockPush).not.toHaveBeenCalled()
    expect(mockShowError).toHaveBeenCalledWith("This size isn't included in your plan", 'Size not in plan')
    expect(wrapper.get('[data-testid="catalogue-start-scratch"]').attributes('disabled')).toBeUndefined()
  })
  it('shows no group until the categories are in, so the groups never move', async () => {
    let answerCategories!: (value: unknown) => void
    mockGet.mockImplementation((url: string) => url.startsWith('/machine-template-categories')
      ? new Promise(resolve => { answerCategories = resolve })
      : Promise.resolve({ data: url.startsWith('/terminals/') ? [] : { data: templates, totalPages: 1 } }))
    const wrapper = await mountPage()

    expect(wrapper.findAll('[data-testid="catalogue-group"]')).toHaveLength(0)
    answerCategories({ data: { data: categories, totalPages: 1 } })
    await flushPromises()
    expect(wrapper.findAll('[data-testid="catalogue-group"] h2').map(h => h.text())).toEqual(['Web', 'Database', 'Uncategorised'])
  })
  it('says how long the machine has been prepared while its setup runs, then opens it', async () => {
    vi.useFakeTimers()
    mockPost.mockResolvedValue({ data: { session_id: 'sess-1', boot_id: 'b1' } })
    boots = [{ ...readyBoot, status: 'running_setup', elapsed_seconds: 72 }, { ...readyBoot, terminal_session_id: 'sess-1' }]
    const wrapper = await mountPage()

    await wrapper.get('[data-testid="catalogue-start-debian-web"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="catalogue-card-debian-web"] [role="status"]').text()).toContain('(01:12)')
    expect(mockPush).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(2000)
    expect(mockPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'sess-1' } })
  })
  it('stops reading the setup once the member leaves the page', async () => {
    vi.useFakeTimers()
    mockPost.mockResolvedValue({ data: { session_id: 'sess-1', boot_id: 'b1' } })
    boots = [{ ...readyBoot, status: 'running_setup' }, { ...readyBoot, status: 'running_setup' }]
    const wrapper = await mountPage()
    await wrapper.get('[data-testid="catalogue-start-debian-web"]').trigger('click')
    await flushPromises()
    const reads = mockGet.mock.calls.filter(([url]) => url.includes('/boots/')).length

    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(10000)

    expect(mockGet.mock.calls.filter(([url]) => url.includes('/boots/')).length).toBe(reads)
    expect(mockPush).not.toHaveBeenCalled()
  })
  it('says the setup script failed, with its output, and still offers its session', async () => {
    mockPost.mockResolvedValue({ data: { session_id: 'sess-7', boot_id: 'b1' } })
    boots = [{ ...readyBoot, terminal_session_id: 'sess-7', setup_exit_code: 2, setup_output: 'apt: package nginx-extras not found' }]
    const wrapper = await mountPage()

    await wrapper.get('[data-testid="catalogue-start-debian-web"]').trigger('click')
    await flushPromises()

    expect(mockPush).not.toHaveBeenCalled()
    const failure = wrapper.get('[data-testid="catalogue-setup-failed"]')
    expect(failure.text()).toContain('Exit code 2')
    expect(failure.text()).toContain('nginx-extras not found')
    await wrapper.get('[data-test="confirm"]').trigger('click')
    expect(mockPush).toHaveBeenCalledWith({ name: 'TerminalSessionView', params: { sessionId: 'sess-7' } })
  })
  it('says before any click which machine the plan will not start, and why', async () => {
    const wrapper = await mountPage()

    const pg = wrapper.get('[data-testid="catalogue-card-pg"]')
    expect(pg.text()).toContain('L · 4 vCPU, 8GB')
    expect(pg.text()).toContain('needs a larger size than your plan allows')
    expect(pg.get('[data-testid="catalogue-start-pg"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="catalogue-start-debian-web"]').attributes('disabled')).toBeUndefined()
  })
  it('says a machine resolves on no server, keeping the size its template asks for', async () => {
    const wrapper = await mountPage()

    const legacy = wrapper.get('[data-testid="catalogue-card-legacy"]')
    expect(legacy.text()).toContain('image')
    expect(legacy.find('dd:nth-of-type(2)').text()).toBe('S')
  })
})
