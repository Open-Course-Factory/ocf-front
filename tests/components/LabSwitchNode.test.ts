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

  it('shows a light per port, lit where a cable is plugged, eight ports at least', () => {
    const lights = (portsInUse: number) => node(portsInUse).findAll('.ocf-switch-port').map(port => port.classes('is-lit'))
    expect(lights(2)).toEqual([true, true, false, false, false, false, false, false])
    expect(lights(10)).toEqual(Array(10).fill(true))
  })

  it('places its lights at whole, even steps, so they all look alike at any zoom', () => {
    const xs = node(3).findAll('.ocf-switch-port').map(port => Number(port.attributes('x')))
    const steps = xs.slice(1).map((x, i) => x - xs[i])
    expect(xs.every(Number.isInteger)).toBe(true)
    expect(new Set(steps).size).toBe(1)
  })
})
