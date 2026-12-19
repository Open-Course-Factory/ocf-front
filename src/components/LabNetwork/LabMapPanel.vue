<!--
  A lab's equipment column, on a run and in the editor: the list first, the
  drawing as its second view, folded away to a rail or sized by dragging its
  right edge, as a lab's instructions are by their left one. The page brings
  the list, the drawing and the line under them through the slots; the column
  carries its own width, so the page gives it an `auto` track, and shrinks in a
  track that may give it less.
-->
<template>
  <div class="labinux-lab-map-column" :class="{ 'is-open': !folded, 'is-resizing': isResizing }">
    <aside ref="panel" class="labinux-lab-map" :style="folded ? undefined : { width: `${width}px` }">
      <div class="labinux-lab-map-bar">
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary"
          :aria-expanded="!folded"
          :title="t(folded ? 'labRun.showMap' : 'labRun.hideMap')"
          :aria-label="t(folded ? 'labRun.showMap' : 'labRun.hideMap')"
          data-testid="lab-run-map-fold"
          @click="folded = !folded"
        >
          <component :is="folded ? ChevronRight : ChevronLeft" :size="16" aria-hidden="true" />
        </button>
        <TabStrip v-if="!folded" v-model="tab" :tabs="tabs" :aria-label="t('labEquipment.title')" />
      </div>
      <template v-if="!folded">
        <slot v-if="tab === 'map-list'" name="list" />
        <slot v-else name="drawing" />
        <slot name="footer" />
      </template>
    </aside>
    <PanelResizeHandle v-if="!folded" :resizing="isResizing" @start="startResize" />
  </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import TabStrip from '../Common/TabStrip.vue'
import PanelResizeHandle from '../Common/PanelResizeHandle.vue'
import { useResizablePanel } from '../../composables/useResizablePanel'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'

const folded = defineModel<boolean>('folded', { required: true })

const { t } = useLabNetworkI18n()

const panel = ref<HTMLElement | null>(null)
const tab = ref('map-list')
const tabs = computed(() => [
  { key: 'map-list', label: t('labEquipment.list') },
  { key: 'map-drawing', label: t('labEquipment.drawing') }
])

// Half the screen at most, so the columns beside it keep their room. The
// list and the drawing each keep their own width: the drawing needs room to
// draw its parts at a readable size, the list gives it back to the page.
const MIN_WIDTH = 200
const MAX_WIDTH = Math.max(MIN_WIDTH, Math.round(window.innerWidth / 2))
const widthOf = (storageKey: string, defaultWidth: number) => useResizablePanel({
  storageKey, edge: 'right', minWidth: MIN_WIDTH, maxWidth: MAX_WIDTH,
  defaultWidth: Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, defaultWidth))
})
const listWidth = widthOf('lab-map-width', Math.round(window.innerWidth * 0.24))
const drawingWidth = widthOf('lab-map-drawing-width', MAX_WIDTH)
const shown = computed(() => tab.value === 'map-drawing' ? drawingWidth : listWidth)
const width = computed(() => shown.value.panelWidth.value)
const isResizing = computed(() => shown.value.isResizing.value)
const startResize = (event: MouseEvent) => shown.value.startResize(event, panel.value?.offsetWidth)
</script>

<style scoped>
.labinux-lab-map-column {
  display: flex;
  min-height: 0;
}

.labinux-lab-map-column.is-open {
  /* Open, its handle is the gutter, as the instructions' handle is: the
     page's column gap would leave a strip between handle and terminal. */
  margin-right: calc(-1 * var(--spacing-sm));
}

.labinux-lab-map-column.is-resizing {
  user-select: none;
}

.labinux-lab-map {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  overflow: hidden;
}

/* One line for the fold button and the tabs, which share its rule. */
.labinux-lab-map-bar {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.labinux-lab-map-bar > .btn {
  margin: var(--spacing-xs);
}

.labinux-lab-map-column.is-open .labinux-lab-map-bar {
  border-bottom: 2px solid var(--color-border);
}

.labinux-lab-map-bar > :deep(.tab-strip) {
  align-self: flex-end;
  border-bottom: none;
}

/* The list or the drawing: the whole column. */
.labinux-lab-map > :deep(.labinux-lab-canvas),
.labinux-lab-map > :deep(.labinux-equipment) {
  flex: 1;
}
</style>
