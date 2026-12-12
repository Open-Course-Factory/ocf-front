<!--
  The gutter a side panel is dragged by: a 12 px strip with a short bar that
  lengthens under the cursor. The page owns the width (useResizablePanel); the
  handle only starts the drag. Hidden on tablets and phones, too narrow to drag.
-->
<template>
  <div class="labinux-panel-resize-handle" :class="{ 'is-resizing': resizing }" aria-hidden="true" @mousedown.prevent="emit('start', $event)">
    <div class="labinux-panel-resize-bar"></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ resizing: boolean }>()
const emit = defineEmits<{ start: [event: MouseEvent] }>()
</script>

<style scoped>
.labinux-panel-resize-handle {
  width: 12px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: col-resize;
  transition: background-color var(--transition-fast);
}

.labinux-panel-resize-handle:hover,
.labinux-panel-resize-handle.is-resizing {
  background-color: var(--color-primary-light);
}

.labinux-panel-resize-bar {
  width: 3px;
  height: 40px;
  border-radius: var(--border-radius-full);
  background: var(--color-border-light);
  transition: background-color var(--transition-fast), height var(--transition-fast);
}

.labinux-panel-resize-handle:hover .labinux-panel-resize-bar,
.labinux-panel-resize-handle.is-resizing .labinux-panel-resize-bar {
  background-color: var(--color-primary);
  height: 56px;
}

@media (max-width: 768px) {
  .labinux-panel-resize-handle {
    display: none;
  }
}
</style>
