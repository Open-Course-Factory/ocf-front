<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A stopped persistent terminal: Resume starts it again (disk kept), Delete
 * removes it. A scenario run is worded as such: what is kept is the learner's
 * progress, not just a disk.
 *
 * `rebuild`: a scenario run whose terminal is gone but which is not over.
 * There is nothing to start again or delete — Resume builds a new machine at
 * the learner's step.
 */
-->

<template>
  <div class="session-paused-banner" role="status">
    <div class="paused-content">
      <component :is="rebuild ? CircleAlert : CirclePause" :size="20" class="paused-icon" aria-hidden="true" />
      <div class="paused-text">
        <strong>{{ t(rebuild ? 'pausedBanner.rebuildTitle' : scenario ? 'pausedBanner.scenarioTitle' : 'pausedBanner.title') }}</strong>
        <span>{{ t(rebuild ? 'pausedBanner.rebuildBody' : scenario ? 'pausedBanner.scenarioBody' : 'pausedBanner.body') }}</span>
      </div>
    </div>
    <div class="paused-actions">
      <button
        ref="resumeButton"
        class="btn-resume"
        :disabled="isResuming || isDeleting"
        @click="emit('resume')"
        :data-testid="rebuild ? 'rebuild-session-cta' : 'resume-session-cta'"
      >
        <Loader2 v-if="isResuming" :size="16" class="ocf-spin" aria-hidden="true" />
        <Play v-else :size="16" aria-hidden="true" />
        {{ isResuming
          ? t('pausedBanner.resuming')
          : t(rebuild ? 'pausedBanner.rebuild' : scenario ? 'pausedBanner.resumeScenario' : 'pausedBanner.resume') }}
      </button>
      <button
        v-if="!rebuild"
        class="btn-trash"
        :disabled="isResuming || isDeleting"
        @click="emit('delete')"
        data-testid="delete-session-cta"
      >
        <Trash2 :size="16" aria-hidden="true" />
        {{ t('pausedBanner.deleteButton') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { CircleAlert, CirclePause, Loader2, Play, Trash2 } from 'lucide-vue-next'
import { ref } from 'vue'
import { useTranslations } from '../../composables/useTranslations'

defineProps<{
  scenario?: boolean
  rebuild?: boolean
  isResuming: boolean
  isDeleting?: boolean
}>()

const emit = defineEmits<{
  resume: []
  delete: []
}>()

const resumeButton = ref<HTMLButtonElement | null>(null)

defineExpose({
  focusResume: () => resumeButton.value?.focus()
})

const { t } = useTranslations({
  en: {
    pausedBanner: {
      title: 'Session paused',
      body: "The container's disk is preserved, and a paused machine uses none of your quota. Resume to pick up where you left off — resuming needs free quota.",
      resume: 'Resume session',
      scenarioTitle: 'Lab paused',
      scenarioBody: 'Your progress and your machine are kept, and a paused machine uses none of your quota. Resume to continue the lab at the step you were on — resuming needs free quota.',
      resumeScenario: 'Resume the lab',
      resuming: 'Resuming…',
      deleteButton: 'Delete permanently',
      rebuildTitle: 'Environment lost',
      rebuildBody: 'This lab\'s machine no longer exists, but your progress is kept. Rebuilding prepares a fresh machine at the step you were on; files you created yourself are not restored.',
      rebuild: 'Rebuild and resume'
    }
  },
  fr: {
    pausedBanner: {
      title: 'Session en pause',
      body: 'Le disque du conteneur est conservé, et une machine en pause n\'utilise rien de votre quota. Reprenez où vous en étiez — la reprise demande du quota libre.',
      resume: 'Reprendre la session',
      scenarioTitle: 'Lab en pause',
      scenarioBody: 'Votre progression et votre machine sont conservées, et une machine en pause n\'utilise rien de votre quota. Reprenez pour continuer le lab à l\'étape où vous en étiez — la reprise demande du quota libre.',
      resumeScenario: 'Reprendre le lab',
      resuming: 'Reprise…',
      deleteButton: 'Supprimer définitivement',
      rebuildTitle: 'Environnement perdu',
      rebuildBody: 'La machine de ce lab n\'existe plus, mais votre progression est conservée. La reconstruction prépare une nouvelle machine à l\'étape où vous en étiez ; les fichiers que vous aviez créés ne sont pas restaurés.',
      rebuild: 'Reconstruire et reprendre'
    }
  }
})
</script>

<style scoped>
.session-paused-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-md);
  padding: var(--spacing-md) var(--spacing-lg);
  margin-bottom: var(--spacing-md);
  border: var(--border-width-medium) solid var(--color-warning);
  border-radius: var(--border-radius-md);
  background-color: var(--color-bg-secondary);
}

.paused-content {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  flex: 1;
  min-width: 0;
}

.paused-icon {
  color: var(--color-warning);
  flex-shrink: 0;
}

.paused-text {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.paused-text strong {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.paused-text span {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.paused-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  flex-shrink: 0;
}

.btn-resume,
.btn-trash {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  border: var(--border-width-medium) solid transparent;
  border-radius: var(--border-radius-md);
  cursor: pointer;
  white-space: nowrap;
  transition: all var(--transition-fast);
}

.btn-resume {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-white);
}

.btn-resume:hover:not(:disabled) {
  background-color: var(--color-primary-hover);
  border-color: var(--color-primary-hover);
}

.btn-trash {
  background-color: transparent;
  border-color: var(--color-danger);
  color: var(--color-danger);
}

.btn-trash:hover:not(:disabled) {
  background-color: var(--color-danger);
  color: var(--color-white);
}

.btn-resume:disabled,
.btn-trash:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .session-paused-banner {
    flex-direction: column;
    align-items: flex-start;
  }

  .paused-actions {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
