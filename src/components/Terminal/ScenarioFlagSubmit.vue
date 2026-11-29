<template>
  <div class="flag-section">
    <div class="flag-input-row">
      <input
        :value="modelValue"
        type="text"
        class="flag-input"
        data-testid="scenario-flag-input"
        :placeholder="t('scenarioPanel.flagPlaceholder')"
        :disabled="isSubmitting || !isActive"
        @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        @keyup.enter="$emit('submit')"
      />
      <button
        class="flag-submit-btn"
        data-testid="scenario-flag-submit"
        :disabled="!modelValue.trim() || isSubmitting || !isActive"
        @click="$emit('submit')"
      >
        <component :is="isSubmitting ? Loader2 : Send" :size="16" :class="{ 'ocf-spin': isSubmitting }" aria-hidden="true" />
        {{ isSubmitting ? t('scenarioPanel.submitting') : t('scenarioPanel.submitFlag') }}
      </button>
    </div>
    <p class="flag-hint">{{ t('scenarioPanel.flagHint') }}</p>
    <div v-if="result" class="flag-result" data-testid="scenario-flag-result" role="status" aria-live="polite" :class="{ correct: result.correct, incorrect: !result.correct }">
      <component :is="result.correct ? CircleCheck : CircleX" :size="16" aria-hidden="true" />
      <span>{{ result.correct ? t('scenarioPanel.flagCorrect') : t('scenarioPanel.flagIncorrect') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { CircleCheck, CircleX, Loader2, Send } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import type { SubmitFlagResponse } from '../../services/domain/scenario'

withDefaults(defineProps<{
  modelValue: string
  isActive: boolean
  isSubmitting: boolean
  result?: SubmitFlagResponse | null
}>(), {
  result: null
})

defineEmits<{
  'update:modelValue': [value: string]
  submit: []
}>()

const { t } = useTranslations({
  en: {
    scenarioPanel: {
      flagPlaceholder: 'Your answer...',
      // "Flag" is the platform's word, not the learner's. The calendar mission
      // asks for a weekday; a challenge step asks for a token found in the
      // terminal. The button serves both, so it names neither.
      submitFlag: 'Submit',
      submitting: 'Submitting...',
      // Not every answer is a token: a scenario can set its own, and some steps
      // ask for a word the learner works out rather than one they copy. The
      // step's own instructions say which — this must not contradict them.
      flagHint: 'Submit the answer this step asks for.',
      flagCorrect: 'Correct!',
      flagIncorrect: 'Not the right answer. Try again.'
    }
  },
  fr: {
    scenarioPanel: {
      flagPlaceholder: 'Votre réponse...',
      submitFlag: 'Soumettre',
      submitting: 'Envoi...',
      flagHint: "Soumettez la réponse demandée par cette étape.",
      flagCorrect: 'Correct !',
      flagIncorrect: 'Mauvaise réponse. Réessayez.'
    }
  }
})
</script>

<style scoped>
.flag-section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.flag-input-row {
  display: flex;
  gap: var(--spacing-sm);
}

.flag-hint {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: var(--line-height-relaxed);
}

.flag-input {
  flex: 1;
  min-width: 0;
  padding: var(--spacing-xs) var(--spacing-sm);
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-sm);
  /* Deliberately not monospace: the typeface is a hint about the answer's
     shape, and a token face on a step that wants "Tuesday" is a misleading
     one. The step's own instructions say what to type. */
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  transition: border-color var(--transition-fast);
}

.flag-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-primary);
}

.flag-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.flag-submit-btn {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-sm);
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  white-space: nowrap;
  transition: all var(--transition-fast);
}

.flag-submit-btn:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.flag-submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.flag-submit-btn:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.flag-result {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

.flag-result.correct {
  background: var(--color-success-bg);
  color: var(--color-success-text);
}

.flag-result.correct svg {
  color: var(--color-success);
}

.flag-result.incorrect {
  background: var(--color-danger-bg);
  color: var(--color-danger-text);
}

.flag-result.incorrect svg {
  color: var(--color-danger);
}
</style>
