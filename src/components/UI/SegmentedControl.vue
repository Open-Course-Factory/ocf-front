<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A small set of mutually exclusive choices shown side by side as pills (the
 * language, the theme). Every option keeps its place: only the pressed one
 * changes colour, so picking one never moves the others.
 */
-->

<template>
  <div class="ocf-segmented" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="ocf-segmented-option"
      :class="{ 'ocf-segmented-option--icon': option.icon && !option.text }"
      :aria-pressed="option.value === modelValue"
      :aria-label="option.text ? undefined : option.label"
      :title="option.label"
      @click="emit('update:modelValue', option.value)"
    >
      <component :is="option.icon" v-if="option.icon" :size="16" aria-hidden="true" />
      <template v-if="option.text">{{ option.text }}</template>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

export interface SegmentedOption {
  value: string
  /** The accessible name, also the tooltip. */
  label: string
  icon?: Component
  /** Visible text; without it the option is its icon alone. */
  text?: string
}

defineProps<{ modelValue: string; options: SegmentedOption[]; label: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<style scoped>
.ocf-segmented {
  display: inline-flex;
  padding: 3px;
  background: var(--color-bg-tertiary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-full);
}

.ocf-segmented-option {
  min-width: 44px;
  height: 34px;
  padding: 0 var(--spacing-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: var(--border-radius-full);
  background: transparent;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
  transition: background-color var(--transition-fast), color var(--transition-fast);
}

.ocf-segmented-option--icon {
  min-width: 40px;
}

.ocf-segmented-option:hover:not([aria-pressed="true"]) {
  color: var(--color-text-primary);
}

.ocf-segmented-option[aria-pressed="true"] {
  background: var(--color-primary);
  color: var(--color-white);
}

.ocf-segmented-option:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
</style>
