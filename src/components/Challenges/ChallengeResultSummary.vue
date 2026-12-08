<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A challenge result in words: which challenge, the time, the steps, the
 * hints. Where the run ends, and where its shared link opens.
 */
-->

<template>
  <div class="ocf-challenge-result-summary">
    <span class="ocf-challenge-result-summary-kicker"><Check :size="16" aria-hidden="true" />{{ t('challengeResultSummary.kicker', { number, title }) }}<ChallengeLevelBadge v-if="level" :level="level" /></span>
    <h1 v-if="duration" class="ocf-challenge-result-summary-big">{{ t('challengeResultSummary.solvedIn') }} <span class="ocf-challenge-result-summary-time">{{ duration }}</span></h1>
    <h1 v-else class="ocf-challenge-result-summary-big">{{ t('challengeResultSummary.title') }}</h1>
    <p class="ocf-challenge-result-summary-stats">
      <span>{{ t('challengeResultSummary.stepsOf', { done: stepCount, total: stepCount }) }}</span>
      <template v-if="hintsUsed !== undefined">
        <span aria-hidden="true">•</span>
        <span>{{ t('challengeResultSummary.hintsUsed', hintsUsed) }}{{ penaltySeconds ? ` ${t('challengeResultSummary.penalty', { seconds: penaltySeconds })}` : '' }}</span>
      </template>
      <template v-if="duration">
        <span aria-hidden="true">•</span>
        <span class="ocf-challenge-result-summary-verified"><ShieldCheck :size="16" aria-hidden="true" />{{ t('challengeResultSummary.verified') }}</span>
      </template>
    </p>
    <p v-if="notTimed" class="ocf-challenge-result-summary-note">{{ t('challengeResultSummary.notTimed') }}</p>
  </div>
</template>

<script setup lang="ts">
import { Check, ShieldCheck } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import type { ChallengeLevel } from '../../services/domain/challenges/publicChallengeService'
import ChallengeLevelBadge from './ChallengeLevelBadge.vue'

withDefaults(defineProps<{
  number: number
  title: string
  stepCount: number
  /** The formatted time, when it counts. */
  duration?: string
  hintsUsed?: number
  /** What the hints added to the time, which already counts it. */
  penaltySeconds?: number
  /** ocf-core found a step too fast to trust the time. */
  notTimed?: boolean
  /** A two-level challenge's level; none for a one-level challenge. */
  level?: ChallengeLevel
}>(), { duration: undefined, hintsUsed: undefined, penaltySeconds: 0, notTimed: false, level: undefined })

const { t } = useTranslations({
  en: {
    challengeResultSummary: {
      title: 'Challenge solved!',
      kicker: 'Challenge #{number} done · {title}',
      solvedIn: 'Solved in',
      stepsOf: '{done} of {total} steps',
      hintsUsed: 'no hint used | 1 hint used | {n} hints used',
      penalty: '(+{seconds} s)',
      verified: 'Time verified by our servers',
      notTimed: 'Time not validated: a step was completed too fast to be credible.'
    }
  },
  fr: {
    challengeResultSummary: {
      title: 'Défi réussi !',
      kicker: 'Défi #{number} réussi · {title}',
      solvedIn: 'Réussi en',
      stepsOf: '{done} étapes sur {total}',
      hintsUsed: 'aucun indice utilisé | 1 indice utilisé | {n} indices utilisés',
      penalty: '(+{seconds} s)',
      verified: 'Temps vérifié par nos serveurs',
      notTimed: 'Temps non validé : une étape a été réussie trop vite pour être crédible.'
    }
  }
})
</script>

<style scoped>
.ocf-challenge-result-summary {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ocf-challenge-result-summary-kicker {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: 6px 12px;
  border-radius: var(--border-radius-pill);
  background: var(--color-success-bg);
  color: var(--color-success-text);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-bold);
}

.ocf-challenge-result-summary-big {
  margin: 0;
  font-size: var(--font-size-display-lg);
  line-height: 1.02;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--color-text-primary);
}

.ocf-challenge-result-summary-time {
  color: var(--color-link);
  white-space: nowrap;
}

.ocf-challenge-result-summary-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin: 0;
  font-size: var(--font-size-md);
  color: var(--color-text-muted);
}

.ocf-challenge-result-summary-verified {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-success-text);
  font-weight: var(--font-weight-semibold);
}

.ocf-challenge-result-summary-note {
  margin: 0;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

/* A phone: the stats one per line, without the bullets a wrap leaves. */
@media (max-width: 600px) {
  .ocf-challenge-result-summary-stats {
    flex-direction: column;
    gap: 6px;
  }

  .ocf-challenge-result-summary-stats > [aria-hidden] {
    display: none;
  }
}
</style>
