/**
 * Moving an end of a cable on a lab's drawing: taken by its handle, it follows
 * the pointer, and plugs into the nearest side of the device it is dropped on.
 * Dropped anywhere else, it goes back to its place: unplugging a cable is the
 * panel's, never a drop that missed.
 */
import { inject, onScopeDispose, provide, shallowRef, type InjectionKey, type ShallowRef } from 'vue'
import type { CableDrop } from '../utils/labNetwork'
import type { CableSide } from '../types/labNetwork'

type Point = { x: number, y: number }
export type CableEndKind = CableDrop['end']

export interface CableMove {
  cable: string
  end: CableEndKind
  /** Where the end is, on the drawing. */
  at: Point
  /** The device it would plug into, by its node's id, and its side; null over nothing that takes it. */
  over: { node: string, side: CableSide } | null
}

interface CableMoveOptions {
  /** A point of the page, on the drawing. */
  toDrawing(point: Point): Point
  /** Whether a device, by its node's id, takes this end of this cable. */
  takes(end: CableEndKind, node: string, cable: string): boolean
  dropped(drop: CableDrop): void
}

// Under this, the pointer clicked, it did not drag.
const DRAG_FROM_PX = 4

function nearestSide({ x, y }: Point, card: DOMRect): CableSide {
  const dx = (x - card.x) / card.width - 0.5
  const dy = (y - card.y) / card.height - 0.5
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right'
  return dy < 0 ? 'top' : 'bottom'
}

export function useCableMove({ toDrawing, takes, dropped }: CableMoveOptions) {
  const move = shallowRef<CableMove | null>(null)
  let letGo = () => {}

  function overAt(point: Point, cable: string, end: CableEndKind): CableMove['over'] {
    const node = document.elementsFromPoint(point.x, point.y).map(el => el.closest<HTMLElement>('.vue-flow__node')).find(Boolean)
    const id = node?.dataset.id
    return node && id && takes(end, id, cable) ? { node: id, side: nearestSide(point, node.getBoundingClientRect()) } : null
  }

  function grabEnd(cable: string, end: CableEndKind, from: Pick<PointerEvent, 'clientX' | 'clientY'>) {
    letGo()
    const listening = new AbortController()
    letGo = () => {
      listening.abort()
      move.value = null
    }
    const on = (type: 'pointermove' | 'pointerup' | 'pointercancel', listener: (event: PointerEvent) => void) =>
      window.addEventListener(type, listener, { signal: listening.signal })

    on('pointermove', event => {
      if (!move.value && Math.hypot(event.clientX - from.clientX, event.clientY - from.clientY) < DRAG_FROM_PX) return
      const point = { x: event.clientX, y: event.clientY }
      move.value = { cable, end, at: toDrawing(point), over: overAt(point, cable, end) }
    })
    on('pointerup', () => {
      const over = move.value?.over
      letGo()
      if (over) dropped({ cable, end, device: over.node.slice(over.node.indexOf(':') + 1), side: over.side })
    })
    on('pointercancel', () => letGo())
  }
  onScopeDispose(() => letGo())

  return { move, grabEnd, takes }
}

/** The move under way, for the drawing's cables and devices. */
type MovingCable = { move: ShallowRef<CableMove | null> } & Pick<ReturnType<typeof useCableMove>, 'grabEnd' | 'takes'>
const MOVING_CABLE: InjectionKey<MovingCable> = Symbol('moving cable')

export const provideMovingCable = (moving: MovingCable) => provide(MOVING_CABLE, moving)
/** undefined outside a drawing. */
export const useMovingCable = () => inject(MOVING_CABLE, undefined)
