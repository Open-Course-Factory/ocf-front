<!--
  Filters side by side, one of them on, each with how many items it holds.
  Give every filter that exists, whatever the search: the chips never move.
-->
<template>
  <div class="labinux-filter-chips" role="group" :aria-label="label">
    <span v-if="showLabel" class="labinux-filter-chips-label" aria-hidden="true">{{ label }}</span>
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="option.value === modelValue"
      :data-testid="`filter-${option.value}`"
      @click="emit('update:modelValue', option.value)"
    >{{ option.label }} <small>{{ option.count }}</small></button>
  </div>
</template>

<script setup lang="ts">
export interface FilterOption {
  value: string
  label: string
  count: number
}

defineProps<{
  modelValue: string
  options: FilterOption[]
  /** What the filters sort by. */
  label: string
  showLabel?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<style scoped>
.labinux-filter-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
}

.labinux-filter-chips-label {
  flex-basis: 100%;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

button {
  min-height: 44px;
  padding: 0 14px;
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-pill);
  background: var(--color-bg-primary);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

button:hover {
  border-color: var(--color-primary);
}

button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

button[aria-pressed="true"] {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-white);
}

small {
  font-size: inherit;
  font-weight: var(--font-weight-normal);
}
</style>
