<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A challenge at full size, as the home board and the intro board draw it:
 * the kicker, the title and its time, the hook, then what the page puts
 * there (its actions, a status line), the machines' availability, and a
 * terminal window on the right. The whole block can be its own link.
 */
-->

<template>
  <!-- With a theme picture, it fills the board: the disc and the drawn
       terminal step aside, keeping their room so nothing moves. -->
  <component
    :is="tag"
    class="ocf-challenge-billboard"
    :class="{ 'ocf-challenge-billboard--themed': themeUrl }"
    :style="themeUrl ? { '--challenge-theme': `url('${themeUrl}')` } : undefined"
    :to="to"
  >
    <span class="ocf-challenge-billboard-disc" aria-hidden="true"></span>
    <div class="ocf-challenge-billboard-text">
      <div class="ocf-challenge-billboard-kicker-row">
        <span class="ocf-challenge-billboard-kicker">{{ kicker }}</span>
        <span v-if="ofTheWeek" class="ocf-challenge-billboard-week">{{ t('challengeBillboard.week', { from: weekFrom, to: weekTo }) }}</span>
      </div>
      <component :is="headingTag" class="ocf-challenge-billboard-title">
        {{ headline }}<br><span class="ocf-challenge-billboard-accent">{{ t('challengeBillboard.minutes', { minutes: challenge.estimated_minutes }) }}</span>
      </component>
      <p class="ocf-challenge-billboard-hook">{{ challengeText(challenge, 'hook', locale) }}</p>
      <slot name="meta" />
      <slot name="status" />
      <div class="ocf-challenge-billboard-actions">
        <slot name="actions" />
        <span v-if="availability" class="ocf-challenge-billboard-avail" :class="`ocf-challenge-billboard-avail--${availability.state}`" data-testid="challenge-availability">
          <span class="ocf-challenge-billboard-avail-dot" aria-hidden="true"></span>{{ t(`challengeBillboard.availability.${availability.state}`, { free: availability.free }) }}
        </span>
      </div>
      <slot name="below" />
    </div>
    <!-- A terminal window, the frame of the landing's screenshots. -->
    <div class="ocf-challenge-billboard-window-wrap" aria-hidden="true">
      <div class="ocf-challenge-billboard-window">
        <div class="ocf-challenge-billboard-window-bar">
          <span class="ocf-challenge-billboard-light" style="background: #f87171"></span>
          <span class="ocf-challenge-billboard-light" style="background: #facc15"></span>
          <span class="ocf-challenge-billboard-light" style="background: #4ade80"></span>
          <span class="ocf-challenge-billboard-window-title">root@debian</span>
        </div>
        <pre class="ocf-challenge-billboard-console"><span class="ocf-cb-user">root@debian</span>:<span class="ocf-cb-path">~</span># <span class="ocf-cb-cursor"> </span></pre>
      </div>
    </div>
  </component>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import {
  challengeText, isThisWeeksChallenge, challengeBackgroundUrl,
  type PublicChallenge, type ChallengeAvailability
} from '../../services/domain/challenges/publicChallengeService'

const props = withDefaults(defineProps<{
  challenge: PublicChallenge
  availability?: ChallengeAvailability | null
  /** 'router-link' (with `to`) makes the whole block the challenge's link. */
  tag?: string
  to?: string
  /** The intro is the page's h1; on the home page the promise is. */
  headingTag?: 'h1' | 'h2'
}>(), { availability: null, tag: 'section', to: undefined, headingTag: 'h2' })

// The challenge's theme picture, once it has loaded: a challenge without one
// answers 404 and keeps the plain billboard.
const themeUrl = ref<string | null>(null)
watch(() => props.challenge.number, (number) => {
  themeUrl.value = null
  const url = challengeBackgroundUrl(number)
  const picture = new Image()
  picture.onload = () => { if (props.challenge.number === number) themeUrl.value = url }
  picture.src = url
}, { immediate: true })

const { t, locale } = useTranslations({
  en: {
    challengeBillboard: {
      kicker: 'Challenge #{number}',
      kickerWeek: 'Challenge #{number} · Challenge of the week',
      week: '{from} to {to}',
      minutes: '{minutes} minutes.',
      availability: {
        open: 'Servers available · {free} free slots',
        busy: 'Busy · {free} free slots',
        full: 'Full right now',
        closed: 'Challenges closed for now'
      }
    }
  },
  fr: {
    challengeBillboard: {
      kicker: 'Défi #{number}',
      kickerWeek: 'Défi #{number} · Le défi de la semaine',
      week: 'du {from} au {to}',
      minutes: '{minutes} minutes.',
      availability: {
        open: 'Serveurs disponibles · {free} places libres',
        busy: 'Forte affluence · {free} places libres',
        full: 'Complet pour le moment',
        closed: 'Défis fermés pour le moment'
      }
    }
  }
})

const ofTheWeek = computed(() => isThisWeeksChallenge(props.challenge))
const kicker = computed(() => t(ofTheWeek.value ? 'challengeBillboard.kickerWeek' : 'challengeBillboard.kicker', { number: props.challenge.number }))

function dayMonth(ms: number): string {
  return new Date(ms).toLocaleDateString(locale.value, { day: 'numeric', month: 'long' })
}
const weekStart = computed(() => new Date(Date.parse(props.challenge.publish_at)))
const weekEnd = computed(() => new Date(weekStart.value.getTime() + 6 * 24 * 3600 * 1000))
// "du 8 au 14 décembre": in French the month is named once when the week stays
// in it. English puts the month first ("December 8"), so it keeps both dates whole.
const weekFrom = computed(() => locale.value.startsWith('fr') && weekStart.value.getMonth() === weekEnd.value.getMonth()
  ? weekStart.value.toLocaleDateString(locale.value, { day: 'numeric' })
  : dayMonth(weekStart.value.getTime()))
const weekTo = computed(() => dayMonth(weekEnd.value.getTime()))

// A headline is a sentence: the title, closed by a full stop.
const headline = computed(() => {
  const title = challengeText(props.challenge, 'title', locale.value)
  return /[.!?…]$/.test(title) ? title : `${title}.`
})
</script>

<style scoped>
/* The board's billboard: slate, a 24 px radius, the gradient disc low left. */
.ocf-challenge-billboard {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  border-radius: 24px;
  background: var(--color-billboard-bg);
  color: var(--color-billboard-text);
  box-shadow: var(--shadow-billboard);
  text-decoration: none;
}

/* A theme picture, faded under a veil of the billboard's own colour: it sets
   the scene and stays behind the text and the buttons. */
.ocf-challenge-billboard--themed {
  --challenge-theme-veil: color-mix(in srgb, var(--color-billboard-bg) 55%, transparent);
  background-image: linear-gradient(var(--challenge-theme-veil), var(--challenge-theme-veil)), var(--challenge-theme);
  background-size: cover;
  background-position: right center;
}

.ocf-challenge-billboard--themed .ocf-challenge-billboard-disc,
.ocf-challenge-billboard--themed .ocf-challenge-billboard-window {
  visibility: hidden;
}

.ocf-challenge-billboard:hover {
  color: var(--color-billboard-text);
  text-decoration: none;
}

.ocf-challenge-billboard:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 3px;
}

.ocf-challenge-billboard-disc {
  position: absolute;
  left: -120px;
  bottom: -200px;
  width: 460px;
  height: 460px;
  border-radius: var(--border-radius-full);
  background: var(--gradient-brand);
  opacity: 0.22;
}

.ocf-challenge-billboard-text {
  position: relative;
  flex: 1 1 480px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 44px 44px 36px;
}

.ocf-challenge-billboard-kicker-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.ocf-challenge-billboard-kicker {
  padding: 6px 12px;
  border-radius: var(--border-radius-pill);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font-size: var(--font-size-sm);
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.ocf-challenge-billboard-week {
  font-size: var(--font-size-control);
  color: #94a3b8;
}

.ocf-challenge-billboard-title {
  margin: 0;
  font-size: var(--font-size-display-sm);
  line-height: 1.02;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-billboard-text);
  text-wrap: balance;
}

.ocf-challenge-billboard-accent {
  color: var(--color-billboard-accent);
}

.ocf-challenge-billboard-hook {
  max-width: 520px;
  margin: 0;
  font-size: var(--font-size-lg);
  line-height: 1.55;
  color: var(--color-billboard-muted);
}

.ocf-challenge-billboard-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 20px;
}

.ocf-challenge-billboard-avail {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: 6px 12px;
  border: var(--border-width-thin) solid rgba(255, 255, 255, 0.18);
  border-radius: var(--border-radius-pill);
  background: rgba(255, 255, 255, 0.08);
  color: #e2e8f0;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
}

.ocf-challenge-billboard-avail-dot {
  width: 9px;
  height: 9px;
  border-radius: var(--border-radius-full);
}

.ocf-challenge-billboard-avail--open .ocf-challenge-billboard-avail-dot { background: #4ade80; box-shadow: 0 0 0 4px rgba(74, 222, 128, 0.25); }
.ocf-challenge-billboard-avail--busy .ocf-challenge-billboard-avail-dot { background: #facc15; box-shadow: 0 0 0 4px rgba(250, 204, 21, 0.25); }
.ocf-challenge-billboard-avail--full .ocf-challenge-billboard-avail-dot { background: #f87171; box-shadow: 0 0 0 4px rgba(248, 113, 113, 0.25); }
.ocf-challenge-billboard-avail--closed .ocf-challenge-billboard-avail-dot { background: #94a3b8; box-shadow: 0 0 0 4px rgba(148, 163, 184, 0.25); }

.ocf-challenge-billboard-window-wrap {
  position: relative;
  flex: 1 1 460px;
  min-width: 0;
  display: flex;
  align-items: center;
  padding: 36px 36px 36px 0;
}

.ocf-challenge-billboard-window {
  width: 100%;
  overflow: hidden;
  border: var(--border-width-thin) solid #334155;
  border-radius: var(--border-radius-xl);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
}

.ocf-challenge-billboard-window-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: #f1f5f9;
  border-bottom: var(--border-width-thin) solid #e2e8f0;
}

.ocf-challenge-billboard-light {
  width: 12px;
  height: 12px;
  border-radius: var(--border-radius-full);
}

.ocf-challenge-billboard-window-title {
  margin-left: 10px;
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-xs);
  color: #64748b;
}

.ocf-challenge-billboard-console {
  margin: 0;
  min-height: 180px;
  padding: 18px 20px 22px;
  background: var(--terminal-bg);
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-sm);
  line-height: 1.7;
  color: #d4d4d4;
  white-space: pre-wrap;
}

.ocf-cb-user { color: #4ade80; }
.ocf-cb-path { color: #60a5fa; }
.ocf-cb-cursor { background: #d4d4d4; color: #1e1e1e; }

/* A phone: the text and the window share the card's 20 px sides. */
@media (max-width: 600px) {
  .ocf-challenge-billboard-text {
    flex-basis: 100%;
    padding: 28px 20px 20px;
  }

  .ocf-challenge-billboard-window-wrap {
    flex-basis: 100%;
    padding: 0 20px 24px;
  }
}
</style>
