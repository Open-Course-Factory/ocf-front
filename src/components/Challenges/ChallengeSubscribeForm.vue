<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Sign up for the weekly challenge, by e-mail. Two places draw it: the result
 * ("Gardez votre résultat", which keeps the finished run's time too) and the
 * home page's strip ("Me prévenir"). ocf-core always answers "pending": the
 * address is only used once confirmed from the e-mail it receives.
 */
-->

<template>
  <form class="ocf-subscribe" :class="`ocf-subscribe--${variant}`" novalidate @submit.prevent="submit">
    <div class="ocf-subscribe-head">
      <slot name="head" />
    </div>
    <div class="ocf-subscribe-body">
      <div class="ocf-subscribe-row">
        <label class="ocf-subscribe-field">
          <span class="ocf-sr-only">{{ t('subscribe.email') }}</span>
          <input
            v-model.trim="email"
            type="email"
            autocomplete="email"
            class="ocf-subscribe-input"
            :placeholder="t('subscribe.email')"
            :disabled="sending || sent"
            data-testid="subscribe-email"
          />
        </label>
        <button type="submit" class="ocf-subscribe-submit" :disabled="sending || sent || !email" data-testid="subscribe-submit">
          <Loader2 v-if="sending" :size="16" class="ocf-spin" aria-hidden="true" />{{ submitLabel }}
        </button>
      </div>
      <!-- Reserved: the answer takes this line without moving anything. -->
      <p class="ocf-subscribe-status" :class="{ 'ocf-subscribe-status--ok': sent }" role="status" data-testid="subscribe-status">{{ status }}</p>
      <p class="ocf-subscribe-fine">
        {{ t('subscribe.fine') }} <router-link to="/privacy">{{ t('subscribe.privacy') }}</router-link>
        <template v-if="nextPublishAt"><br>{{ t('subscribe.next', { date: nextDate }) }}</template>
      </p>
    </div>
  </form>
</template>

<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { ref, computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { intlLocale } from '../../utils/formatters'
import { publicChallengeService } from '../../services/domain/challenges/publicChallengeService'

const props = withDefaults(defineProps<{
  submitLabel: string
  /** The finished run's guest token, on the result: its time is kept too. */
  runToken?: string
  /** When the next challenge comes out, if one is planned. */
  nextPublishAt?: string | null
  variant?: 'card' | 'strip'
}>(), { runToken: undefined, nextPublishAt: null, variant: 'card' })

const { t, locale } = useTranslations({
  en: {
    subscribe: {
      email: 'Your email',
      sent: 'Noted. Open the email we just sent to confirm.',
      invalid: 'Check your address.',
      tooMany: 'Too many requests. Try again in a few minutes.',
      closed: 'Sign-up is closed for now.',
      failed: 'That did not work. Try again.',
      fine: 'One email a week, unsubscribe in one click.',
      privacy: 'Privacy policy',
      next: 'Next challenge: {date}.'
    }
  },
  fr: {
    subscribe: {
      email: 'Votre e-mail',
      sent: 'C\'est noté. Pour confirmer, ouvrez l\'e-mail que nous venons de vous envoyer.',
      invalid: 'Vérifiez votre adresse.',
      tooMany: 'Trop de demandes. Réessayez dans quelques minutes.',
      closed: 'Les inscriptions sont fermées pour le moment.',
      failed: 'Cela n\'a pas marché. Réessayez.',
      fine: 'Un e-mail par semaine, désinscription en un clic.',
      privacy: 'Politique de confidentialité',
      next: 'Prochain défi : {date}.'
    }
  }
})

const email = ref('')
const sending = ref(false)
const sent = ref(false)
const status = ref('')

const nextDate = computed(() => props.nextPublishAt
  ? new Date(props.nextPublishAt).toLocaleDateString(intlLocale(locale.value), { weekday: 'long', day: 'numeric', month: 'long' })
  : '')

// ocf-core's answers: 202 pending; 400 a bad address, language or run;
// 429 too many; 503 closed.
function refusal(err: any): string {
  switch (err?.response?.status) {
    case 400: return t('subscribe.invalid')
    case 429: return t('subscribe.tooMany')
    case 503: return t('subscribe.closed')
    default: return t('subscribe.failed')
  }
}

async function submit() {
  if (!email.value || sending.value || sent.value) return
  sending.value = true
  status.value = ''
  try {
    await publicChallengeService.subscribe(email.value, locale.value.startsWith('en') ? 'en' : 'fr', props.runToken)
    sent.value = true
    status.value = t('subscribe.sent')
  } catch (err) {
    status.value = refusal(err)
  } finally {
    sending.value = false
  }
}
</script>

<style scoped>
/* The result board's card. */
.ocf-subscribe--card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 22px 24px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
}

/* The home board's strip: the head on the left, the form on the right. */
.ocf-subscribe--strip {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 14px 22px;
  padding: 18px 24px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
}

.ocf-subscribe--strip .ocf-subscribe-head {
  flex: 1 1 260px;
  align-self: center;
}

.ocf-subscribe--strip .ocf-subscribe-body {
  flex: 1 1 360px;
}

.ocf-subscribe-head {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ocf-subscribe-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ocf-subscribe-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.ocf-subscribe-field {
  flex: 1 1 240px;
  display: flex;
}

.ocf-subscribe-input {
  width: 100%;
  min-height: 46px;
  padding: 0 16px;
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-pill);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font: inherit;
  font-size: var(--font-size-base);
}

.ocf-subscribe-input:focus {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.ocf-subscribe-submit {
  min-height: 46px;
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: 0 22px;
  border: 0;
  border-radius: var(--border-radius-pill);
  background: var(--color-primary);
  color: var(--color-white);
  font: inherit;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
}

.ocf-subscribe-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Reserved: two lines (the answer may wrap), held whether or not it says anything. */
.ocf-subscribe-status {
  min-height: 3em;
  margin: 0;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-danger-text);
}

.ocf-subscribe-status--ok {
  color: var(--color-success-text);
}

.ocf-subscribe-fine {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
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
