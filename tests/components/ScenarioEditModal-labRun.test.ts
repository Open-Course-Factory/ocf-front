/**
 * The lab settings of a lab with a network: whether learners may cut and plug
 * back its cables, asked only with multi-machine labs on (multi_machine_labs
 * and machine_templates), and no browser machine for a lab of several machines.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

vi.mock('axios', () => ({ default: { get: vi.fn().mockResolvedValue({ data: {} }) } }))
import { createTestI18n } from '../helpers/entityModalHelper'

const flags: Record<string, ReturnType<typeof ref<boolean>>> = {
  multi_machine_labs: ref(true), machine_templates: ref(true), local_machines: ref(true)
}
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: (flag: string) => flags[flag] ?? ref(false) })
}))

import ScenarioEditModal from '../../src/components/ScenarioEditor/ScenarioEditModal.vue'

function mountModal(scenario: Record<string, unknown> = {}, severalMachines = false) {
  const editingScenario = { isNew: false, entityId: 'sc-1', title: 'Lab', machine: 'incus', ...scenario }
  const wrapper = mount(ScenarioEditModal, {
    props: {
      visible: true, editingScenario, title: 'Lab settings',
      orgScopes: [], groupScopes: [], platformScopeAvailable: false, availableCreateScopes: [],
      scopeHint: '', currentScenarioOrgLabel: null, severalMachines
    },
    global: { plugins: [createTestI18n()], stubs: { MachineTemplatePicker: true } }
  })
  return { wrapper, editingScenario }
}

describe('ScenarioEditModal — a lab with a network', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    for (const flag of Object.values(flags)) flag.value = true
  })

  it('lets the author allow learners to cut and plug back the cables', async () => {
    const { wrapper, editingScenario } = mountModal({ allow_rewiring: false })
    const box = wrapper.get('[data-testid="scenario-allow-rewiring"]')
    expect(box.element.closest('label')!.textContent).toContain('Let learners cut and reconnect cables')
    await box.setValue(true)
    expect(editingScenario.allow_rewiring).toBe(true)
  })

  it('says under the cable setting that cutting needs a server on Incus 6.21 or later', () => {
    const { wrapper } = mountModal()
    const group = wrapper.get('[data-testid="scenario-allow-rewiring"]').element.closest('.form-group')!
    expect(group.querySelector('.form-hint')?.textContent).toBe('Learners can cut a cable only on a server running Incus 6.21 or later.')
  })

  it('asks nothing about cables while multi-machine labs are off', () => {
    flags.multi_machine_labs.value = false
    const { wrapper } = mountModal()
    expect(wrapper.find('[data-testid="scenario-allow-rewiring"]').exists()).toBe(false)
  })
  it('keeps a lab of several machines out of the learner\'s browser, and says why', () => {
    const { wrapper } = mountModal({}, true)
    const select = wrapper.get('#scenario-machine')
    expect(select.get('option[value="local"]').attributes('disabled')).toBeDefined()
    expect(select.get('option[value="by_account"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="scenario-machine-several"]').text()).toContain('several machines')
  })
})
