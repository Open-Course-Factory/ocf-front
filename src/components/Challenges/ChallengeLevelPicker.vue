<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A two-level challenge's choice, on its intro board: discovery or expert,
 * each with its steps and minutes. The start button starts the chosen one.
 */
-->

<template>
  <fieldset class="ocf-challenge-levels" :disabled="disabled">
    <legend class="ocf-sr-only">{{ t('challengeLevelPicker.legend') }}</legend>
    <label v-for="info in levels" :key="info.level" class="ocf-challenge-level" data-testid="challenge-level">
      <input
        type="radio"
        class="ocf-sr-only"
        name="ocf-challenge-level"
        :value="info.level"
        :checked="info.level === modelValue"
        @change="emit('update:modelValue', info.level)"
      >
      <span class="ocf-challenge-level-name">{{ t(`challengeLevelPicker.${info.level}.name`) }}</span>
      <span class="ocf-challenge-level-text">{{ t(`challengeLevelPicker.${info.level}.text`) }}</span>
      <span class="ocf-challenge-level-meta">{{ t('challengeLevelPicker.meta', { steps: info.step_count, minutes: info.estimated_minutes }) }}</span>
    </label>
  </fieldset>
</template>

<script setup lang="ts">
import { useTranslations } from '../../composables/useTranslations'
import type { ChallengeLevel, ChallengeLevelInfo } from '../../services/domain/challenges/publicChallengeService'

defineProps<{ modelValue: ChallengeLevel; levels: ChallengeLevelInfo[]; disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [level: ChallengeLevel] }>()

const { t } = useTranslations({
  en: {
    challengeLevelPicker: {
      legend: 'Choose your level',
      meta: '{steps} steps · about {minutes} min',
      discovery: { name: 'Discovery', text: 'The lab is shorter and guides you at every step.' },
      expert: { name: 'Expert', text: 'The lab tells you less and adds steps.' }
    }
  },
  fr: {
    challengeLevelPicker: {
      legend: 'Choisissez votre niveau',
      meta: '{steps} étapes · environ {minutes} min',
      discovery: { name: 'Découverte', text: 'Le lab est plus court et vous guide à chaque étape.' },
      expert: { name: 'Expert', text: 'Le lab vous en dit moins et ajoute des étapes.' }
    }
  }
})
</script>

<style scoped>
/* Two choices side by side on the slate board, stacked on a phone. */
.ocf-challenge-levels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
  gap: 12px;
  max-width: 560px;
  margin: 0;
  padding: 0;
  border: 0;
}

.ocf-challenge-level {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 16px;
  border: 2px solid color-mix(in srgb, var(--color-billboard-text) 18%, transparent);
  border-radius: var(--border-radius-lg);
  background: color-mix(in srgb, var(--color-billboard-text) 6%, transparent);
  color: var(--color-billboard-muted);
  cursor: pointer;
}

.ocf-challenge-level:has(input:checked) {
  border-color: var(--color-billboard-accent);
  background: color-mix(in srgb, var(--color-billboard-accent) 10%, transparent);
}

.ocf-challenge-level:has(input:focus-visible) {
  outline: 3px solid var(--color-billboard-accent);
  outline-offset: 2px;
}

.ocf-challenge-levels:disabled .ocf-challenge-level { cursor: not-allowed; opacity: 0.7; }

.ocf-challenge-level-name {
  font-size: var(--font-size-lg);
  font-weight: 800;
  color: var(--color-billboard-text);
}

.ocf-challenge-level-text,
.ocf-challenge-level-meta {
  font-size: var(--font-size-control);
  line-height: 1.4;
}

.ocf-challenge-level-meta { font-weight: var(--font-weight-semibold); }
</style>
