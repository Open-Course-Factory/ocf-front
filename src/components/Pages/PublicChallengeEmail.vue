<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Where the challenge e-mails' links lead (the ChallengeEmail board): confirm an
 * address (/challenges/confirm), leave the list (/challenges/unsubscribe, only
 * after the visitor says so: a link opened by a mail scanner must not
 * unsubscribe anyone), and the times kept (/challenges/my-times). A bad or used
 * link reads the same on all three.
 */
-->

<template>
  <PublicChallengeShell>
    <div class="ocf-mail-page">
      <p v-if="state === 'loading'" class="ocf-mail-loading"><Loader2 :size="16" class="ocf-spin" aria-hidden="true" /></p>

      <!-- One message card: confirmed, asking before unsubscribing, unsubscribed, bad link. -->
      <section v-else-if="state !== 'results'" class="ocf-mail-card" :data-testid="`mail-${state}`">
        <span class="ocf-mail-mark" :class="`ocf-mail-mark--${MARKS[state].tone}`"><component :is="MARKS[state].icon" :size="20" aria-hidden="true" /></span>
        <h1 class="ocf-mail-title">{{ t(`mail.${state}.title`) }}</h1>
        <p class="ocf-mail-text">{{ t(`mail.${state}.text`, { email: maskedEmail }) }}</p>
        <span v-if="state === 'confirmed' && keptNumber" class="ocf-mail-kept" data-testid="mail-kept">
          <Check :size="16" aria-hidden="true" />{{ t('mail.kept', { number: keptNumber }) }}
        </span>
        <!-- Reserved: why leaving failed, without moving the buttons. -->
        <p v-if="state === 'ask'" class="ocf-mail-error" role="status">{{ error }}</p>
        <div class="ocf-mail-actions">
          <button v-if="state === 'ask'" type="button" class="ocf-mail-primary" :disabled="busy" data-testid="mail-unsubscribe" @click="unsubscribe">
            <Loader2 v-if="busy" :size="16" class="ocf-spin" aria-hidden="true" />{{ t('mail.ask.confirm') }}
          </button>
          <router-link v-if="state === 'confirmed' && keptNumber" :to="`/challenges/my-times?t=${encodeURIComponent(token)}`" class="ocf-mail-primary">{{ t('mail.seeTimes') }}</router-link>
          <router-link to="/challenges" class="ocf-mail-go">{{ t('mail.toChallenges') }}</router-link>
        </div>
      </section>

      <!-- The times kept, newest first. -->
      <template v-else>
        <div class="ocf-mail-times-head">
          <h1 class="ocf-mail-times-title">{{ t('mail.timesTitle') }}</h1>
          <p class="ocf-mail-times-sub">{{ results.length ? t('mail.timesSub') : t('mail.timesNone') }}</p>
        </div>
        <ol v-if="results.length" class="ocf-mail-times" data-testid="mail-times">
          <li v-for="r in results" :key="`${r.number}-${r.completed_at}`" class="ocf-mail-time">
            <span class="ocf-mail-time-n">#{{ r.number }}</span>
            <span class="ocf-mail-time-what">
              <router-link :to="`/challenges/${r.number}`" class="ocf-mail-time-title">{{ challengeText(r, 'title', locale) }}</router-link>
              <span class="ocf-mail-time-meta">
                <ChallengeLevelBadge v-if="r.level" :level="r.level" />
                {{ t('mail.hints', r.hints_used) }} · {{ day(r.completed_at) }}
              </span>
            </span>
            <!-- Always the time: plausibility flags a run, it never rejects it. -->
            <span class="ocf-mail-time-value">
              {{ formatChallengeDuration(r.duration_seconds, locale) }}
              <ShieldCheck v-if="r.plausible" :size="16" class="ocf-mail-time-verified" :title="t('mail.verified')" :aria-label="t('mail.verified')" />
            </span>
          </li>
        </ol>
        <router-link :to="`/challenges/unsubscribe?t=${encodeURIComponent(token)}`" class="ocf-mail-unsub">{{ t('mail.unsubLink') }}</router-link>
      </template>
    </div>
  </PublicChallengeShell>
</template>

<script setup lang="ts">
import { Check, CircleAlert, Loader2, Mail, ShieldCheck } from 'lucide-vue-next'
import { computed, ref, watch, type Component } from 'vue'
import { useRoute } from 'vue-router'
import { useTranslations } from '../../composables/useTranslations'
import { intlLocale } from '../../utils/formatters'
import { formatChallengeDuration } from '../../utils/challengeDuration'
import { publicChallengeService, challengeText, type SubscriberResult } from '../../services/domain/challenges/publicChallengeService'
import PublicChallengeShell from '../Challenges/PublicChallengeShell.vue'
import ChallengeLevelBadge from '../Challenges/ChallengeLevelBadge.vue'

const props = defineProps<{ mode: 'confirm' | 'unsubscribe' | 'results' }>()

type State = 'loading' | 'confirmed' | 'ask' | 'unsubscribed' | 'invalid' | 'results'

const MARKS: Record<Exclude<State, 'loading' | 'results'>, { icon: Component; tone: string }> = {
  confirmed: { icon: Check, tone: 'success' },
  ask: { icon: Mail, tone: 'neutral' },
  unsubscribed: { icon: Mail, tone: 'neutral' },
  invalid: { icon: CircleAlert, tone: 'warn' }
}

const { t, locale } = useTranslations({
  en: {
    mail: {
      confirmed: { title: 'Your address is confirmed', text: 'You will get the next challenge as soon as it is out, at {email}. One email a week, no more.' },
      ask: { title: 'Stop receiving the challenges?', text: 'We will delete your address and your saved times. You will get no more email from us.', confirm: 'Unsubscribe' },
      unsubscribed: { title: 'Your address was removed', text: 'We deleted your address and your saved times. You will get no more email from us.' },
      invalid: { title: 'This link no longer works', text: 'It may have been used already, or this address was removed from the list. You can sign up again from the challenges page.' },
      kept: 'Your time on challenge #{number} is saved.',
      seeTimes: 'See my times',
      toChallenges: 'See the challenges',
      timesTitle: 'Your times',
      timesSub: 'Every challenge you kept, newest first.',
      timesNone: 'No time kept yet. Finish a challenge and save your result.',
      hints: 'No hint | 1 hint | {n} hints',
      verified: 'Time verified by our servers',
      unsubLink: 'Stop receiving challenges and delete my times',
      failed: 'That did not work. Try again in a moment.'
    }
  },
  fr: {
    mail: {
      confirmed: { title: 'Votre adresse est confirmée', text: 'Vous recevrez le prochain défi dès sa sortie, à l\'adresse {email}. Un e-mail par semaine, pas plus.' },
      ask: { title: 'Ne plus recevoir les défis ?', text: 'Nous supprimerons votre adresse et vos temps enregistrés. Vous ne recevrez plus d\'e-mail de notre part.', confirm: 'Me désinscrire' },
      unsubscribed: { title: 'Votre adresse a été retirée', text: 'Nous avons supprimé votre adresse et vos temps enregistrés. Vous ne recevrez plus d\'e-mail de notre part.' },
      invalid: { title: 'Ce lien ne fonctionne plus', text: 'Il a peut-être déjà servi, ou cette adresse a été retirée de la liste. Vous pouvez vous inscrire de nouveau depuis la page des défis.' },
      kept: 'Votre temps sur le défi #{number} est enregistré.',
      seeTimes: 'Voir mes temps',
      toChallenges: 'Voir les défis',
      timesTitle: 'Vos temps',
      timesSub: 'Les défis dont vous avez gardé le temps, du plus récent au plus ancien.',
      timesNone: 'Aucun temps gardé pour l\'instant. Terminez un défi et sauvegardez votre résultat.',
      hints: 'Aucun indice | 1 indice | {n} indices',
      verified: 'Temps vérifié par nos serveurs',
      unsubLink: 'Ne plus recevoir les défis et supprimer mes temps',
      failed: 'Cela n\'a pas marché. Réessayez dans un instant.'
    }
  }
})

const route = useRoute()
const token = computed(() => String(route.query.t ?? ''))
const state = ref<State>('loading')
const maskedEmail = ref('')
const keptNumber = ref<number | null>(null)
const results = ref<SubscriberResult[]>([])
const busy = ref(false)
const error = ref('')

function day(iso: string): string {
  return new Date(iso).toLocaleDateString(intlLocale(locale.value), { day: 'numeric', month: 'short' })
}

// A 404 is a bad or used link; anything else is shown as one too, since the
// visitor can do the same about it: start again from the challenges page.
async function load() {
  state.value = 'loading'
  error.value = ''
  if (!token.value) return (state.value = 'invalid')
  try {
    if (props.mode === 'confirm') {
      const answer = await publicChallengeService.confirmSubscription(token.value)
      maskedEmail.value = answer.email
      keptNumber.value = answer.result_kept?.number ?? null
      state.value = 'confirmed'
    } else if (props.mode === 'results') {
      const kept = await publicChallengeService.subscriberResults(token.value)
      results.value = kept.sort((a, b) => b.completed_at.localeCompare(a.completed_at))
      state.value = 'results'
    } else {
      state.value = 'ask'
    }
  } catch {
    state.value = 'invalid'
  }
}

async function unsubscribe() {
  busy.value = true
  error.value = ''
  try {
    await publicChallengeService.unsubscribe(token.value)
    state.value = 'unsubscribed'
  } catch (err: any) {
    if (err?.response?.status === 404) state.value = 'invalid'
    else error.value = t('mail.failed')
  } finally {
    busy.value = false
  }
}

// The three pages are one component: a link from one to another keeps it
// mounted, so each change of page or link loads again.
watch(() => [props.mode, token.value], load, { immediate: true })
</script>

<style scoped>
/* The board's 760 px column. */
.ocf-mail-page {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: 40px 16px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.ocf-mail-loading {
  text-align: center;
  color: var(--color-text-muted);
}

.ocf-mail-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 40px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
}

.ocf-mail-mark {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-full);
  font-size: 22px;
}

.ocf-mail-mark--success { background: var(--color-success-bg); color: var(--color-success-text); }
.ocf-mail-mark--warn { background: var(--color-warning-bg); color: var(--color-warning-text); }
.ocf-mail-mark--neutral { background: var(--color-bg-tertiary); color: var(--color-text-muted); }

.ocf-mail-title {
  margin: 0;
  font-size: 32px;
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-text-primary);
}

.ocf-mail-text {
  margin: 0;
  font-size: var(--font-size-lg);
  line-height: 1.55;
  color: var(--color-text-muted);
}

.ocf-mail-kept {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: 8px 14px;
  border-radius: var(--border-radius-pill);
  background: var(--color-success-bg);
  color: var(--color-success-text);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
}

.ocf-mail-error {
  min-height: 1.5em;
  margin: 0;
  font-size: var(--font-size-control);
  color: var(--color-danger-text);
}

.ocf-mail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
}

.ocf-mail-primary,
.ocf-mail-go {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 24px;
  border: 0;
  border-radius: var(--border-radius-pill);
  font: inherit;
  font-size: var(--font-size-md);
  text-decoration: none;
  cursor: pointer;
}

.ocf-mail-primary {
  background: var(--color-primary);
  color: var(--color-white);
  font-weight: var(--font-weight-bold);
}

.ocf-mail-primary:disabled { opacity: 0.6; cursor: not-allowed; }

.ocf-mail-go {
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font-weight: 800;
}

.ocf-mail-primary:hover,
.ocf-mail-go:hover { text-decoration: none; }
.ocf-mail-primary:hover { color: var(--color-white); }
.ocf-mail-go:hover { color: var(--color-on-brand); }

.ocf-mail-times-head {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ocf-mail-times-title {
  margin: 0;
  font-size: var(--font-size-4xl);
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--color-text-primary);
}

.ocf-mail-times-sub {
  margin: 0;
  font-size: var(--font-size-lg);
  color: var(--color-text-muted);
}

.ocf-mail-times {
  margin: 0;
  padding: 0;
  list-style: none;
  overflow: hidden;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
}

.ocf-mail-time {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 18px;
  padding: 16px 20px;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-mail-time:last-child { border-bottom: 0; }

.ocf-mail-time-n {
  padding: 4px 10px;
  border-radius: var(--border-radius-pill);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font-size: var(--font-size-xs);
  font-weight: 800;
  letter-spacing: 0.06em;
}

.ocf-mail-time-what {
  flex: 1 1 220px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ocf-mail-time-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  text-decoration: none;
}

.ocf-mail-time-meta {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.ocf-mail-time-value {
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-link);
}

.ocf-mail-time-verified {
  margin-left: 6px;
  font-size: var(--font-size-control);
  color: var(--color-success-text);
}

.ocf-mail-unsub {
  align-self: flex-start;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}
/* A lucide icon here takes its size from the box's font-size. */
.ocf-mail-mark svg,
.ocf-mail-loading svg {
  width: 1em;
  height: 1em;
}

</style>
