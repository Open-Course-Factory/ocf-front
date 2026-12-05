/**
 * The template editor: an existing template shows its steps as tabs, a save
 * of a template in use asks what happens to its labs, and a frozen template
 * only offers a copy.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { computed } from 'vue'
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
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => computed(() => true) })
}))

import MachineTemplateEditor from '../../src/components/Pages/MachineTemplateEditor.vue'

const template = {
  id: 't1', name: 'debian-web', title: 'Web server', kind: 'server', instance_kind: 'container',
  browser_ready: false, ports: [], disks: [], instance_type: 'S',
  compatible_instance_types: [{ instance_type: 'debian', os_type: 'deb' }], can_manage: true
}

function catalog(url: string, stored: object) {
  if (url === '/machine-templates/t1') return Promise.resolve({ data: stored })
  if (url === '/terminals/distributions') return Promise.resolve({ data: [{ name: 'debian', os_type: 'deb' }] })
  return Promise.resolve({ data: [] })
}

async function mountEditor(stored: object = template) {
  get.mockImplementation((url: string) => catalog(url, stored))
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/machine-templates', component: { template: '<div />' } },
      { path: '/machine-templates/:id', component: MachineTemplateEditor }
    ]
  })
  await router.push('/machine-templates/t1')
  const wrapper = mount(MachineTemplateEditor, {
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
  })

  it('shows an existing template\'s steps as tabs', async () => {
    const wrapper = await mountEditor()
    expect(wrapper.findAll('[role="tab"]').map(tab => tab.text())).toEqual(
      ['Base', 'Features', 'Storage', 'Network', 'Setup and test', 'Review'])
    expect((wrapper.find('[data-testid="template-title"]').element as HTMLInputElement).value).toBe('Web server')
  })

  it('asks what happens to the labs a save changes, then saves with the choice', async () => {
    patch.mockRejectedValueOnce({ response: { status: 409, data: { labs: [{ id: 'l1', title: 'Firewall basics' }], other_count: 4 } } })
    patch.mockResolvedValueOnce({ data: template })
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

  it('offers only a copy of a frozen template', async () => {
    const wrapper = await mountEditor({ ...template, frozen_at: '2026-12-01T00:00:00Z' })
    expect(wrapper.find('[data-testid="template-readonly"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="template-copy-and-edit"]').attributes('href')).toBe('/machine-templates/new?from=t1')
    expect(wrapper.find('[data-testid="template-save"]').exists()).toBe(false)
    expect(wrapper.find('fieldset.ocf-mt-fields').attributes('disabled')).toBeDefined()
  })
})
