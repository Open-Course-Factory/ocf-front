/**
 * "This lab needs its desktop": offered only to a lab one of whose machines
 * has one, it says, where the author ticks it, what it means for where the
 * lab runs.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed, reactive } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const templates = [
  { id: 't-term', name: 'server', title: 'Server', kind: 'server', instance_kind: 'container', browser_ready: true, is_public: true, machine_display: 'terminal' },
  { id: 't-desk', name: 'desk', title: 'Desk', kind: 'client', instance_kind: 'container', browser_ready: true, is_public: true, machine_display: 'desktop' }
]
vi.mock('axios', () => ({
  default: {
    get: (url: string) => Promise.resolve({ data: url.startsWith('/machine-templates') ? { data: templates, totalPages: 1 } : { apps: [] } }),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => computed(() => true) })
}))

import ScenarioEditModal from '../../src/components/ScenarioEditor/ScenarioEditModal.vue'

async function open(lab: Record<string, unknown>, props: Record<string, unknown> = {}) {
  const editingScenario = reactive<Record<string, unknown>>({ isNew: false, entityId: 'sc-1', title: 'Lab', machine: 'local', machine_display: 'desktop', needs_desktop: false, ...lab })
  const wrapper = mount(ScenarioEditModal, {
    props: {
      visible: true, readonly: false, editingScenario, title: 'Lab settings',
      orgScopes: [], groupScopes: [], platformScopeAvailable: false, availableCreateScopes: [],
      scopeHint: '', currentScenarioOrgLabel: null, ...props
    },
    global: { plugins: [createTestI18n()], stubs: { RouterLink: { template: '<a><slot /></a>' } } }
  })
  await flushPromises()
  const box = () => wrapper.find('#scenario-needs-desktop')
  // What the author reads: every sentence keeps its place, one at most shows.
  const said = () => wrapper.findAll('[data-testid="needs-desktop-consequence"]').filter(p => p.attributes('aria-hidden') !== 'true').map(p => p.text())
  return { wrapper, editingScenario, box, said }
}

describe('the settings of a lab with a desktop', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('lets the author say it needs it, and what both answers mean', async () => {
    const { wrapper, editingScenario, box, said } = await open({})
    expect((box().element as HTMLInputElement).checked).toBe(false)
    expect(wrapper.text()).toContain('Leave the box unticked and the lab starts anywhere, with a terminal where there is no desktop.')
    expect(said()).toEqual([])
    await box().setValue(true)
    expect(editingScenario.needs_desktop).toBe(true)
  })

  it('adds nothing for a lab that runs in the learner\'s browser', async () => {
    const { said } = await open({ machine: 'local', needs_desktop: true })
    expect(said()).toEqual([])
  })

  it('says a lab that follows the learner\'s plan is refused each time it would run on a server', async () => {
    const { said } = await open({ machine: 'by_account', needs_desktop: true })
    expect(said()).toEqual([expect.stringContaining('refused each time it would run on a server')])
  })

  it('warns that a lab in a container can never start', async () => {
    const { wrapper, said } = await open({ machine: 'incus', needs_desktop: true })
    expect(said()).toEqual([expect.stringContaining('This lab can never start')])
    await wrapper.get('#scenario-machine').setValue('local')
    expect(said()).toEqual([])
  })

  it('warns the same of a lab with crash traps, which always runs in a container', async () => {
    const { said } = await open({ machine: 'local', crash_traps: true, needs_desktop: true })
    expect(said()).toEqual([expect.stringContaining('a lab with crash traps always runs in a container')])
  })

  it('keeps room for the sentences while none shows, so ticking the box moves nothing', async () => {
    const { wrapper } = await open({})
    expect(wrapper.findAll('[data-testid="needs-desktop-consequence"]')).toHaveLength(3)
  })
})

describe('the settings of a lab without a desktop', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('does not ask', async () => {
    expect((await open({ machine_display: 'terminal' })).box().exists()).toBe(false)
    expect((await open({ machine_template_id: 't-term' }, { machineTemplates: true })).box().exists()).toBe(false)
  })

  it('follows the display the author picks, and needs no desktop it no longer has', async () => {
    const { wrapper, editingScenario, box } = await open({ needs_desktop: true })
    await wrapper.get('[data-testid="scenario-machine-display"]').setValue('terminal')
    expect(box().exists()).toBe(false)
    expect(editingScenario.needs_desktop).toBe(false)
  })

  it('follows the machine template, and the lab\'s other machines', async () => {
    const { wrapper, box } = await open({ machine_template_id: 't-term' }, { machineTemplates: true })
    await wrapper.get('[data-testid="lab-template-picker"] select').setValue('t-desk')
    expect(box().exists()).toBe(true)
    expect((await open({ machine_template_id: 't-term' }, { machineTemplates: true, otherMachineDisplays: ['terminal', 'desktop'] })).box().exists()).toBe(true)
  })

  it('keeps the author\'s answer while a machine\'s template is not known', async () => {
    const { editingScenario } = await open({ machine_template_id: 'gone', needs_desktop: true }, { machineTemplates: true })
    expect(editingScenario.needs_desktop).toBe(true)
  })
})
