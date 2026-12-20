<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Why a lab cannot start, in one short line for a place too small for the
 * sentence (a poster): a lock and a few words, the whole sentence in its
 * tooltip and its accessible name, and what to do about it beside it.
 */
-->

<template>
  <span class="labinux-lab-refusal">
    <span class="labinux-lab-refusal-label" :title="sentence" :aria-label="sentence" data-testid="lab-refusal">
      <Lock :size="14" aria-hidden="true" />{{ label }}
    </span>
    <router-link v-if="action" :to="action.to" data-testid="welcome-poster-action">{{ action.label }}</router-link>
  </span>
</template>

<script setup lang="ts">
import { Lock } from 'lucide-vue-next'
import type { LabAction } from '../../composables/useLabAvailability'

defineProps<{
  label: string
  /** The whole reason and its hint. */
  sentence: string
  action?: LabAction | null
}>()
</script>

<style scoped>
.labinux-lab-refusal {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
}

.labinux-lab-refusal-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--color-warning-text);
  font-weight: var(--font-weight-semibold);
  cursor: help;
}
</style>
