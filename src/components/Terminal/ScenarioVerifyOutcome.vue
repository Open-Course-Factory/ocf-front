<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * What the last check of a step found, under the step's text: "Not yet." and
 * the verify script's own words, or the step passed.
 */
-->

<template>
  <div
    ref="rootRef"
    class="ocf-verify-outcome"
    :class="result.passed ? 'passed' : 'failed'"
    data-testid="scenario-verify-result"
    role="status"
    aria-live="polite"
  >
    <component :is="result.passed ? CircleCheck : CircleX" :size="16" aria-hidden="true" />
    <span class="ocf-verify-outcome-text">
      <strong>{{ result.passed ? t('verifyOutcome.passed') : t('verifyOutcome.failed') }}</strong>
      <span v-if="result.output" class="ocf-verify-outcome-output" data-testid="scenario-verify-output">{{ result.output }}</span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { CircleCheck, CircleX } from 'lucide-vue-next'
import { ref, watch, onMounted } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import type { VerifyStepResponse } from '../../services/domain/scenario'

const props = defineProps<{ result: VerifyStepResponse }>()

// It sits under the step's text, often below where the learner scrolled:
// each check's outcome comes into view, on a phone as in a long step.
const rootRef = ref<HTMLElement | null>(null)
const showOutcome = () => rootRef.value?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
onMounted(showOutcome)
watch(() => props.result, showOutcome, { flush: 'post' })

const { t } = useTranslations({
  en: { verifyOutcome: { passed: 'Step validated.', failed: 'Not yet.' } },
  fr: { verifyOutcome: { passed: 'Étape validée.', failed: 'Pas encore.' } }
})
</script>

<style scoped>
.ocf-verify-outcome {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-danger-border);
  border-radius: var(--border-radius-lg);
  font-size: var(--font-size-control);
  color: var(--color-danger-text);
}

.ocf-verify-outcome.passed {
  border-color: var(--color-success-border);
  color: var(--color-success-text);
}

.ocf-verify-outcome svg {
  flex: 0 0 auto;
  margin-top: 2px;
  font-size: 18px;
}

.ocf-verify-outcome-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

/* A verify script's output keeps its lines. */
.ocf-verify-outcome-output {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
