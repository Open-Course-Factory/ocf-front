<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Why a lab cannot start, in one short line for a place too small for the
 * sentence (a poster): a lock and a few words, the whole sentence in its
 * tooltip and its accessible name. When there is something to do about it
 * (the plans), the line is its link.
 */
-->

<template>
  <!-- With something to do about it, the few words are the way to do it. -->
  <router-link v-if="action" :to="action.to" class="labinux-lab-refusal" :title="sentence" :aria-label="`${sentence} ${action.label}`" data-testid="lab-refusal">
    <Lock :size="14" aria-hidden="true" />{{ label }} ›
  </router-link>
  <span v-else class="labinux-lab-refusal" :title="sentence" :aria-label="sentence" data-testid="lab-refusal">
    <Lock :size="14" aria-hidden="true" />{{ label }}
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
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--color-warning-text);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  cursor: help;
}

a.labinux-lab-refusal {
  cursor: pointer;
}
</style>
