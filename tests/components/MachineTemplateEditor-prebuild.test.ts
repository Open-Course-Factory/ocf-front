/**
 * Prebuild: an author asks each terminal server to build the template's
 * recipe ahead of the runs, is warned what a setup script may not do then,
 * and follows each server's build under the test terminal.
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
vi.mock('axios', () => ({
  default: {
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

function catalog(url: string, stored: object) {
  if (url === '/machine-templates/t1') return Promise.resolve({ data: stored })
  if (url === '/machine-templates/t2') return Promise.resolve({ data: other })
  if (url === '/terminals/distributions') return Promise.resolve({ data: [{ name: 'debian', os_type: 'deb', min_size_key: 'M' }] })
  if (url === '/terminals/sizes') return Promise.resolve({ data: [{ key: 'S', sort_order: 1 }, { key: 'M', sort_order: 2 }] })
  // Admin only: a teacher reads the features from a distribution's session options.
  if (url === '/terminals/catalog-features') return Promise.reject({ response: { status: 403 } })
  if (url === '/terminals/session-options') return Promise.resolve({ data: { allowed_features: [{ key: 'network', name: 'Internet access' }] } })
  return Promise.resolve({ data: [] })
}

let currentRouter: Router

async function mountEditor(stored: object = template, options: { keepCatalog?: boolean } = {}) {
  if (!options.keepCatalog) get.mockImplementation((url: string) => catalog(url, stored))
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/machine-templates', component: { template: '<div />' } },
      { path: '/machine-templates/:id', component: MachineTemplateEditor }
    ]
  })
  currentRouter = router
  await router.push('/machine-templates/t1')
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

describe('MachineTemplateEditor — Prebuild', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('switches Prebuild on from the Review tab, warns what the setup script may not do, and saves it', async () => {
    patch.mockResolvedValueOnce({ status: 204, data: '' })
    const wrapper = await mountEditor()
    await wrapper.findAll('[role="tab"]').find(tab => tab.text() === 'Review')!.trigger('click')

    expect(wrapper.get('[data-testid="template-prebuild-warning"]').text()).toContain('SSH keys')
    expect(wrapper.get('[data-testid="template-prebuild-warning"]').text()).toContain('not the programs it left running')
    await wrapper.get('[data-testid="template-prebuild"]').setValue(true)
    await wrapper.get('[data-testid="template-save"]').trigger('click')
    await flushPromises()

    expect(patch).toHaveBeenLastCalledWith('/machine-templates/t1', expect.objectContaining({ prebuild: true }))
  })
  // ocf-core's house validation error: ENT004, the refused field and why in details.
  const refusal = (field: string, reason: string) => ({ response: { status: 400, data: {
    error: { code: 'ENT004', message: 'Validation failed', details: { field, reason } }
  } } })

  async function savePrebuild(refused: object) {
    patch.mockRejectedValueOnce(refused)
    const wrapper = await mountEditor()
    await wrapper.findAll('[role="tab"]').find(tab => tab.text() === 'Review')!.trigger('click')
    await wrapper.get('[data-testid="template-prebuild"]').setValue(true)
    await wrapper.get('[data-testid="template-save"]').trigger('click')
    await flushPromises()
    return wrapper
  }

  it('says next to the switch why ocf-core refused the prebuild, in the author\'s words when it knows the case', async () => {
    // ocf-core's words (WhyRunsCannotCopyABuild, models/machineTemplateRecipe.go).
    const why = (reason: string) => `prebuild: no run of this machine can copy a build: ${reason}`
    const data = await savePrebuild(refusal('prebuild', why('its setup script uses /data, which persistent runs mount fresh')))
    expect(data.get('[data-testid="template-prebuild-refusal"]').text()).toContain('uses /data, which persistent runs mount fresh')

    const hostname = await savePrebuild(refusal('prebuild', why('its setup script reads the hostname, which a build has as tpl-<hash>')))
    expect(hostname.get('[data-testid="template-prebuild-refusal"]').text()).toContain('read it in a step\'s script')

    const unknown = await savePrebuild(refusal('prebuild', 'some new rule'))
    expect(unknown.get('[data-testid="template-prebuild-refusal"]').text()).toBe('some new rule')
  })

  it('leaves a refusal of another field on the status line', async () => {
    const wrapper = await savePrebuild(refusal('hostname', 'invalid hostname'))
    expect(wrapper.find('[data-testid="template-prebuild-refusal"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="template-save-error"]').text()).not.toBe('')
  })

  it('shows each terminal server\'s build under the test terminal, polling while one builds', async () => {
    vi.useFakeTimers()
    try {
      const prebuilt = { ...template, prebuild: true, setup_script: 'apt-get install -y nginx' }
      let builds = [
        { backend: 'main', status: 'building' },
        { backend: 'old', status: 'unsupported' }
      ]
      get.mockImplementation((url: string) => url === '/machine-templates/t1/builds'
        ? Promise.resolve({ data: { builds } })
        : catalog(url, prebuilt))
      const wrapper = await mountEditor(prebuilt, { keepCatalog: true })

      const panel = wrapper.get('[data-testid="template-builds"]')
      expect(panel.findAll('[data-testid="template-build"]').map(b => b.text())).toEqual([
        expect.stringContaining('main'), expect.stringContaining('old')
      ])
      expect(panel.text()).toContain('Building')
      expect(panel.text()).toContain('does not build templates yet')

      builds = [{ backend: 'main', status: 'error', message: 'exit 1', output: 'E: Unable to locate package nginx' } as any, builds[1]]
      await vi.advanceTimersByTimeAsync(5000)
      expect(panel.text()).toContain('exit 1')
      await panel.get('[data-testid="template-build-output"] summary').trigger('click')
      expect(panel.get('[data-testid="template-build-output"] pre').text()).toContain('Unable to locate package nginx')

      // Nothing builds any more: no more asking.
      const calls = get.mock.calls.filter(([url]) => url === '/machine-templates/t1/builds').length
      await vi.advanceTimersByTimeAsync(15000)
      expect(get.mock.calls.filter(([url]) => url === '/machine-templates/t1/builds').length).toBe(calls)
    } finally {
      vi.useRealTimers()
    }
  })
  it('says there is nothing to build for a template without a setup script, and asks no server', async () => {
    const wrapper = await mountEditor({ ...template, prebuild: true, setup_script: '' })
    expect(wrapper.get('[data-testid="template-builds-nothing"]').text()).toContain('Nothing to build')
    expect(get.mock.calls.some(([url]) => url === '/machine-templates/t1/builds')).toBe(false)
  })
})
