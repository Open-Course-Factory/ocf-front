<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A challenge result drawn as its share card: the picture a shared link
 * previews, shown where the run ends and where its shared link opens.
 */
-->

<template>
  <figure class="ocf-challenge-result-card">
    <span class="ocf-challenge-result-card-disc" aria-hidden="true"></span>
    <span class="ocf-challenge-result-card-brand"><InstanceBrand /></span>
    <span class="ocf-challenge-result-card-line">
      <template v-if="duration">{{ t('challengeResultCard.timed') }} <span class="ocf-challenge-result-card-accent">{{ duration }}</span>. {{ t('challengeResultCard.ask') }}</template>
      <template v-else>{{ t('challengeResultCard.untimed') }} {{ t('challengeResultCard.ask') }}</template>
    </span>
    <span class="ocf-challenge-result-card-cta">{{ t(level === 'expert' ? 'challengeResultCard.ctaExpert' : 'challengeResultCard.cta', { number }) }}</span>
    <!-- The words the card shows, read out with it. -->
    <figcaption v-if="caption" class="ocf-sr-only" data-testid="challenge-result-line">{{ caption }}</figcaption>
  </figure>
</template>

<script setup lang="ts">
import { useTranslations } from '../../composables/useTranslations'
import InstanceBrand from '../Common/InstanceBrand.vue'
import type { ChallengeLevel } from '../../services/domain/challenges/publicChallengeService'

withDefaults(defineProps<{
  number: number
  /** The formatted time, when it counts; without it the card says "solved". */
  duration?: string
  caption?: string
  /** Expert is named on the card; discovery, the usual level, is not. */
  level?: ChallengeLevel
}>(), { duration: undefined, caption: undefined, level: undefined })

const { t } = useTranslations({
  en: {
    challengeResultCard: {
      timed: 'I solved the challenge in',
      untimed: 'I solved the challenge.',
      ask: 'Your turn?',
      cta: 'Challenge #{number} · no account, in your browser',
      ctaExpert: 'Challenge #{number} · Expert level · no account, in your browser'
    }
  },
  fr: {
    challengeResultCard: {
      timed: 'J\'ai réussi le défi en',
      untimed: 'J\'ai réussi le défi.',
      ask: 'Et vous ?',
      cta: 'Défi #{number} · sans compte, dans votre navigateur',
      ctaExpert: 'Défi #{number} · niveau Expert · sans compte, dans votre navigateur'
    }
  }
})
</script>

<style scoped>
/* A link image's proportions, the billboard's colours. */
.ocf-challenge-result-card {
  position: relative;
  margin: 0;
  aspect-ratio: 1200 / 630;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 26px 28px;
  overflow: hidden;
  border-radius: 16px;
  background: var(--color-billboard-bg);
  box-shadow: 0 25px 50px rgba(15, 23, 42, 0.25);
}

.ocf-challenge-result-card > * { position: relative; }

/* The disc stays in the corner, clear of the line: at this card's width
   (about 530 px) the board's 340 px disc reached under the time. */
.ocf-challenge-result-card > .ocf-challenge-result-card-disc {
  position: absolute;
  right: -90px;
  top: -120px;
  width: 240px;
  height: 240px;
  border-radius: var(--border-radius-full);
  background: var(--gradient-brand);
}

.ocf-challenge-result-card-brand {
  align-self: flex-start;
  display: flex;
  padding: 6px 10px;
  border-radius: var(--border-radius-lg);
  background: #ffffff;
  color: #0f172a;
  font-weight: var(--font-weight-bold);
}

/* The card is the same picture in both themes, and always dark: the light
   logo on its white chip, never the dark-theme one shown elsewhere. */
.ocf-challenge-result-card-brand :deep(.instance-default--dark) {
  display: none;
}

.ocf-challenge-result-card-brand :deep(.instance-default--light) {
  display: block;
}

.ocf-challenge-result-card-line {
  max-width: 85%;
  font-size: 38px;
  line-height: 1.08;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-billboard-text);
}

.ocf-challenge-result-card-accent {
  color: var(--color-billboard-accent);
  white-space: nowrap;
}

.ocf-challenge-result-card-cta {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-billboard-muted);
}

/* In a narrow frame that declares itself a container (the result page's
   side column), everything scales with the card's width. */
@container (max-width: 520px) {
  .ocf-challenge-result-card {
    padding: 5cqw 5.5cqw;
    border-radius: 3cqw;
  }

  .ocf-challenge-result-card > .ocf-challenge-result-card-disc {
    right: -17cqw;
    top: -23cqw;
    width: 46cqw;
    height: 46cqw;
  }

  .ocf-challenge-result-card-line {
    font-size: 7.2cqw;
  }

  .ocf-challenge-result-card-cta {
    font-size: 3.1cqw;
  }
}

/* The card keeps a link image's proportions on a phone: its line shrinks with it. */
@media (max-width: 600px) {
  .ocf-challenge-result-card {
    padding: 18px 20px;
  }

  .ocf-challenge-result-card-line {
    font-size: clamp(20px, 6.5vw, 38px);
  }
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
