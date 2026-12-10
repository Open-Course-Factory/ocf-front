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
const data = { id: 'm0', name: 'router', kind: 'router', main: true, ports: ['eth0'] }

describe('LabMachineNode', () => {
  it('marks the main machine in its card\'s corner, its name alone underneath', () => {
    const wrapper = mount(LabMachineNode, { props: { data }, global: { plugins: [createTestI18n()], stubs: { Handle: HandleStub } } })
    expect(wrapper.find('.node-card .node-main-badge').exists()).toBe(true)
    expect(wrapper.get('.node-name').text()).toBe('router')
    expect(wrapper.text()).not.toContain('Main')
  })

  it('draws a server as a screen with a prompt, a router with its icon', () => {
    const mountKind = (kind: string) => mount(LabMachineNode, { props: { data: { ...data, kind } }, global: { plugins: [createTestI18n()], stubs: { Handle: HandleStub } } })
    expect(mountKind('server').find('.ocf-machine-art').exists()).toBe(true)
    expect(mountKind('router').find('.ocf-machine-art').exists()).toBe(false)
    expect(mountKind('router').find('.node-card-icon.fa-route').exists()).toBe(true)
  })
})
