<!--
  A lab's equipment column, on a run and in the editor: the list first, the
  drawing as its second view, folded away to a rail or enlarged on request.
  The page brings the list, the drawing and the line under them through the
  slots, and lays out its columns from `view`.
-->
<template>
  <aside class="ocf-lab-map">
    <div class="ocf-lab-map-bar">
      <button
        type="button"
        class="btn btn-sm btn-outline-secondary"
        :aria-expanded="view !== 'folded'"
        :title="t(view === 'folded' ? 'labRun.showMap' : 'labRun.hideMap')"
        :aria-label="t(view === 'folded' ? 'labRun.showMap' : 'labRun.hideMap')"
        data-testid="lab-run-map-fold"
        @click="view = view === 'folded' ? 'normal' : 'folded'"
      >
        <i :class="view === 'folded' ? 'fas fa-chevron-right' : 'fas fa-chevron-left'" aria-hidden="true"></i>
      </button>
      <button
        v-if="view !== 'folded'"
        type="button"
        class="btn btn-sm btn-outline-secondary"
        :aria-pressed="view === 'wide'"
        :title="t('labRun.enlargeMap')"
        :aria-label="t('labRun.enlargeMap')"
        data-testid="lab-run-map-enlarge"
        @click="view = view === 'wide' ? 'normal' : 'wide'"
      >
        <i :class="view === 'wide' ? 'fas fa-compress' : 'fas fa-expand'" aria-hidden="true"></i>
      </button>
    </div>
    <template v-if="view !== 'folded'">
      <TabStrip v-model="tab" :tabs="tabs" :aria-label="t('labEquipment.title')" />
      <slot v-if="tab === 'map-list'" name="list" />
      <slot v-else name="drawing" />
      <slot name="footer" />
    </template>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import TabStrip from '../Common/TabStrip.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'

export type LabMapView = 'normal' | 'folded' | 'wide'

const view = defineModel<LabMapView>('view', { required: true })

const { t } = useLabNetworkI18n()

const tab = ref('map-list')
// The drawing keeps its parts at full size: it gets the wide column; the list
// gives it back to the page.
watch(tab, next => { view.value = next === 'map-drawing' ? 'wide' : 'normal' })
const tabs = computed(() => [
  { key: 'map-list', label: t('labEquipment.list') },
  { key: 'map-drawing', label: t('labEquipment.drawing') }
])
</script>

<style scoped>
.ocf-lab-map {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  overflow: hidden;
}

.ocf-lab-map-bar {
  display: flex;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs);
}

/* The list or the drawing: the whole column. */
.ocf-lab-map > :deep(.ocf-lab-canvas),
.ocf-lab-map > :deep(.ocf-equipment) {
  flex: 1;
}
</style>
