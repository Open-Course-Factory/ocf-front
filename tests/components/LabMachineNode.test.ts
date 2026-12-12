/**
 * A machine on the drawing: the main one carries a small star in its card's
 * corner, never a label under its name.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'
import LabMachineNode from '../../src/components/LabNetwork/LabMachineNode.vue'

const HandleStub = defineComponent({ name: 'Handle', props: ['id', 'position'], setup: () => () => h('span') })
const data = { id: 'm0', name: 'router', kind: 'router', main: true, ends: [{ id: 'eth0', side: 'left' }] }

describe('LabMachineNode', () => {
  it('marks the main machine in its card\'s corner, its name in the card, whole on hover', () => {
    const wrapper = mount(LabMachineNode, { props: { data }, global: { plugins: [createTestI18n()], stubs: { Handle: HandleStub } } })
    expect(wrapper.find('.node-main-badge').exists()).toBe(true)
    expect(wrapper.get('.node-name').text()).toBe('router')
    expect(wrapper.get('.node-name').attributes('title')).toBe('router')
    expect(wrapper.text()).not.toContain('Main')
  })

  it('draws each kind of machine as its own device, a desk machine as a screen', () => {
    const mountKind = (kind: string) => mount(LabMachineNode, { props: { data: { ...data, kind } }, global: { plugins: [createTestI18n()], stubs: { Handle: HandleStub } } })
    const art = (kind: string) => mountKind(kind).get('.labinux-device-art').attributes('data-art')
    expect(['server', 'client', 'router', 'storage', 'firewall', 'unknown'].map(art))
      .toEqual(['screen', 'screen', 'router', 'storage', 'firewall', 'screen'])
  })

  it('spreads the ports of one side evenly along it', () => {
    const ends = [{ id: 'eth0', side: 'left' }, { id: 'eth1', side: 'top' }, { id: 'eth2', side: 'left' }] as const
    const wrapper = mount(LabMachineNode, { props: { data: { ...data, ends: [...ends] } }, global: { plugins: [createTestI18n()], stubs: { Handle: HandleStub } } })
    const places = wrapper.findAllComponents(HandleStub).map(handle => [handle.props('id'), handle.props('position'), handle.attributes('style')])
    expect(places).toEqual([['eth0', 'left', expect.stringMatching(/top: 33/)], ['eth1', 'top', 'left: 50%;'], ['eth2', 'left', expect.stringMatching(/top: 66/)]])
  })

  it('shortens a long name by its middle: names of one lab often differ by their end', () => {
    const name = 'serveur-web-de-production-paris-12'
    const label = mount(LabMachineNode, { props: { data: { ...data, name } }, global: { plugins: [createTestI18n()], stubs: { Handle: HandleStub } } }).get('.node-name')
    expect(label.text()).toBe('serveur-we…-paris-12')
    expect(label.classes()).toContain('is-shortened')
    expect(label.attributes('title')).toBe(name)
  })
})
