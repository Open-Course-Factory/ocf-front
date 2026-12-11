<template>
  <template v-if="step">
    <!-- Progressive hints, before the first: a pill, as the boards draw it. -->
    <div v-if="hasProgressiveHints && revealedHints.length === 0" class="hint-section">
      <button
        class="hint-toggle"
        data-testid="hint-reveal-next"
        :class="{ 'hint-nudge': hintNudgeActive }"
        :disabled="isRevealingHint"
        @click="$emit('reveal-next')"
      >
        <component :is="isRevealingHint ? Loader2 : Lightbulb" :size="16" :class="{ 'ocf-spin': isRevealingHint }" aria-hidden="true" />
        {{ isRevealingHint ? t('scenarioPanel.revealingHint') : revealLabel(1) }}
      </button>
      <!-- A class has a trainer who reads the count. A challenge's visitor
           has none; their result shows it. -->
      <p v-if="!isReviewing && audience === 'class'" class="hint-transparency-notice">{{ t('scenarioPanel.hintTransparency') }}</p>
    </div>

    <!-- Once one is shown: one box holds the count, the hints, the button
         for the next one, and who sees the count. -->
    <div v-else-if="hasProgressiveHints" class="hint-section ocf-hint-box">
      <span class="hint-counter">{{ t('scenarioPanel.hintsAvailable', { used: revealedHints.length, total: step.hints_total_count }) }}</span>

      <p v-for="hint in revealedHints" :key="hint.level" class="hint-item" data-testid="hint-item">
        <strong class="hint-level-label">{{ hintName(hint.level) }}.</strong>&nbsp;<span class="hint-content markdown-content" v-html="renderHintMarkdown(hint.content)"></span>
      </p>

      <button
        v-if="revealedHints.length < step.hints_total_count"
        class="hint-toggle"
        data-testid="hint-reveal-next"
        :class="{ 'hint-nudge': hintNudgeActive }"
        :disabled="isRevealingHint"
        @click="$emit('reveal-next')"
      >
        <Loader2 v-if="isRevealingHint" :size="16" class="ocf-spin" aria-hidden="true" />
        {{ isRevealingHint ? t('scenarioPanel.revealingHint') : revealLabel(revealedHints.length + 1) }}
      </button>

      <p v-if="!isReviewing && audience === 'class'" class="hint-transparency-notice">{{ t('scenarioPanel.hintTransparency') }}</p>
    </div>

    <!-- Legacy single hint (backward compat for old scenarios without progressive hints) -->
    <div v-else-if="step.hint" class="hint-section">
      <button class="hint-toggle" @click="$emit('toggle-hint')" :aria-expanded="showHint">
        <component :is="showHint ? EyeOff : Lightbulb" :size="16" aria-hidden="true" />
        {{ showHint ? t('scenarioPanel.hideHint') : t('scenarioPanel.showHint') }}
      </button>
      <div v-if="showHint" class="hint-content markdown-content" v-html="renderHintMarkdown(step.hint)"></div>
    </div>
  </template>
</template>

<script setup lang="ts">
import { EyeOff, Lightbulb, Loader2 } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { renderKillercodaMarkdown } from '../../utils/killercodaMarkdown'
import type { CurrentStepResponse } from '../../services/domain/scenario'
import type { ScenarioAudience } from './scenarioAudience'
import type { NamedMachine } from '../../utils/machineSections'

const props = withDefaults(defineProps<{
  step: CurrentStepResponse | null
  hasProgressiveHints: boolean
  revealedHints: Array<{ level: number; content: string }>
  isRevealingHint: boolean
  showHint: boolean
  hintNudgeActive: boolean
  isReviewing: boolean
  audience?: ScenarioAudience
  machines?: NamedMachine[]
}>(), { audience: 'class' })

defineEmits<{
  'reveal-next': []
  'toggle-hint': []
}>()

const { t } = useTranslations({
  en: {
    scenarioPanel: {
      hintTransparency: 'Your instructor can see how many hints you use.',
      hintsAvailable: 'Hints used: {used} of {total}',
      showAHint: 'Show a hint',
      hintLevel: 'Hint {level}',
      revealNextHint: 'Show Hint {level}',
      revealingHint: 'Loading...',
      showHint: 'Show Hint',
      hideHint: 'Hide Hint',
      smallHint: 'Small hint',
      bigHint: 'Big hint',
      solution: 'Solution',
      withCost: '{name} (+{seconds} s)'
    }
  },
  fr: {
    scenarioPanel: {
      hintTransparency: 'Votre formateur peut voir combien d\'indices vous utilisez.',
      hintsAvailable: 'Indices utilisés\u00a0: {used} sur {total}',
      showAHint: 'Afficher un indice',
      hintLevel: 'Indice {level}',
      revealNextHint: 'Révéler l\'indice {level}',
      revealingHint: 'Chargement...',
      showHint: 'Afficher l\'indice',
      hideHint: 'Masquer l\'indice',
      smallHint: 'Petit indice',
      bigHint: 'Gros indice',
      solution: 'Solution',
      withCost: '{name} (+{seconds}\u00a0s)'
    }
  }
})

// A public challenge's hints go a little help, a big help, then the solution,
// and each adds its seconds to the run's time (ocf-core:
// services.HintPenaltySeconds counts them). A deeper level is a solution too.
const CHALLENGE_HINTS = [
  { name: 'smallHint', seconds: 15 },
  { name: 'bigHint', seconds: 30 },
  { name: 'solution', seconds: 60 }
]
const challengeHint = (level: number) => CHALLENGE_HINTS[Math.min(Math.max(level, 1), CHALLENGE_HINTS.length) - 1]

function hintName(level: number): string {
  if (props.audience !== 'public') return t('scenarioPanel.hintLevel', { level })
  return t(`scenarioPanel.${challengeHint(level).name}`)
}

function revealLabel(level: number): string {
  if (props.audience === 'public') return t('scenarioPanel.withCost', { name: hintName(level), seconds: challengeHint(level).seconds })
  return level === 1 ? t('scenarioPanel.showAHint') : t('scenarioPanel.revealNextHint', { level })
}

function renderHintMarkdown(content: string): string {
  return renderKillercodaMarkdown(content, props.machines)
}
</script>

<style scoped>
.hint-section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

/* Once a hint is shown: the warning box of the boards. */
.ocf-hint-box {
  padding: 12px 14px;
  background: var(--color-warning-bg);
  border: var(--border-width-thin) solid var(--color-warning-border);
  border-radius: var(--border-radius-lg);
  color: var(--color-warning-text);
}

.hint-counter {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.hint-item {
  margin: 0;
  font-size: var(--font-size-control);
}

.hint-content :deep(p) {
  display: inline;
  margin: 0;
}

/* Before the first hint: the warning pill. */
.hint-toggle {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  min-height: 40px;
  padding: 0 16px;
  background: var(--color-warning-bg);
  border: var(--border-width-thin) solid var(--color-warning-border);
  border-radius: var(--border-radius-pill);
  color: var(--color-warning-text);
  font: inherit;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

/* In the box: the card colour, so it reads as a button on the yellow. */
.ocf-hint-box .hint-toggle {
  min-height: 36px;
  padding: 0 14px;
  background: var(--color-bg-primary);
  border-radius: var(--border-radius-md);
}

.hint-toggle:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.hint-toggle:disabled {
  opacity: 0.6;
  cursor: wait;
}

.hint-transparency-notice {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-warning-text);
}

.hint-section:not(.ocf-hint-box) .hint-transparency-notice {
  color: var(--color-text-muted);
}

/* The legacy single hint, once shown. */
.hint-section:not(.ocf-hint-box) > .hint-content {
  padding: 12px 14px;
  background: var(--color-warning-bg);
  border: var(--border-width-thin) solid var(--color-warning-border);
  border-radius: var(--border-radius-lg);
  font-size: var(--font-size-control);
  color: var(--color-warning-text);
}

/* After 90 s with no progress on a console step, the hint button pulses. */
.hint-toggle.hint-nudge {
  animation: hint-nudge-pulse 2.4s ease-in-out infinite;
}

@keyframes hint-nudge-pulse {
  0%, 100% { box-shadow: 0 0 0 0 var(--color-warning-light); }
  50% { box-shadow: 0 0 0 6px var(--color-warning-light); }
}
</style>
