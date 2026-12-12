/**
 * The template editor: an existing template shows its steps as tabs, a save
 * of a template in use asks what happens to its labs, and a frozen template
 * only offers a copy.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory, RouterView, type Router } from 'vue-router'
import { computed, h } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const get = vi.fn()
const patch = vi.fn()
const post = vi.fn()
const del = vi.fn()
vi.mock('axios', () => ({
  default: {
    delete: (...a: unknown[]) => del(...a),
    get: (...a: unknown[]) => get(...a),
    patch: (...a: unknown[]) => patch(...a),
    post: (...a: unknown[]) => post(...a),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ currentOrganization: { id: 'org-1' }, userOrganizations: [] })
}))
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => computed(() => true) })
}))

import MachineTemplateEditor from '../../src/components/Pages/MachineTemplateEditor.vue'

const template = {
  id: 't1', name: 'debian-web', title: 'Web server', kind: 'server', instance_kind: 'container',
  browser_ready: false, ports: [], disks: [], instance_type: 'S',
  compatible_instance_types: [{ instance_type: 'debian', os_type: 'deb' }], can_manage: true
}

const other = { ...template, id: 't2', name: 'alpine-client', title: 'Alpine client' }

// What GET /machine-templates/t1/boots/:bootId answers: a test boot's setup, over.
let boot: object = { status: 'ready', elapsed_seconds: 2, setup_output: '', setup_exit_code: 0, setup_from_build: false }

function catalog(url: string, stored: object) {
  if (url.startsWith('/machine-templates/t1/boots/')) return Promise.resolve({ data: boot })
  if (url === '/machine-templates/t1') return Promise.resolve({ data: stored })
  if (url === '/machine-templates/t2') return Promise.resolve({ data: other })
  if (url === '/terminals/distributions') return Promise.resolve({ data: [{ name: 'debian', description: 'Debian Trixie', os_type: 'deb', min_size_key: 'M' }] })
  if (url === '/terminals/sizes') return Promise.resolve({ data: [{ key: 'S', sort_order: 1 }, { key: 'M', sort_order: 2 }] })
  // Admin only: a teacher reads the features from a distribution's session options.
  if (url === '/terminals/catalog-features') return Promise.reject({ response: { status: 403 } })
  if (url === '/terminals/session-options') return Promise.resolve({ data: { allowed_features: [{ key: 'network', name: 'Internet access' }] } })
  return Promise.resolve({ data: [] })
}

function inUseConflict() {
  return { response: { status: 409, data: { error: { code: 'template_in_use', message: 'in use', details: {
    labs: [{ id: 'l1', name: 'fw', title: 'Firewall basics' }], other_count: 4
  } } } } }
}

let currentRouter: Router

async function mountEditor(stored: object = template, options: { keepCatalog?: boolean, path?: string } = {}) {
  if (!options.keepCatalog) get.mockImplementation((url: string) => catalog(url, stored))
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/machine-templates', component: { template: '<div />' } },
      { path: '/machine-templates/:id', component: MachineTemplateEditor }
    ]
  })
  currentRouter = router
  await router.push(options.path ?? '/machine-templates/t1')
  // Mounted through a router view, as Layout does for keepMounted routes.
  const wrapper = mount({ render: () => h(RouterView) }, {
    global: {
      plugins: [createTestI18n(), router],
      stubs: {
        TerminalViewer: true,
        BaseModal: {
          props: ['visible', 'confirmText'],
          emits: ['confirm', 'close'],
          template: '<div class="base-modal-stub"><slot /><button data-test="confirm" @click="$emit(\'confirm\')">{{ confirmText }}</button></div>'
        }
      }
    }
  })
  await flushPromises()
  return wrapper
}

describe('MachineTemplateEditor', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    boot = { status: 'ready', elapsed_seconds: 2, setup_output: '', setup_exit_code: 0, setup_from_build: false }
  })

  it('shows an existing template\'s steps as tabs', async () => {
    const wrapper = await mountEditor()
    expect(wrapper.findAll('[role="tab"]').map(tab => tab.text())).toEqual(
      ['Base', 'Features', 'Storage', 'Network', 'Setup and test', 'Summary'])
    expect((wrapper.find('[data-testid="template-title"]').element as HTMLInputElement).value).toBe('Web server')
  })

  it('asks what happens to the labs a save changes, then saves with the choice', async () => {
    patch.mockRejectedValueOnce(inUseConflict())
    patch.mockResolvedValueOnce({ status: 204, data: '' })
    const wrapper = await mountEditor()

    await wrapper.find('[data-testid="template-save"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Firewall basics')
    expect(wrapper.text()).toContain('4 labs in other organizations')

    await wrapper.find('[data-test="confirm"]').trigger('click')
    await flushPromises()
    expect(patch).toHaveBeenLastCalledWith('/machine-templates/t1', expect.objectContaining({ mode: 'freeze', title: 'Web server' }))
    expect(wrapper.text()).not.toContain('Firewall basics')
  })

  it('saves the edit as a new template when the author asks, and follows it', async () => {
    patch.mockRejectedValueOnce(inUseConflict())
    post.mockResolvedValueOnce({ data: { ...template, id: 't2', title: 'Web server' } })
    const wrapper = await mountEditor()

    await wrapper.find('[data-testid="template-save"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-testid="template-in-use-copy"]').setValue()
    await wrapper.find('[data-test="confirm"]').trigger('click')
    await flushPromises()

    expect(patch).toHaveBeenCalledTimes(1)
    expect(post).toHaveBeenCalledWith('/organizations/org-1/machine-templates', expect.objectContaining({ copy_of: 't1', title: 'Web server' }))
    expect(currentRouter.currentRoute.value.path).toBe('/machine-templates/t2')
  })

  it('says a frozen template cannot change, in the author\'s words', async () => {
    patch.mockRejectedValueOnce({ response: { status: 409, data: { error: { code: 'template_frozen', message: 'Machine template is frozen' } } } })
    const wrapper = await mountEditor()

    await wrapper.find('[data-testid="template-save"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="template-save-error"]').text()).toContain('frozen')
    expect(wrapper.get('[data-testid="template-save-error"]').text()).not.toContain('Machine template is frozen')
  })

  it('saves, then opens a test session of the template', async () => {
    patch.mockResolvedValueOnce({ status: 204, data: '' })
    post.mockResolvedValueOnce({ status: 202, data: { terminal_session_id: 'sess-1', expires_at: '2026-12-05T12:00:00Z', boot_id: 'b1' } })
    const wrapper = await mountEditor()

    await wrapper.find('[data-testid="template-test-boot"]').trigger('click')
    await flushPromises()

    expect(post).toHaveBeenCalledWith('/machine-templates/t1/test-boot', {})
    expect(wrapper.findComponent({ name: 'TerminalViewer' }).props('sessionId')).toBe('sess-1')
    expect(wrapper.find('[data-testid="template-test-note"]').exists()).toBe(false)
  })

  it('offers a teacher the session features, read from the session options', async () => {
    const wrapper = await mountEditor()
    await wrapper.find('#tab-features').trigger('click')
    expect(wrapper.find('[data-testid="template-feature-network"]').exists()).toBe(true)
  })

  it('saves the smallest size the machine allows, without the Features tab opened', async () => {
    patch.mockResolvedValueOnce({ status: 204, data: '' })
    const wrapper = await mountEditor()
    await wrapper.find('[data-testid="template-title"]').setValue('Web server, bigger')
    await wrapper.find('[data-testid="template-save"]').trigger('click')
    await flushPromises()
    expect(patch).toHaveBeenCalledWith('/machine-templates/t1', expect.objectContaining({ instance_type: 'M' }))
  })

  it('boots an unchanged template without saving it', async () => {
    post.mockResolvedValueOnce({ status: 202, data: { terminal_session_id: 'sess-2', expires_at: '2026-12-05T12:00:00Z', boot_id: 'b1' } })
    const wrapper = await mountEditor({ ...template, instance_type: 'M' })

    await wrapper.find('[data-testid="template-test-boot"]').trigger('click')
    await flushPromises()

    expect(patch).not.toHaveBeenCalled()
    expect(post).toHaveBeenCalledWith('/machine-templates/t1/test-boot', {})
  })

  it('boots an unchanged template filed under a category without saving it', async () => {
    post.mockResolvedValueOnce({ status: 202, data: { terminal_session_id: 'sess-2', expires_at: '2026-12-05T12:00:00Z', boot_id: 'b1' } })
    const wrapper = await mountEditor({ ...template, instance_type: 'M', category: { id: 'c-web', name: 'Web' } })

    await wrapper.find('[data-testid="template-test-boot"]').trigger('click')
    await flushPromises()

    expect(patch).not.toHaveBeenCalled()
  })

  it('shows no form over a template that failed to load, and loads it again on retry', async () => {
    let fail = true
    get.mockImplementation((url: string) => (url === '/machine-templates/t1' && fail
      ? Promise.reject({ response: { status: 500 } })
      : catalog(url, template)))
    const wrapper = await mountEditor(undefined, { keepCatalog: true })

    expect(wrapper.find('fieldset.labinux-mt-fields').exists()).toBe(false)
    expect(wrapper.find('[data-testid="template-save"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="template-load-error"]').exists()).toBe(true)

    fail = false
    await wrapper.find('[data-testid="template-load-retry"]').trigger('click')
    await flushPromises()
    expect((wrapper.find('[data-testid="template-title"]').element as HTMLInputElement).value).toBe('Web server')
  })

  it('says a save went through in a slot that is always there', async () => {
    patch.mockResolvedValueOnce({ status: 204, data: '' })
    const wrapper = await mountEditor()
    const status = wrapper.get('[data-testid="template-status"]')
    expect(status.text()).toBe('')

    await wrapper.find('[data-testid="template-title"]').setValue('Web server, bigger')
    await wrapper.find('[data-testid="template-save"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="template-status"]').text()).toBe('Template saved')
  })

  it('says what a template still needs before it can be saved', async () => {
    const wrapper = await mountEditor({ ...template, name: '' })
    expect(wrapper.get('[data-testid="template-status"]').text()).toContain('name')
  })

  it('tells a distribution catalog that failed to load from one with nothing to offer', async () => {
    get.mockImplementation((url: string) => (url === '/terminals/distributions'
      ? Promise.reject({ response: { status: 500 } })
      : catalog(url, template)))
    const wrapper = await mountEditor(undefined, { keepCatalog: true })
    expect(wrapper.find('[data-testid="template-distribution-error"]').exists()).toBe(true)
  })

  it('opens another template while it stays mounted', async () => {
    const wrapper = await mountEditor()
    await currentRouter.push('/machine-templates/t2')
    await flushPromises()
    expect((wrapper.find('[data-testid="template-title"]').element as HTMLInputElement).value).toBe('Alpine client')
  })

  it('says a public template is the platform\'s to edit, and offers a copy', async () => {
    const wrapper = await mountEditor({ ...template, is_public: true, organization_id: null, can_manage: false })
    expect(wrapper.get('[data-testid="template-readonly"]').text()).toContain('Public templates are edited by the platform')
    expect(wrapper.find('[data-testid="template-copy-and-edit"]').exists()).toBe(true)
  })

  it('offers only a copy of a frozen template', async () => {
    const wrapper = await mountEditor({ ...template, frozen_at: '2026-12-01T00:00:00Z' })
    expect(wrapper.find('[data-testid="template-readonly"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="template-copy-and-edit"]').attributes('href')).toBe('/machine-templates/new?from=t1')
    expect(wrapper.find('[data-testid="template-save"]').exists()).toBe(false)
    expect(wrapper.find('fieldset.labinux-mt-fields').attributes('disabled')).toBeDefined()
  })
  it('sums a template up under the catalog\'s names', async () => {
    const wrapper = await mountEditor({ ...template, instance_type: 's' })
    await wrapper.find('#tab-review').trigger('click')
    const summary = wrapper.get('[data-testid="template-summary"]').text()
    expect(summary).toContain('Distribution: Debian Trixie')
    expect(summary).toContain('Smallest size: S')
  })
  it('opens a copy with every step a tab and the save button at hand', async () => {
    const wrapper = await mountEditor(template, { path: '/machine-templates/new?from=t1' })
    expect(wrapper.findAll('[role="tab"]')).toHaveLength(6)
    expect(wrapper.find('[data-testid="template-wizard-progress"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="template-save"]').exists()).toBe(true)
    expect((wrapper.find('[data-testid="template-title"]').element as HTMLInputElement).value).toContain('Web server')
  })
  it('opens a public template read-only for an administrator too, until they unlock it', async () => {
    const wrapper = await mountEditor({ ...template, is_public: true, organization_id: null, can_manage: true })
    expect(wrapper.find('[data-testid="template-readonly"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="template-save"]').exists()).toBe(false)

    await wrapper.get('[data-testid="template-edit-public"]').trigger('click')
    expect(wrapper.find('[data-testid="template-readonly"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="template-save"]').exists()).toBe(true)
  })
  it('boots a read-only template as saved, without writing to it', async () => {
    post.mockResolvedValueOnce({ status: 202, data: { terminal_session_id: 'sess-3', expires_at: '2026-12-05T12:00:00Z', boot_id: 'b1' } })
    // Stored at S while the catalog now asks M: a save would change it.
    const wrapper = await mountEditor({ ...template, is_public: true, organization_id: null, can_manage: true })

    await wrapper.find('[data-testid="template-test-boot"]').trigger('click')
    await flushPromises()

    expect(patch).not.toHaveBeenCalled()
    expect(post).toHaveBeenCalledWith('/machine-templates/t1/test-boot', {})
  })
  it('stops the test session from a button beside the terminal', async () => {
    post.mockResolvedValueOnce({ status: 202, data: { terminal_session_id: 'sess-4', expires_at: '2026-12-05T12:00:00Z', boot_id: 'b1' } })
    post.mockResolvedValue({ data: {} })
    const wrapper = await mountEditor({ ...template, instance_type: 'M' })
    expect(wrapper.get('[data-testid="template-test-stop"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-testid="template-test-boot"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-testid="template-test-stop"]').trigger('click')
    await flushPromises()

    expect(post).toHaveBeenCalledWith('/terminals/sess-4/stop')
    expect(wrapper.findComponent({ name: 'TerminalViewer' }).exists()).toBe(false)
  })
  it('asks to stop a running test session before leaving the editor', async () => {
    post.mockResolvedValueOnce({ status: 202, data: { terminal_session_id: 'sess-5', expires_at: '2026-12-05T12:00:00Z', boot_id: 'b1' } })
    post.mockResolvedValue({ data: {} })
    const wrapper = await mountEditor({ ...template, instance_type: 'M' })
    await wrapper.find('[data-testid="template-test-boot"]').trigger('click')
    await flushPromises()

    const leaving = currentRouter.push('/machine-templates')
    await flushPromises()
    expect(wrapper.text()).toContain('A test session is running')
    expect(currentRouter.currentRoute.value.path).toBe('/machine-templates/t1')

    await wrapper.get('[data-testid="template-leave-dialog"] [data-test="confirm"]').trigger('click')
    await leaving
    await flushPromises()
    expect(post).toHaveBeenCalledWith('/terminals/sess-5/stop')
    expect(currentRouter.currentRoute.value.path).toBe('/machine-templates')
  })
  it('shows the setup script\'s output and exit status beside the test terminal', async () => {
    post.mockResolvedValueOnce({ status: 202, data: { terminal_session_id: 'sess-6', expires_at: '2026-12-05T12:00:00Z', boot_id: 'b1' } })
    boot = { status: 'ready', elapsed_seconds: 40, setup_output: 'E: Unable to locate package frr', setup_exit_code: 100, setup_from_build: false }
    const wrapper = await mountEditor({ ...template, instance_type: 'M' })
    await wrapper.find('[data-testid="template-test-boot"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="template-setup-output"]').text()).toContain('E: Unable to locate package frr')
    expect(wrapper.get('[data-testid="template-setup-status"]').text()).toContain('failed (exit code 100)')
    expect(wrapper.find('[data-testid="template-test-note"]').exists()).toBe(false)
  })
  it('deletes the template from the editor and goes back to the list', async () => {
    del.mockResolvedValueOnce({ status: 204 })
    const wrapper = await mountEditor()
    await wrapper.get('[data-testid="template-delete"]').trigger('click')
    await wrapper.findAll('[data-test="confirm"]').at(-1)!.trigger('click')
    await flushPromises()

    expect(del).toHaveBeenCalledWith('/machine-templates/t1')
    expect(currentRouter.currentRoute.value.path).toBe('/machine-templates')
  })
  it('says a test machine was copied from the prepared version, with what its build printed', async () => {
    post.mockResolvedValueOnce({ status: 202, data: { terminal_session_id: 'sess-7', expires_at: '2026-12-05T12:00:00Z', boot_id: 'b1' } })
    boot = { status: 'ready', elapsed_seconds: 1, setup_output: 'frr installed', setup_exit_code: null, setup_from_build: true }
    const wrapper = await mountEditor({ ...template, instance_type: 'M' })
    await wrapper.find('[data-testid="template-test-boot"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="template-setup-status"]').text()).toBe('Copied from the prepared version.')
    expect(wrapper.get('[data-testid="template-setup-output"]').text()).toBe('frr installed')
  })

  it('says how long the machine has been prepared while the setup script runs', async () => {
    post.mockResolvedValueOnce({ status: 202, data: { terminal_session_id: 'sess-8', expires_at: '2026-12-05T12:00:00Z', boot_id: 'b1' } })
    boot = { status: 'running_setup', elapsed_seconds: 65, setup_output: '', setup_exit_code: null, setup_from_build: false }
    const wrapper = await mountEditor({ ...template, instance_type: 'M' })
    await wrapper.find('[data-testid="template-test-boot"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="template-test-preparing"]').text()).toBe('Preparing the machine… (01:05)')
    wrapper.unmount()
  })
})
