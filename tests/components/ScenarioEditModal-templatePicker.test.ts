/**
 * With machine templates on, a lab's machine is one template picker; the lab
 * keeps where its runs go, greyed out for the browser when the template
 * cannot run there. Off, the lab editor is unchanged (ScenarioEditModal-machine).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const templates = [
  { id: 't-cont', name: 'debian', title: 'Debian server', kind: 'server', instance_kind: 'container', browser_ready: false, is_public: true, can_manage: false },
  { id: 't-web', name: 'web', title: 'Web in the browser', kind: 'server', instance_kind: 'container', browser_ready: true, can_manage: true, organization_id: 'org-1' },
  { id: 't-elsewhere', name: 'elsewhere', title: 'Another organization', kind: 'server', instance_kind: 'container', browser_ready: false, organization_id: 'org-2' }
]
const get = vi.fn((url: string) => Promise.resolve({ data: url.startsWith('/machine-templates') ? { data: templates, totalPages: 1 } : { apps: [] } }))
vi.mock('axios', () => ({
  default: {
    get: (url: string) => get(url),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => computed(() => true) })
}))

import ScenarioEditModal from '../../src/components/ScenarioEditor/ScenarioEditModal.vue'

async function mountModal(scenario: Record<string, unknown>) {
  const editingScenario = { isNew: false, entityId: 'sc-1', title: 'Lab', machine: 'incus', organization_id: 'org-1', ...scenario }
  const wrapper = mount(ScenarioEditModal, {
    props: {
      visible: true, readonly: false, editingScenario, title: 'Lab settings',
      orgScopes: [], groupScopes: [], platformScopeAvailable: false, availableCreateScopes: [],
      scopeHint: '', currentScenarioOrgLabel: null, machineTemplates: true
    },
    global: { plugins: [createTestI18n()], stubs: { RouterLink: { props: ['to'], template: '<a :href="typeof to === \'string\' ? to : to.path + \'?from=\' + to.query.from"><slot /></a>' } } }
  })
  await flushPromises()
  return { wrapper, editingScenario }
}

describe('ScenarioEditModal — machine template picker', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('replaces the machine fields with one picker', async () => {
    const { wrapper } = await mountModal({ machine_template_id: 't-cont' })
    expect(wrapper.find('[data-testid="lab-template-picker"]').exists()).toBe(true)
    expect(wrapper.find('#scenario-instance-type').exists()).toBe(false)
    expect(wrapper.find('#scenario-hostname').exists()).toBe(false)
    expect(wrapper.find('[data-testid="scenario-machine-display"]').exists()).toBe(false)
    expect(wrapper.findAll('[role="tab"]').map(t => t.attributes('id'))).not.toContain('tab-setup')
  })

  it('picks another template for the lab', async () => {
    const { wrapper, editingScenario } = await mountModal({ machine_template_id: 't-cont' })
    await wrapper.get('[data-testid="lab-template-picker"] select').setValue('t-web')
    expect(editingScenario.machine_template_id).toBe('t-web')
  })

  it('offers only a copy of a template the author does not manage', async () => {
    const { wrapper } = await mountModal({ machine_template_id: 't-cont' })
    expect(wrapper.find('[data-testid="lab-template-edit"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="lab-template-copy"]').attributes('href')).toBe('/machine-templates/new?from=t-cont')
  })

  it('loads no template list for a new lab, which has no machine to pick yet', async () => {
    get.mockClear()
    const { wrapper } = await mountModal({ isNew: true })
    expect(wrapper.find('[data-testid="lab-template-picker"]').exists()).toBe(false)
    expect(get.mock.calls.some(([url]) => String(url).startsWith('/machine-templates'))).toBe(false)
  })

  it('names a template it cannot list as unknown, not by its id', async () => {
    const { wrapper } = await mountModal({ machine_template_id: 'tpl-gone' })
    const option = wrapper.get('[data-testid="lab-template-picker"] select').findAll('option').find(o => o.attributes('value') === 'tpl-gone')!
    expect(option.text()).not.toContain('tpl-gone')
    expect(option.text()).toContain('Unknown template')
  })

  it('offers only the templates the lab may move to', async () => {
    const { wrapper } = await mountModal({ machine_template_id: 't-cont' })
    const values = wrapper.get('[data-testid="lab-template-picker"] select').findAll('option').map(o => o.attributes('value'))
    expect(values).toEqual(['t-cont', 't-web'])
  })

  it('greys out the browser when the template cannot run there', async () => {
    const { wrapper } = await mountModal({ machine_template_id: 't-cont' })
    const options = wrapper.get('#scenario-machine').findAll('option')
    expect(options.filter(o => o.attributes('disabled') !== undefined).map(o => o.attributes('value'))).toEqual(['local', 'by_account'])
    expect(wrapper.text()).toContain('cannot run in the learner\'s browser')
  })

  it('lets a browser-ready template run in the browser', async () => {
    const { wrapper } = await mountModal({ machine_template_id: 't-web' })
    const options = wrapper.get('#scenario-machine').findAll('option')
    expect(options.some(o => o.attributes('disabled') !== undefined)).toBe(false)
  })
  it('reads only the templates the lab may use', async () => {
    mountModal()
    await flushPromises()
    const reads = get.mock.calls.map(([url]) => String(url)).filter(url => url.startsWith('/machine-templates'))
    expect(reads.length).toBeGreaterThan(0)
    expect(reads.every(url => url.includes('for_lab=sc-1'))).toBe(true)
  })
})
