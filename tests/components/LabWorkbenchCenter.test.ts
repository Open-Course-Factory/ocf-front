/**
 * The lab editor's body: the steps, as before, and the lab's workspace around
 * them only with the multi-machine switches on.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const enabled = ref(true)
vi.mock('../../src/composables/useLabNetworkAccess', () => ({
  useLabNetworkAccess: () => ({ networkTabEnabled: enabled, maxMachines: ref(4) })
}))

import LabWorkbenchCenter from '../../src/components/LabNetwork/LabWorkbenchCenter.vue'

const WorkspaceStub = defineComponent({
  name: 'LabEditorWorkspace',
  props: ['stepKey', 'stepMachine'],
  emits: ['machines', 'update:dirty'],
  setup: (_, { slots }) => () => h('div', { 'data-testid': 'workspace' }, slots.default?.())
})

function mountCenter() {
  return mount(LabWorkbenchCenter, {
    props: { scenarioId: 'lab-1', labOrganizationId: 'org-1', canEdit: true, machine: 'incus', stepKey: 's1', stepMachine: 'web' },
    slots: { default: '<div data-testid="steps-view">steps</div>' },
    global: { plugins: [createTestI18n()], stubs: { LabEditorWorkspace: WorkspaceStub } }
  })
}

describe('LabWorkbenchCenter', () => {
  beforeEach(() => { enabled.value = true })

  it('leaves the lab editor as it was with the switches off', () => {
    enabled.value = false
    const wrapper = mountCenter()
    expect(wrapper.find('[data-testid="workspace"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="steps-view"]').exists()).toBe(true)
  })

  it('puts the steps in the lab\'s workspace, which opens the selected step\'s machine', () => {
    const wrapper = mountCenter()
    expect(wrapper.find('[data-testid="workspace"] [data-testid="steps-view"]').exists()).toBe(true)
    expect(wrapper.getComponent(WorkspaceStub).props()).toMatchObject({ stepKey: 's1', stepMachine: 'web' })
  })

  it('passes on that a machine has a script not saved yet', () => {
    const wrapper = mountCenter()
    wrapper.getComponent(WorkspaceStub).vm.$emit('update:dirty', true)
    expect(wrapper.emitted('update:dirty')).toEqual([[true]])
  })

  it('passes on the lab\'s machines, for the steps that name one', () => {
    const wrapper = mountCenter()
    wrapper.getComponent(WorkspaceStub).vm.$emit('machines', [{ name: 'web' }])
    expect(wrapper.emitted('machines')).toEqual([[[{ name: 'web' }]]])
  })
})
