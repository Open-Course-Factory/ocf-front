/**
 * A switch on the drawing says how many cables it takes, in words.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'
import LabSwitchNode from '../../src/components/LabNetwork/LabSwitchNode.vue'

const HandleStub = defineComponent({ name: 'Handle', props: ['id', 'position'], setup: () => () => h('span') })
const node = (portsInUse: number) => mount(LabSwitchNode, {
  props: { data: { id: 's1', name: 'lan', kind: 'lab', portsInUse } as any },
  global: { plugins: [createTestI18n()], stubs: { Handle: HandleStub } }
})

describe('LabSwitchNode', () => {
  it('counts its cables', () => {
    expect(node(2).get('.node-subtitle').text()).toBe('2 cables')
    expect(node(1).get('.node-subtitle').text()).toBe('1 cable')
  })
})
