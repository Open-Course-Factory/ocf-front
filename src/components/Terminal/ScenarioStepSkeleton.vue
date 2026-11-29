<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Stands in for a scenario step while it loads, in the shape of the kind of
 * step that is coming, so the panel does not change shape when it arrives.
 */
-->

<template>
  <!-- The step waits in the shape it will have: its header band, then its
       lines, as the design boards draw a booting challenge. -->
  <div class="ocf-step-skeleton" :class="`ocf-step-skeleton--${kind}`" data-testid="scenario-step-skeleton" :data-step-type="kind" aria-busy="true">
    <span class="ocf-sr-only" role="status">{{ label }}</span>
    <div class="ocf-step-skeleton__header" aria-hidden="true">
      <span class="ocf-step-skeleton__tile"></span>
      <span class="ocf-step-skeleton__bar" style="width: 220px; height: 16px"></span>
    </div>
    <div class="ocf-step-skeleton__body" aria-hidden="true">
      <span class="ocf-step-skeleton__bar" style="width: 92%"></span>
      <span class="ocf-step-skeleton__bar" style="width: 80%"></span>
      <template v-if="kind === 'questions'">
        <span v-for="w in OPTIONS" :key="w" class="ocf-step-skeleton__bar ocf-step-skeleton__block" :style="{ width: w, height: '48px' }"></span>
      </template>
      <span v-else-if="kind === 'terminal'" class="ocf-step-skeleton__bar ocf-step-skeleton__block" style="width: 86%; height: 34px"></span>
      <span class="ocf-step-skeleton__bar" style="width: 64%"></span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'

// The step's type as the backend sends it; empty or unknown is a terminal step,
// and no type at all (the very first load) is plain text.
const props = defineProps<{ stepType?: string | null }>()

const kind = computed(() => {
  if (props.stepType == null) return 'text'
  if (props.stepType === 'quiz' || props.stepType === 'survey') return 'questions'
  if (props.stepType === 'info') return 'info'
  return 'terminal'
})

// Widths are unique: they key the loop.
const OPTIONS = ['100%', '99%', '98%', '97%']

const { t } = useTranslations({
  en: { stepSkeleton: { loading: 'Loading the step...' } },
  fr: { stepSkeleton: { loading: 'Chargement de l\'étape...' } }
})
const label = computed(() => t('stepSkeleton.loading'))
</script>

<style scoped>
.ocf-step-skeleton {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.ocf-step-skeleton__header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 22px;
  background: var(--color-bg-sunken);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-step-skeleton__tile {
  width: 34px;
  height: 34px;
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-tertiary);
}

.ocf-step-skeleton__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 22px;
}

.ocf-step-skeleton__bar {
  display: block;
  height: 12px;
  border-radius: var(--border-radius-sm);
  background: var(--color-bg-tertiary);
}

.ocf-step-skeleton__block {
  border-radius: var(--border-radius-md);
}

.ocf-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
</style>
