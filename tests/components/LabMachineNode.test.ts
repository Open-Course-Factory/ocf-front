/**
 * A machine on the drawing: the author's view names each port by its handle,
 * so a cable starts from the right one; a run's drawing names none.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'
import LabMachineNode from '../../src/components/LabNetwork/LabMachineNode.vue'

const HandleStub = defineComponent({ name: 'Handle', props: ['id', 'position'], setup: () => () => h('span') })
const data = { id: 'm0', name: 'router', kind: 'router', main: false, ports: ['eth0', 'eth1'], portSides: { eth0: 'left', eth1: 'bottom' } }

function mountNode(extra: Record<string, unknown> = {}) {
  return mount(LabMachineNode, {
    props: { data: { ...data, ...extra } as any },
    global: { plugins: [createTestI18n()], stubs: { Handle: HandleStub } }
  })
}

describe('LabMachineNode', () => {
  it('names each port by its handle on the author\'s drawing', () => {
    const labels = mountNode({ portLabels: true }).findAll('.node-port-label')
    expect(labels.map(l => [l.text(), l.classes().find(c => c.startsWith('is-'))])).toEqual([['eth0', 'is-left'], ['eth1', 'is-bottom']])
  })

  it('names no port on a run\'s drawing', () => {
    expect(mountNode().find('.node-port-label').exists()).toBe(false)
  })
})
