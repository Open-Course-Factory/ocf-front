/**
 * The panels of a part picked on a lab's network: a machine or a switch
 * (rename, template, delete), a cable (its VLANs, delete).
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import LabPartPanel from '../../src/components/LabNetwork/LabPartPanel.vue'
import LabCablePanel from '../../src/components/LabNetwork/LabCablePanel.vue'

const plugins = [createTestI18n()]
const templates = [{ id: 't1', name: 'a', title: 'Router' }, { id: 't2', name: 'b', title: 'Server' }] as any[]
const cable = { id: 'c1', scenario_id: 'l', machine_id: 'm0', port: 'eth1', switch_id: 's1', vlan: 0, tagged_vlans: [] }

describe('LabPartPanel', () => {
  it('renames a machine to a DNS label only', async () => {
    const wrapper = mount(LabPartPanel, { props: { kind: 'machine', part: { name: 'web', order: 1, machine_template_id: 't1' }, templates, readonly: false }, global: { plugins } })
    await wrapper.get('[data-testid="lab-part-name"]').setValue('Web_2')
    expect(wrapper.get('[data-testid="lab-part-rename"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[data-testid="lab-part-name"]').setValue('web-2')
    await wrapper.get('[data-testid="lab-part-rename"]').trigger('click')
    expect(wrapper.emitted('rename')![0]).toEqual(['web-2'])
  })

  it('gives a machine another template', async () => {
    const wrapper = mount(LabPartPanel, { props: { kind: 'machine', part: { name: 'web', order: 1, machine_template_id: 't1' }, templates, readonly: false }, global: { plugins } })
    await wrapper.get('[data-testid="lab-part-template"]').setValue('t2')
    await wrapper.get('[data-testid="lab-part-change-template"]').trigger('click')
    expect(wrapper.emitted('change-template')![0]).toEqual(['t2'])
  })

  it('gives a machine one of six colours, or none of its own', async () => {
    const part = { name: 'web', order: 1, machine_template_id: 't1', color: 'green' }
    const wrapper = mount(LabPartPanel, { props: { kind: 'machine', part, templates, readonly: false }, global: { plugins } })
    const choices = wrapper.findAll<HTMLInputElement>('[data-testid="lab-part-colour"] input')
    expect(choices.map(c => [c.element.value, c.attributes('aria-label') ?? c.element.closest('label')!.textContent!.trim()])).toEqual([
      ['', 'Automatic'], ['purple', 'Purple'], ['blue', 'Turquoise'], ['orange', 'Orange'], ['green', 'Green'], ['coral', 'Coral'], ['indigo', 'Blue']
    ])
    expect(choices.filter(c => c.element.checked).map(c => c.element.value)).toEqual(['green'])
    expect(wrapper.get('[data-testid="lab-part-colour-said"]').text()).toBe('Green')

    await choices[5].setValue()
    await choices[0].setValue()
    expect(wrapper.emitted('color')).toEqual([['coral'], ['']])
    await wrapper.setProps({ part: { ...part, color: '' } })
    expect(wrapper.get('[data-testid="lab-part-colour-said"]').text()).toBe('By the machine\'s place in the list.')
  })

  it('keeps the name being typed when a colour is saved', async () => {
    const part = { name: 'web', order: 1, machine_template_id: 't1' }
    const wrapper = mount(LabPartPanel, { props: { kind: 'machine', part, templates, readonly: false }, global: { plugins } })
    await wrapper.get('[data-testid="lab-part-name"]').setValue('web-2')
    await wrapper.setProps({ part: { ...part, color: 'coral' } })
    expect(wrapper.get<HTMLInputElement>('[data-testid="lab-part-name"]').element.value).toBe('web-2')
  })

  it('keeps the main machine, and says why', () => {
    const wrapper = mount(LabPartPanel, { props: { kind: 'machine', part: { name: 'router', order: 0, machine_template_id: 't1' }, templates, readonly: false }, global: { plugins } })
    expect(wrapper.find('[data-testid="lab-part-delete"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('The main machine stays')
  })

  it('lists the part\'s cables, each a button that opens it', async () => {
    const cables = [{ id: 'c1', label: 'eth1 → lan · VLAN 10' }, { id: 'c2', label: 'eth2 → dmz' }]
    const wrapper = mount(LabPartPanel, { props: { kind: 'machine', part: { name: 'router', order: 0, machine_template_id: 't1' }, templates, cables, readonly: true }, global: { plugins } })
    const buttons = wrapper.findAll('[data-testid="lab-part-cable"]')
    expect(buttons.map(b => b.text())).toEqual(['eth1 → lan · VLAN 10', 'eth2 → dmz'])
    expect(buttons[0].element.tagName).toBe('BUTTON')
    await buttons[1].trigger('click')
    expect(wrapper.emitted('select-cable')![0]).toEqual(['c2'])
  })

  it('deletes a switch', async () => {
    const wrapper = mount(LabPartPanel, { props: { kind: 'switch', part: { name: 'lan', kind: 'lab' }, readonly: false }, global: { plugins } })
    await wrapper.get('[data-testid="lab-part-delete"]').trigger('click')
    expect(wrapper.emitted('delete')).toHaveLength(1)
  })
})

describe('LabCablePanel', () => {
  function mountCable(c = cable) {
    return mount(LabCablePanel, { props: { cable: c, machineName: 'router', switchName: 'lan', facing: { machine: 'bottom' as const, switch: 'top' as const }, readonly: false }, global: { plugins } })
  }

  it('makes a cable an access port of a VLAN', async () => {
    const wrapper = mountCable()
    await wrapper.get('[data-testid="lab-cable-access"]').setValue()
    await wrapper.get('[data-testid="lab-cable-vlan"]').setValue(10)
    await wrapper.get('[data-testid="lab-cable-save"]').trigger('click')
    expect(wrapper.emitted('save')![0]).toEqual([{ vlan: 10, tagged_vlans: [] }])
  })

  it('makes a cable a trunk, and refuses VLANs out of range', async () => {
    const wrapper = mountCable()
    await wrapper.get('[data-testid="lab-cable-trunk"]').setValue()
    await wrapper.get('[data-testid="lab-cable-tagged"]').setValue('10, 5000')
    expect(wrapper.get('[data-testid="lab-cable-save"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[data-testid="lab-cable-tagged"]').setValue('10, 20-21')
    await wrapper.get('[data-testid="lab-cable-save"]').trigger('click')
    expect(wrapper.emitted('save')![0]).toEqual([{ vlan: 0, tagged_vlans: [10, 20, 21] }])
  })

  it('shows a trunk as a trunk', () => {
    const wrapper = mountCable({ ...cable, tagged_vlans: [10, 20] })
    expect((wrapper.get('[data-testid="lab-cable-trunk"]').element as HTMLInputElement).checked).toBe(true)
    expect((wrapper.get('[data-testid="lab-cable-tagged"]').element as HTMLInputElement).value).toBe('10, 20')
  })

  // For who has no mouse: the drawing's own gesture is a drag.
  it('lets each end choose its side, and says where automatic puts it', async () => {
    const wrapper = mountCable({ ...cable, switch_side: 'left' } as any)
    const list = (end: string) => wrapper.get<HTMLSelectElement>(`[data-testid="lab-cable-side-${end}"]`)
    expect(wrapper.findAll('label').map(l => l.text())).toEqual(expect.arrayContaining(['Side on router', 'Side on lan']))
    expect(list('machine').findAll('option').map(o => o.text())).toEqual(['Automatic (bottom)', 'Left', 'Right', 'Top', 'Bottom'])
    expect([list('machine').element.value, list('switch').element.value]).toEqual(['', 'left'])
    await list('machine').setValue('right')
    await list('switch').setValue('')
    expect(wrapper.emitted('sides')).toEqual([[{ machine_side: 'right' }], [{ switch_side: '' }]])
  })

  it('keeps the VLANs being typed when a side is saved', async () => {
    const wrapper = mountCable()
    await wrapper.get('[data-testid="lab-cable-access"]').setValue()
    await wrapper.get('[data-testid="lab-cable-vlan"]').setValue(42)
    await wrapper.setProps({ cable: { ...cable, machine_side: 'right' } as any })
    expect(wrapper.get<HTMLInputElement>('[data-testid="lab-cable-vlan"]').element.value).toBe('42')
  })
})
