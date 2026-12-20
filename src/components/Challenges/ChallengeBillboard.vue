<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A challenge at full size, as the home board and the intro board draw it:
 * the showcase billboard with the challenge's kicker, title and time, its hook,
 * then what the page puts there (its actions, a status line), the machines'
 * availability, and its theme picture when it has one. The whole block can be
 * its own link.
 */
-->

<template>
  <ShowcaseBillboard
    :kicker="kicker"
    :title="headline"
    :accent="t('challengeBillboard.minutes', { minutes: challenge.estimated_minutes })"
    :hook="challengeText(challenge, 'hook', locale)"
    :backdrop-url="themeUrl"
    :tag="tag"
    :to="to"
    :heading-tag="headingTag"
    :size="size"
    :terminal="terminal"
  >
    <template v-if="ofTheWeek" #kicker>
      <span class="labinux-challenge-billboard-week">{{ t('challengeBillboard.week', { from: weekFrom, to: weekTo }) }}</span>
    </template>
    <template #meta><slot name="meta" /></template>
    <template #status><slot name="status" /></template>
    <template #actions>
      <slot name="actions" />
      <span v-if="availability" class="labinux-challenge-billboard-avail" :class="`labinux-challenge-billboard-avail--${availability.state}`" data-testid="challenge-availability">
        <span class="labinux-challenge-billboard-avail-dot" aria-hidden="true"></span>{{ t(`challengeBillboard.availability.${availability.state}`, { free: availability.free }) }}
      </span>
    </template>
    <template #below><slot name="below" /></template>
  </ShowcaseBillboard>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ShowcaseBillboard from '../Showcase/ShowcaseBillboard.vue'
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
  size?: 'regular' | 'compact'
  /** The drawn terminal; off beside other content. */
  terminal?: boolean
}>(), { availability: null, tag: 'section', to: undefined, headingTag: 'h2', size: 'regular', terminal: true })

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
.labinux-challenge-billboard-week {
  font-size: var(--font-size-control);
  color: #94a3b8;
}

.labinux-challenge-billboard-avail {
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

.labinux-challenge-billboard-avail-dot {
  width: 9px;
  height: 9px;
  border-radius: var(--border-radius-full);
}

.labinux-challenge-billboard-avail--open .labinux-challenge-billboard-avail-dot { background: #4ade80; box-shadow: 0 0 0 4px rgba(74, 222, 128, 0.25); }
.labinux-challenge-billboard-avail--busy .labinux-challenge-billboard-avail-dot { background: #facc15; box-shadow: 0 0 0 4px rgba(250, 204, 21, 0.25); }
.labinux-challenge-billboard-avail--full .labinux-challenge-billboard-avail-dot { background: #f87171; box-shadow: 0 0 0 4px rgba(248, 113, 113, 0.25); }
.labinux-challenge-billboard-avail--closed .labinux-challenge-billboard-avail-dot { background: #94a3b8; box-shadow: 0 0 0 4px rgba(148, 163, 184, 0.25); }
</style>
