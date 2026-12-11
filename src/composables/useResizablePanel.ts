/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Resizable side panel logic: the editors' tree, a lab run's instructions and
 * its network. A panel on the right is dragged by its left edge (the default),
 * one on the left by its right edge (`edge: 'right'`).
 *
 * Usage:
 *
 *   const { panelWidth, isResizing, startResize } = useResizablePanel({
 *     storageKey: 'scenarioEditor_treePanelWidth'
 *   })
 *
 *   <div :style="{ width: panelWidth + 'px' }">
 *     <div class="resize-handle" @mousedown="startResize" :class="{ resizing: isResizing }" />
 *   </div>
 *
 * The composable installs document-level mousemove/mouseup listeners on mount
 * and tears them down on unmount, so callers don't need to wire that up.
 */

import { ref, onMounted, onUnmounted } from 'vue'

interface UseResizablePanelOptions {
  // localStorage key used to persist the width across reloads.
  storageKey: string
  // Default width when nothing is in storage.
  defaultWidth?: number
  // Min/max bounds enforced during drag and when reading from storage.
  minWidth?: number
  maxWidth?: number
  // The edge the handle sits on: 'left' for a panel on the right of the page
  // (the default), 'right' for a panel on its left.
  edge?: 'left' | 'right'
}

export function useResizablePanel(options: UseResizablePanelOptions) {
  const minWidth = options.minWidth ?? 200
  const maxWidth = options.maxWidth ?? 600
  const defaultWidth = options.defaultWidth ?? 280

  const panelWidth = ref(defaultWidth)
  const isResizing = ref(false)
  const resizeStartX = ref(0)
  const resizeStartWidth = ref(0)

  function loadPanelWidth() {
    const saved = localStorage.getItem(options.storageKey)
    if (saved) {
      const width = parseInt(saved)
      if (width >= minWidth && width <= maxWidth) {
        panelWidth.value = width
      }
    }
  }

  // shownWidth: what the panel measures, for a page that may give it less
  // than it asks for. The drag starts from there, not from the width asked.
  function startResize(event: MouseEvent, shownWidth?: number) {
    isResizing.value = true
    resizeStartX.value = event.clientX
    resizeStartWidth.value = shownWidth || panelWidth.value
    // An embedded desktop's iframe would take the drag over (DesktopSlot.vue).
    document.body.classList.add('ocf-panel-resizing')
    event.preventDefault()
  }

  function handleResize(event: MouseEvent) {
    if (!isResizing.value) return

    // Dragging the edge away from the panel grows it; a cursor past a
    // bound leaves the panel at that bound.
    const deltaX = event.clientX - resizeStartX.value
    const newWidth = resizeStartWidth.value + (options.edge === 'right' ? deltaX : -deltaX)
    panelWidth.value = Math.min(maxWidth, Math.max(minWidth, newWidth))
  }

  function stopResize() {
    if (isResizing.value) {
      isResizing.value = false
      document.body.classList.remove('ocf-panel-resizing')
      localStorage.setItem(options.storageKey, panelWidth.value.toString())
    }
  }

  // Keyboard-driven resize (a11y): adjust width by `delta` px, clamped to the
  // bounds, and persist immediately. Used by the focused resize handle's
  // arrow-key handlers.
  function resizeBy(delta: number) {
    const newWidth = panelWidth.value + delta
    if (newWidth >= minWidth && newWidth <= maxWidth) {
      panelWidth.value = newWidth
      localStorage.setItem(options.storageKey, panelWidth.value.toString())
    }
  }

  // Read now rather than on mount: a panel drawn at the default first would
  // animate to the saved width on every page load.
  loadPanelWidth()

  onMounted(() => {
    document.addEventListener('mousemove', handleResize)
    document.addEventListener('mouseup', stopResize)
  })

  onUnmounted(() => {
    document.removeEventListener('mousemove', handleResize)
    document.removeEventListener('mouseup', stopResize)
  })

  return {
    panelWidth,
    isResizing,
    startResize,
    resizeBy,
    loadPanelWidth
  }
}
