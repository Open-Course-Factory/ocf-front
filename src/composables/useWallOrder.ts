/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.

 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.

 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */

/**
 * Per-group ordering for the live-session wall: the trainer drags tiles to arrange
 * them, and the order is remembered per group in localStorage.
 *
 * Persistence uses a self-describing, validated envelope `{ v: 1, order: string[] }`
 * so a stale / foreign / corrupted value under the key is ignored (fall back to
 * server order) instead of flowing into rendering and blanking the wall. A legacy
 * bare-array value written by older builds is still honored on read and upgraded to
 * the envelope on the next persist.
 */

import { ref, computed, type Ref } from 'vue'

interface Identified {
  session_id: string
}

const ENVELOPE_VERSION = 1

function storageKeyFor(groupId: string): string {
  return `ocf-live-wall-order-${groupId}`
}

// Read the stored order, understanding both the v1 envelope and a legacy bare
// array. Any other shape (or unreadable/invalid JSON) yields an empty order.
function readStoredOrder(key: string): string[] {
  let raw: string | null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return []
  }
  if (raw === null) return []

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }

  if (Array.isArray(parsed)) return parsed as string[]
  if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { order?: unknown }).order)) {
    return (parsed as { order: string[] }).order
  }
  return []
}

function writeStoredOrder(key: string, order: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify({ v: ENVELOPE_VERSION, order }))
  } catch {
    /* storage unavailable — order stays in-memory for the session */
  }
}

/** `keyOf` names a tile in the stored order: a session by default, a learner on the class wall. */
export function useWallOrder<T>(
  groupId: Ref<string>,
  liveSessions?: Ref<T[]>,
  keyOf: (tile: T) => string = tile => (tile as Identified).session_id
) {
  const wallOrder = ref<string[]>([])
  const draggingId = ref<string | null>(null)
  const storageKey = computed(() => storageKeyFor(groupId.value))

  // The single ordering primitive: stored order first (deduped, skipping ids no
  // longer live), then any remaining sessions in server order.
  function applyStoredOrder(list: T[], order: string[]): T[] {
    const byId = new Map(list.map(s => [keyOf(s), s]))
    const ordered: T[] = []
    const seen = new Set<string>()
    for (const id of order) {
      const s = byId.get(id)
      if (s && !seen.has(id)) {
        ordered.push(s)
        seen.add(id)
      }
    }
    for (const s of list) {
      if (!seen.has(keyOf(s))) {
        ordered.push(s)
        seen.add(keyOf(s))
      }
    }
    return ordered
  }

  const orderedSessions = computed<T[]>(() =>
    liveSessions ? applyStoredOrder(liveSessions.value, wallOrder.value) : []
  )

  function loadStoredOrder() {
    wallOrder.value = readStoredOrder(storageKey.value)
  }

  function persist(order: string[]) {
    wallOrder.value = order
    writeStoredOrder(storageKey.value, order)
  }

  function onDragStart(tileId: string, event: DragEvent) {
    draggingId.value = tileId
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', tileId)
    }
  }

  // The single reordering primitive, shared by drag & drop and by the keyboard
  // alternative. Returns whether the wall actually changed.
  function moveTo(tileId: string, to: number): boolean {
    const ids = orderedSessions.value.map(keyOf)
    const from = ids.indexOf(tileId)
    if (from === -1 || to < 0 || to >= ids.length || to === from) return false
    ids.splice(from, 1)
    ids.splice(to, 0, tileId)
    persist(ids)
    return true
  }

  /**
   * Shift a tile `delta` places. Clamped rather than wrapping: pushing the first
   * tile further left does nothing, which is what a trainer nudging tiles with the
   * keyboard expects.
   */
  function moveBy(tileId: string, delta: number): boolean {
    const from = orderedSessions.value.findIndex(s => keyOf(s) === tileId)
    if (from === -1) return false
    return moveTo(tileId, from + delta)
  }

  function onDrop(targetId: string, event: DragEvent) {
    const sourceId = draggingId.value || event.dataTransfer?.getData('text/plain') || ''
    draggingId.value = null
    if (!sourceId || sourceId === targetId) return

    const to = orderedSessions.value.findIndex(s => keyOf(s) === targetId)
    if (to !== -1) moveTo(sourceId, to)
  }

  return {
    wallOrder,
    draggingId,
    orderedSessions,
    applyStoredOrder,
    loadStoredOrder,
    persist,
    moveTo,
    moveBy,
    onDragStart,
    onDrop
  }
}
