/**
 * The templates page lists the machines authors reuse. Each lab's own
 * implicit template (lab_owned) stays behind a toggle: there is one per lab.
 */
import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const templates = [
  { id: 't1', name: 'debian-web', title: 'Web server', category: { id: 'c-web', name: 'Web' }, used_by_labs: 3, kind: 'server', instance_kind: 'container', browser_ready: false, is_public: false, organization_id: 'org-1', lab_owned: false, compatible_instance_types: [{ instance_type: 'debian' }], can_manage: true },
  { id: 't3', name: 'alpine-cache', title: 'Cache', category: { id: 'c-db', name: 'Database' }, used_by_labs: 0, kind: 'server', instance_kind: 'container', browser_ready: false, is_public: false, organization_id: 'org-1', lab_owned: false,
    prebuild: true, builds: [{ backend: 'main', status: 'ready' }, { backend: 'old', status: 'unsupported' }] },
  { id: 't4', name: 'alpine-build', title: 'Building', kind: 'server', instance_kind: 'container', browser_ready: false, is_public: false, organization_id: 'org-1', lab_owned: false,
    prebuild: true, builds: [{ backend: 'main', status: 'building' }] },
  { id: 't2', name: 'lab-routing', title: 'Static routing', kind: 'server', instance_kind: 'container', browser_ready: false, is_public: false, organization_id: 'org-1', lab_owned: true }
]
const del = vi.fn()
const get = vi.fn()
vi.mock('axios', () => ({
  default: {
    delete: (...a: unknown[]) => del(...a),
    get: (...a: unknown[]) => get(...a),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => computed(() => true) })
}))
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ currentOrganization: { id: 'org-1' }, userOrganizations: [{ id: 'org-1', name: 'shared-org', display_name: 'Shared Org' }] })
}))

import MachineTemplates from '../../src/components/Pages/MachineTemplates.vue'

function catalog(url: string) {
  if (url.startsWith('/machine-template-categories')) return Promise.resolve({ data: { data: [
    { id: 'c-db', name: 'Database', display_order: 2 }, { id: 'c-web', name: 'Web', display_order: 1 }
  ], totalPages: 1 } })
  if (url.includes('unused=true')) return Promise.resolve({ data: { data: [
    { id: 'u1', name: 'lab-dns', title: 'DNS lab machine', lab_owned: true, can_manage: true, used_by_labs: 0, last_used_at: null }
  ], totalPages: 1 } })
  if (url === '/terminals/distributions') return Promise.resolve({ data: [{ name: 'debian', description: 'Debian Trixie' }] })
  if (url === '/machine-templates/t1/usage') return Promise.resolve({ data: { labs: [{ id: 'l1', title: 'Static routing' }], other_count: 2 } })
  return Promise.resolve({ data: { data: templates, totalPages: 1 } })
}

async function mountPage() {
  const wrapper = mount(MachineTemplates, {
    global: {
      plugins: [createTestI18n()],
      stubs: { ...openMenus,
        RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        BaseModal: {
          props: ['visible', 'confirmText', 'showDefaultFooter'],
          emits: ['confirm', 'close'],
          template: '<div class="base-modal-stub"><slot /><button v-if="showDefaultFooter" data-test="confirm" @click="$emit(\'confirm\')">{{ confirmText }}</button></div>'
        }
      }
    }
  })
  await flushPromises()
  return wrapper
}

describe('MachineTemplates page', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    get.mockImplementation(catalog)
  })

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
  it('heads an organization\'s templates with its name, not its slug', async () => {
    const wrapper = await mountPage()
    expect(wrapper.get('[data-testid="template-group-org-1"] h2').text()).toBe('Shared Org')
  })
  it('shows the distribution a template runs, under its catalog name', async () => {
    const wrapper = await mountPage()
    expect(wrapper.get('[data-testid="template-card-debian-web"]').text()).toContain('Debian Trixie')
  })
  it('deletes a template from its card once the author confirms', async () => {
    del.mockResolvedValueOnce({ status: 204 })
    const wrapper = await mountPage()
    await wrapper.get('[data-testid="template-delete-debian-web"]').trigger('click')
    await wrapper.get('[data-test="confirm"]').trigger('click')
    await flushPromises()

    expect(del).toHaveBeenCalledWith('/machine-templates/t1')
    expect(wrapper.find('[data-testid="template-card-debian-web"]').exists()).toBe(false)
  })

  it('names the labs that keep a template, with a link to each', async () => {
    del.mockRejectedValueOnce({ response: { status: 409, data: { error: { code: 'ENT012', message: 'in use' } } } })
    const wrapper = await mountPage()
    await wrapper.get('[data-testid="template-delete-debian-web"]').trigger('click')
    await wrapper.get('[data-test="confirm"]').trigger('click')
    await flushPromises()

    const inUse = wrapper.get('[data-testid="template-delete-in-use"]')
    expect(inUse.text()).toContain('Used by 3 labs')
    expect(inUse.get('a').attributes('href')).toBe('/lab-editor?scenarioId=l1')
    expect(inUse.text()).toContain('and 2 labs in other organizations')
    expect(wrapper.find('[data-testid="template-card-debian-web"]').exists()).toBe(true)
  })

  it('marks a template prebuilt once one terminal server has it ready', async () => {
    const wrapper = await mountPage()
    expect(wrapper.get('[data-testid="template-card-alpine-cache"]').find('[data-testid="template-prebuilt"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="template-card-alpine-build"]').find('[data-testid="template-prebuilt"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="template-card-debian-web"]').find('[data-testid="template-prebuilt"]').exists()).toBe(false)
  })
  const listed = (wrapper: Awaited<ReturnType<typeof mountPage>>) =>
    wrapper.findAll('[data-testid^="template-card-"] strong').map(name => name.text())

  it('lists the templates by category in display order, the uncategorised last', async () => {
    expect(listed(await mountPage())).toEqual(['Web server', 'Cache', 'Building'])
  })
  it('filters by type, each with how many the search finds', async () => {
    const wrapper = await mountPage()
    const types = () => wrapper.findAll('.labinux-filter-chips button').map(b => b.text().replace(/\s+/g, ' '))

    expect(types()).toEqual(['All 3', 'Web 1', 'Database 1', 'Uncategorised 1'])
    await wrapper.get('[data-testid="filter-c-db"]').trigger('click')
    expect(listed(wrapper)).toEqual(['Cache'])

    await wrapper.get('[data-testid="filter-all"]').trigger('click')
    await wrapper.get('[data-testid="template-search"]').setValue('server')
    expect(listed(wrapper)).toEqual(['Web server'])
    expect(types()).toEqual(['All 1', 'Web 1', 'Database 0', 'Uncategorised 0'])
    await wrapper.get('[data-testid="template-search"]').setValue('nothing like it')
    expect(wrapper.text()).toContain('No template matches')
  })
  it('shows no template until the categories are in, so the groups never move', async () => {
    let answerCategories!: (value: unknown) => void
    get.mockImplementation((url: string) => url.startsWith('/machine-template-categories')
      ? new Promise(resolve => { answerCategories = resolve })
      : catalog(url))
    const wrapper = await mountPage()

    expect(wrapper.findAll('[data-testid^="template-card-"]')).toHaveLength(0)
    answerCategories({ data: { data: [{ id: 'c-web', name: 'Web', display_order: 1 }], totalPages: 1 } })
    await flushPromises()
    expect(wrapper.findAll('[data-testid^="template-card-"]')).toHaveLength(3)
  })
  it('says how many labs run on each library template', async () => {
    const wrapper = await mountPage()

    expect(wrapper.get('[data-testid="template-card-debian-web"]').text()).toContain('Used by 3 labs')
    expect(wrapper.get('[data-testid="template-card-alpine-cache"]').text()).toContain('Used by no lab')
  })
  it('shows the templates no lab runs on in their own tab, beside the library', async () => {
    const wrapper = await mountPage()
    expect(wrapper.text()).not.toContain('DNS lab machine')

    await wrapper.get('#tab-unused').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('DNS lab machine')
    expect(wrapper.find('[data-testid="template-card-debian-web"]').exists()).toBe(false)
  })
})
