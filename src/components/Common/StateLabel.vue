<!-- The state of one item of a list: a dot and a word. `over` hollows the dot,
     so what is finished is told apart without the colour. -->
<template>
  <span class="labinux-state" :class="[`is-${tone}`, { 'is-over': over }]"><slot /></span>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'success' | 'warning' | 'danger' | 'muted', over?: boolean }>(), { tone: 'muted' })
</script>

<style scoped>
.labinux-state {
  display: inline-flex;
  align-items: baseline;
  gap: var(--spacing-sm);
  width: 160px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.labinux-state::before {
  content: '';
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentcolor;
}

.labinux-state.is-over::before {
  background: none;
  box-shadow: inset 0 0 0 2px currentcolor;
}

.labinux-state.is-success {
  color: var(--color-success-text);
}

.labinux-state.is-warning {
  color: var(--color-warning-text);
}

.labinux-state.is-danger {
  color: var(--color-danger-text);
}
</style>
