/**
 * A cable's end dragged on the drawing: where it would plug while it moves, and
 * what a drop asks. The devices are nodes of the page, as Vue Flow draws them.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { effectScope, type EffectScope } from 'vue'
import { useCableMove } from '../../src/composables/useCableMove'

const CARD = { x: 100, y: 100, width: 100, height: 60 }
let scope: EffectScope
const dropped = vi.fn()
// Which devices take the end: all but m9.
const takes = (end: string, node: string) => node.startsWith(end) && node !== 'machine:m9'
const start = () => scope.run(() => useCableMove({ toDrawing: point => point, takes, dropped }))!

/** The device under the pointer, or none. */
function under(node: string | null) {
  const el = document.createElement('div')
  el.className = 'vue-flow__node'
  if (node) el.dataset.id = node
  el.getBoundingClientRect = () => CARD as DOMRect
  document.elementsFromPoint = () => (node ? [el] : [document.body])
}
const pointer = (type: string, x = 0, y = 0) => window.dispatchEvent(Object.assign(new Event(type), { clientX: x, clientY: y }))
const grab = { clientX: 200, clientY: 130 } as PointerEvent

describe('useCableMove', () => {
  beforeEach(() => { scope = effectScope(); dropped.mockClear() })
  afterEach(() => scope.stop())

  it('plugs the end into the nearest side of the device it is dropped on', () => {
    const { move, grabEnd } = start()
    grabEnd('c1', 'switch', grab)
    under('switch:s1')
    pointer('pointermove', 150, 108)
    expect(move.value).toEqual({ cable: 'c1', end: 'switch', at: { x: 150, y: 108 }, over: { node: 'switch:s1', side: 'top' } })
    pointer('pointermove', 195, 130)
    expect(move.value!.over!.side).toBe('right')
    pointer('pointerup', 195, 130)
    expect(dropped).toHaveBeenCalledExactlyOnceWith({ cable: 'c1', end: 'switch', device: 's1', side: 'right' })
    expect(move.value).toBeNull()
  })

  it.each([['nothing', null], ['a device of the other kind', 'machine:m1'], ['a device that does not take it', 'machine:m9']])('goes back to its place dropped on %s', (_, node) => {
    const { move, grabEnd } = start()
    grabEnd('c1', node === 'machine:m9' ? 'machine' : 'switch', grab)
    under(node)
    pointer('pointermove', 150, 108)
    expect(move.value!.over).toBeNull()
    pointer('pointerup', 150, 108)
    expect(dropped).not.toHaveBeenCalled()
    expect(move.value).toBeNull()
  })

  it('takes a click on the end, or a hand that trembles, for no move', () => {
    const { move, grabEnd } = start()
    under('switch:s1')
    grabEnd('c1', 'switch', grab)
    pointer('pointermove', 202, 131)
    expect(move.value).toBeNull()
    pointer('pointerup', 202, 131)
    expect(dropped).not.toHaveBeenCalled()
  })

  it('drops only the second cable when a second grab starts before the first lets go', () => {
    const { grabEnd } = start()
    under('switch:s1')
    grabEnd('c1', 'switch', grab)
    grabEnd('c2', 'switch', grab)
    pointer('pointermove', 195, 130)
    pointer('pointerup', 195, 130)
    expect(dropped).toHaveBeenCalledExactlyOnceWith({ cable: 'c2', end: 'switch', device: 's1', side: 'right' })
  })

  it('lets go when the browser takes the pointer away, or the drawing closes', () => {
    const { move, grabEnd } = start()
    under('switch:s1')
    grabEnd('c1', 'switch', grab)
    pointer('pointermove', 150, 108)
    pointer('pointercancel')
    expect(move.value).toBeNull()
    grabEnd('c1', 'switch', grab)
    scope.stop()
    pointer('pointermove', 150, 108)
    pointer('pointerup', 150, 108)
    expect(dropped).not.toHaveBeenCalled()
  })
})
