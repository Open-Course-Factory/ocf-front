/**
 * Where cables plug into a device: while an end is moved, the devices that take
 * it show their four places, the one it would plug into standing out.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import LabCableEnds from '../../src/components/LabNetwork/LabCableEnds.vue'
import { provideMovingCable, type CableMove } from '../../src/composables/useCableMove'

describe('LabCableEnds', () => {
  it('shows four places on a device that takes the moved end, none on another, nor at rest', async () => {
    const move = shallowRef<CableMove | null>(null)
    const Drawing = defineComponent({
      setup() {
        provideMovingCable({ move, grabEnd: () => {}, takes: (_, node) => node === 'switch:s1' })
        return () => ['switch:s1', 'switch:s2'].map(node => h('div', { id: node }, h(LabCableEnds, { node, device: node, type: 'target', ends: [] })))
      }
    })
    const wrapper = mount(Drawing)
    const places = (node: string) => wrapper.findAll(`[id="${node}"] [data-testid="lab-cable-place"]`)
    expect(places('switch:s1')).toHaveLength(0)

    move.value = { cable: 'c1', end: 'switch', at: { x: 0, y: 0 }, over: { node: 'switch:s1', side: 'top' } }
    await nextTick()
    expect(places('switch:s1').map(p => p.classes().filter(c => c.startsWith('is-')))).toEqual([['is-left'], ['is-right'], ['is-top', 'is-over'], ['is-bottom']])
    expect(places('switch:s2')).toHaveLength(0)
  })
})
