/**
 * The templates page lists the machines authors reuse. Each lab's own
 * implicit template (lab_owned) stays behind a toggle: there is one per lab.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const templates = [
  { id: 't1', name: 'debian-web', title: 'Web server', kind: 'server', instance_kind: 'container', browser_ready: false, is_public: false, organization_id: 'org-1', lab_owned: false },
  { id: 't3', name: 'alpine-cache', title: 'Cache', kind: 'server', instance_kind: 'container', browser_ready: false, is_public: false, organization_id: 'org-1', lab_owned: false,
    prebuild: true, builds: [{ backend: 'main', status: 'ready' }, { backend: 'old', status: 'unsupported' }] },
  { id: 't4', name: 'alpine-build', title: 'Building', kind: 'server', instance_kind: 'container', browser_ready: false, is_public: false, organization_id: 'org-1', lab_owned: false,
    prebuild: true, builds: [{ backend: 'main', status: 'building' }] },
  { id: 't2', name: 'lab-routing', title: 'Static routing', kind: 'server', instance_kind: 'container', browser_ready: false, is_public: false, organization_id: 'org-1', lab_owned: true }
]
vi.mock('axios', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { data: templates, totalPages: 1 } })),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => computed(() => true) })
}))
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ currentOrganization: { id: 'org-1' }, userOrganizations: [{ id: 'org-1', name: 'Shared org' }] })
}))

import MachineTemplates from '../../src/components/Pages/MachineTemplates.vue'

async function mountPage() {
  const wrapper = mount(MachineTemplates, {
    global: { plugins: [createTestI18n()], stubs: { RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } }
  })
  await flushPromises()
  return wrapper
}

describe('MachineTemplates page', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('hides the labs\' own machines by default', async () => {
    const wrapper = await mountPage()
    expect(wrapper.find('[data-testid="template-card-debian-web"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="template-card-lab-routing"]').exists()).toBe(false)
  })

  it('shows them on request', async () => {
    const wrapper = await mountPage()
    await wrapper.get('[data-testid="template-show-lab-owned"]').setValue(true)
    expect(wrapper.find('[data-testid="template-card-lab-routing"]').exists()).toBe(true)
  })
  it('marks a template prebuilt once one terminal server has it ready', async () => {
    const wrapper = await mountPage()
    expect(wrapper.get('[data-testid="template-card-alpine-cache"]').find('[data-testid="template-prebuilt"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="template-card-alpine-build"]').find('[data-testid="template-prebuilt"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="template-card-debian-web"]').find('[data-testid="template-prebuilt"]').exists()).toBe(false)
  })
})
