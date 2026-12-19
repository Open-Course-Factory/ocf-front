/**
 * A lab's equipment as a list: its machines, each in its own colour with a
 * line about it, its switches with each cable by name (plugged in or cut),
 * and how many links are up.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import LabEquipmentList from '../../src/components/LabNetwork/LabEquipmentList.vue'

const machines = [
  { key: 'm0', name: 'router', color: 'var(--color-purple)', textColor: 'indigo', detail: 'debian · S' },
  { key: 'm1', name: 'web', color: 'var(--color-info)', textColor: 'teal', detail: 'alpine · XS' }
]
const switches = [{ key: 's1', name: 'lan', kind: 'lab' as const, cables: [{ label: 'router eth1', up: true }, { label: 'web eth0', up: false }] }]

function mountList() {
  return mount(LabEquipmentList, {
    props: { machines, switches },
    slots: {
      actions: '<button data-testid="add">Add</button>',
      machine: '<template #machine="{ machine }"><button :data-testid="`open-${machine.key}`">open</button></template>'
    },
    global: { plugins: [createTestI18n()] }
  })
}

describe('LabEquipmentList', () => {
  it('lists the machines in their colours, with their line and their action', () => {
    const wrapper = mountList()
    const rows = wrapper.findAll('[data-testid="lab-equipment-machine"]')
    expect(rows.map(r => r.find('.labinux-equipment-name').text())).toEqual(['router', 'web'])
    expect(rows[0].text()).toContain('debian · S')
    expect(rows[0].attributes('style')).toContain('--machine-color: var(--color-purple); --machine-text-color: indigo')
    expect(wrapper.find('[data-testid="open-m1"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="lab-equipment-machines-title"]').text()).toContain('2')
  })

  it('shows a switch\'s cables, plugged ones lit, and counts the links up', () => {
    const wrapper = mountList()
    const cables = wrapper.findAll('[data-testid="lab-equipment-switch"] .labinux-equipment-port')
    expect(cables.map(s => s.classes().includes('is-up'))).toEqual([true, false])
    expect(cables[0].attributes('title')).toBe('router eth1')
    expect(wrapper.get('[data-testid="lab-equipment-footer"]').text()).toContain('1')
    expect(wrapper.find('[data-testid="add"]').exists()).toBe(true)
  })

  it('names each cable on the switch and says plugged or cut with an icon, not by colour alone', () => {
    const wrapper = mountList()
    const cables = wrapper.findAll('[data-testid="lab-equipment-switch"] .labinux-equipment-port')
    expect(cables.map(c => c.text())).toEqual(['router eth1 (plugged in)', 'web eth0 (cut)'])
    expect(cables.map(c => c.find('.ocf-sr-only').text())).toEqual(['(plugged in)', '(cut)'])
    expect(cables.map(c => c.find('svg').classes())).toEqual([expect.arrayContaining(['lucide-plug']), expect.arrayContaining(['lucide-unlink'])])
  })
})
