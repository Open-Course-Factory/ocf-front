/**
 * The lab editor's centre: the steps, as before, and the Network tab beside
 * them only with the multi-machine switches on.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const enabled = ref(true)
vi.mock('../../src/composables/useLabNetworkAccess', () => ({
  useLabNetworkAccess: () => ({ networkTabEnabled: enabled, maxMachines: ref(4) })
}))

import LabWorkbenchCenter from '../../src/components/LabNetwork/LabWorkbenchCenter.vue'

function mountCenter() {
  return mount(LabWorkbenchCenter, {
    props: { scenarioId: 'lab-1', labOrganizationId: 'org-1', canEdit: true },
    attachTo: document.body,
    slots: { default: '<div data-testid="steps-view">steps</div>' },
    global: { plugins: [createTestI18n()], stubs: { LabNetworkTab: { template: '<div data-testid="network-view" />' } } }
  })
}

describe('LabWorkbenchCenter', () => {
  beforeEach(() => { enabled.value = true })

  it('leaves the lab editor as it was with the switches off', () => {
    enabled.value = false
    const wrapper = mountCenter()
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="network-view"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="steps-view"]').isVisible()).toBe(true)
  })

  it('opens the Network tab, and keeps the steps (and any unsaved edit) underneath', async () => {
    const wrapper = mountCenter()
    expect(wrapper.findAll('[role="tab"]').map(tab => tab.text())).toEqual(['Steps', 'Machines and network'])

    await wrapper.get('#tab-network').trigger('click')

    expect(wrapper.find('[data-testid="network-view"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="steps-view"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="steps-view"]').isVisible()).toBe(false)
  })
  it('says when the steps show again, so the page re-reads the machines a step can name', async () => {
    const wrapper = mountCenter()
    await wrapper.get('#tab-network').trigger('click')
    await wrapper.get('#tab-steps').trigger('click')
    expect(wrapper.emitted('steps-shown')).toHaveLength(1)
  })
  it('opens the machines tab when the page asks, from the lab\'s outline', async () => {
    const wrapper = mountCenter()
    ;(wrapper.vm as unknown as { show(tab: string): void }).show('network')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-testid="network-view"]').exists()).toBe(true)
  })
})
