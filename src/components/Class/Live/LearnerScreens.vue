<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The learners' screens side by side ("Écrans"). They come in the list's order
 * until the trainer arranges them like the room, by dragging or with
 * Ctrl + Left / Right; that order is kept for the class in this browser.
 */
-->

<template>
  <div class="labinux-screens">
    <div
      v-for="row in orderedSessions"
      :key="row.userId"
      class="labinux-screen"
      :class="{ 'is-selected': row.userId === selectedId, 'is-help': row.state === 'help', 'is-dragged': draggingId === row.userId }"
      :data-learner-id="row.userId"
      :title="t('learnerScreens.arrange')"
      draggable="true"
      @keydown="onKeydown(row.userId, $event)"
      @dragstart="onDragStart(row.userId, $event)"
      @dragover.prevent
      @drop.prevent="onDrop(row.userId, $event)"
      @dragend="draggingId = null"
    >
      <button type="button" class="labinux-screen-head" :aria-pressed="row.userId === selectedId" @click="emit('pick', row.userId)">
        <strong>{{ row.name }}</strong>
        <StateLabel :tone="toneOf(row.state)" :over="isOver(row.state)">{{ stateWord(row.state) }}</StateLabel>
      </button>
      <SupervisionViewer v-if="row.terminalId" :key="row.terminalId" compact bare :session-id="row.terminalId" :learner-name="row.name" @expand="emit('pick', row.userId)" />
      <p v-else class="labinux-screen-off">{{ t('learnerScreens.off') }}</p>
      <small>{{ stepWord(row) }}</small>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, toRef } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import { useLearnerWords } from '../../../composables/useLearnerWords'
import { useWallOrder } from '../../../composables/useWallOrder'
import type { LiveRow } from '../../../composables/useClassLive'
import StateLabel from '../../Common/StateLabel.vue'
import SupervisionViewer from '../../Terminal/SupervisionViewer.vue'

const props = defineProps<{ groupId: string, rows: LiveRow[], selectedId: string | null }>()
const emit = defineEmits<{ pick: [userId: string] }>()

const { t } = useTranslations({
  en: { learnerScreens: { off: 'No screen to show', arrange: 'Drag it, or press Ctrl + Left / Right, to arrange the screens' } },
  fr: { learnerScreens: { off: 'Pas d\'écran à montrer', arrange: 'Glisser, ou appuyer sur Ctrl + Gauche / Droite, pour disposer les écrans' } }
})
const { stateWord, toneOf, isOver, stepWord } = useLearnerWords()

const { orderedSessions, draggingId, loadStoredOrder, moveBy, onDragStart, onDrop } =
  useWallOrder(toRef(props, 'groupId'), toRef(props, 'rows'), row => row.userId)
onMounted(loadStoredOrder)

function onKeydown(userId: string, event: KeyboardEvent) {
  if (!event.ctrlKey && !event.metaKey) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  moveBy(userId, event.key === 'ArrowRight' ? 1 : -1)
}
</script>

<style scoped>
.labinux-screens {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(250px, 100%), 1fr));
  gap: 12px;
}

.labinux-screen {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 2px solid var(--color-border-light);
  border-radius: 10px;
  background: var(--color-bg-primary);
  overflow: hidden;
}

.labinux-screen.is-help {
  border-color: var(--color-danger-border);
}

.labinux-screen.is-selected {
  border-color: var(--color-primary);
}

.labinux-screen.is-dragged {
  opacity: 0.5;
}

.labinux-screen-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
  min-height: 44px;
  padding: 8px 12px;
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
}

.labinux-screen-head:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.labinux-screen-head strong {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-screen-head .labinux-state {
  flex: none;
  width: auto;
  font-size: var(--font-size-xs);
}

.labinux-screen > .supervision-viewer {
  border: 0;
  border-radius: 0;
}

/* Every screen the same height: each shows the part its cursor is in. */
.labinux-screen > .supervision-viewer :deep(.supervision-viewer-wrapper) {
  flex: none;
  height: 160px;
}

.labinux-screen > .supervision-viewer:hover {
  transform: none;
}

.labinux-screen-off {
  display: grid;
  place-items: center;
  height: 160px;
  margin: 0;
  background: var(--terminal-bg);
  color: var(--terminal-fg);
  font-size: var(--font-size-sm);
}

.labinux-screen > small {
  padding: 6px 12px 8px;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}
</style>
