<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * What a guest gets at the end of a public challenge: their time as ocf-core
 * measured it, a line to share, and where to go next.
 */
-->

<template>
  <!-- The result board: what the visitor did on the left, with the form that
       keeps the time; what to share on the right. -->
  <section ref="rootRef" class="ocf-defi-result" data-testid="defi-result">
    <div class="ocf-defi-result-main">
      <div class="ocf-defi-result-head">
        <span class="ocf-defi-result-kicker"><Check :size="16" aria-hidden="true" />{{ t('defiResult.kicker', { number, title }) }}</span>
        <h1 v-if="timed" class="ocf-defi-result-big">{{ t('defiResult.solvedIn') }} <span class="ocf-defi-result-time">{{ duration }}</span></h1>
        <h1 v-else class="ocf-defi-result-big">{{ t('defiResult.title') }}</h1>
        <p class="ocf-defi-result-stats">
          <span>{{ t('defiResult.stepsOf', { done: stepCount, total: stepCount }) }}</span>
          <template v-if="info.hints_used !== undefined">
            <span aria-hidden="true">•</span>
            <span>{{ t('defiResult.hintsUsed', info.hints_used) }}{{ penaltyNote }}</span>
          </template>
          <template v-if="timed">
            <span aria-hidden="true">•</span>
            <span class="ocf-defi-result-verified"><ShieldCheck :size="16" aria-hidden="true" />{{ t('defiResult.verified') }}</span>
          </template>
        </p>
        <p v-if="info.plausible === false" class="ocf-defi-result-note">{{ t('defiResult.notTimed') }}</p>
      </div>

      <div class="ocf-defi-result-next">
        <router-link to="/defis" class="ocf-defi-result-another"><Play :size="16" aria-hidden="true" />{{ t('defiResult.another') }}</router-link>
        <a class="ocf-defi-result-trainers" :href="TRAINER_CTA_URL" target="_blank" rel="noopener" data-testid="defi-result-trainers" @click="sendChallengeEvent(number, 'trainer_cta')">{{ t('defiResult.forTrainers') }}</a>
      </div>
      <p class="ocf-defi-result-note" data-testid="defi-result-price">{{ t('defiResult.price', { price: formatCurrency(TRAINER_OFFER.monthly, 'EUR', locale) }) }}</p>

      <ChallengeSubscribeForm :submit-label="t('defiResult.save')" :run-token="runToken" :next-publish-at="nextPublishAt" data-testid="defi-result-save">
        <template #head>
          <span class="ocf-defi-result-save-title">{{ t('defiResult.saveTitle') }}</span>
          <span class="ocf-defi-result-save-text">{{ t('defiResult.saveText') }}</span>
        </template>
      </ChallengeSubscribeForm>
    </div>

    <div class="ocf-defi-result-share">
      <span class="ocf-defi-result-share-title">{{ t('defiResult.shareTitle') }}</span>
      <!-- What the shared link shows, drawn as the board's card. -->
      <figure class="ocf-defi-result-card">
        <span class="ocf-defi-result-card-disc" aria-hidden="true"></span>
        <span class="ocf-defi-result-card-brand"><InstanceBrand /></span>
        <span class="ocf-defi-result-card-line">
          <template v-if="timed">{{ t('defiResult.cardTimed') }} <span class="ocf-defi-result-card-accent">{{ duration }}</span>. {{ t('defiResult.ask') }}</template>
          <template v-else>{{ t('defiResult.cardUntimed') }} {{ t('defiResult.ask') }}</template>
        </span>
        <span class="ocf-defi-result-card-cta">{{ t('defiResult.cardCta', { number }) }}</span>
        <!-- The line a share posts, read out with the card. -->
        <figcaption class="ocf-sr-only" data-testid="defi-result-line">{{ resultLine }}</figcaption>
      </figure>
      <div class="ocf-defi-result-buttons">
        <button type="button" class="ocf-defi-share ocf-defi-share--linkedin" data-testid="defi-share-linkedin" @click="openShare(linkedInUrl, 'linkedin')">{{ t('defiResult.shareLinkedIn') }}</button>
        <button type="button" class="ocf-defi-share ocf-defi-share--facebook" data-testid="defi-share-facebook" @click="openShare(facebookUrl, 'facebook')">Facebook</button>
        <button type="button" class="ocf-defi-share ocf-defi-share--bluesky" data-testid="defi-share-bluesky" @click="openShare(blueskyUrl, 'bluesky')">Bluesky</button>
        <button type="button" class="ocf-defi-share ocf-defi-share--instagram" data-testid="defi-share-instagram" @click="shareInstagram">Instagram</button>
        <button type="button" class="ocf-defi-share ocf-defi-share--copy" data-testid="defi-copy-link" @click="copyLink">{{ copied ? t('defiResult.copied') : t('defiResult.copyLink') }}</button>
        <button v-if="canShare" type="button" class="ocf-defi-share ocf-defi-share--copy" data-testid="defi-share-native" @click="shareNative">{{ t('defiResult.share') }}</button>
      </div>
      <!-- Reserved: Instagram takes no link, so its line is copied for the visitor to paste. -->
      <span class="ocf-defi-result-hint" role="status">{{ instagramCopied ? t('defiResult.instagramCopied') : '' }}</span>
      <code class="ocf-defi-result-url">{{ shareUrl.replace(/^https?:\/\//, '') }}</code>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Check, Play, ShieldCheck } from 'lucide-vue-next'
import { ref, computed, onMounted } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { formatChallengeDuration } from '../../utils/challengeDuration'
import { challengeShareUrl, TRAINER_CTA_URL, TRAINER_OFFER } from '../../services/domain/challenges/publicChallengeService'
import { formatCurrency } from '../../utils/formatters'
import { sendChallengeEvent, type ShareChannel } from '../../services/domain/challenges/challengeEvents'
import type { ScenarioSessionInfo } from '../../services/domain/scenario'
import InstanceBrand from '../Common/InstanceBrand.vue'
import ChallengeSubscribeForm from './ChallengeSubscribeForm.vue'

const props = withDefaults(defineProps<{
  number: number
  title: string
  stepCount: number
  info: ScenarioSessionInfo
  /** The finished run's guest token, so the form can keep its time. */
  runToken?: string
  nextPublishAt?: string | null
}>(), { runToken: undefined, nextPublishAt: null })

const { t, locale } = useTranslations({
  en: {
    defiResult: {
      title: 'Challenge solved!',
      kicker: 'Challenge #{number} done · {title}',
      solvedIn: 'Solved in',
      stepsOf: '{done} of {total} steps',
      hintsUsed: 'no hint used | 1 hint used | {n} hints used',
      penalty: '(+{seconds} s)',
      verified: 'Time verified by our servers',
      shareTitle: 'Share your time',
      cardTimed: 'I solved the challenge in',
      cardUntimed: 'I solved the challenge.',
      cardCta: 'Challenge #{number} · no account, in your browser',
      shareLinkedIn: 'LinkedIn',
      instagramCopied: 'Your line and the link are copied: paste them into your Instagram post or story.',
      saveTitle: 'Keep your result',
      saveText: 'Free. Find your times again and get the next challenge every Monday.',
      save: 'Save',
      timed: 'Challenge {number} solved in {duration}',
      untimed: 'Challenge {number} solved',
      steps: '{done}/{total} steps',
      hints: 'no hint | 1 hint | {n} hints',
      ask: 'Your turn?',
      notTimed: 'One step was finished too fast to count the time.',
      copyLink: 'Copy the link',
      copied: 'Link copied',
      share: 'Share',
      another: 'Another challenge',
      forTrainers: 'Create this kind of lab for your class',
      price: 'The Trainer plan costs {price} a month, VAT included.'
    }
  },
  fr: {
    defiResult: {
      title: 'Défi réussi\u00a0!',
      kicker: 'Défi #{number} réussi · {title}',
      solvedIn: 'Réussi en',
      stepsOf: '{done} étapes sur {total}',
      hintsUsed: 'aucun indice utilisé | 1 indice utilisé | {n} indices utilisés',
      penalty: '(+{seconds}\u00a0s)',
      verified: 'Temps vérifié par nos serveurs',
      shareTitle: 'Partagez votre temps',
      cardTimed: 'J\'ai réussi le défi en',
      cardUntimed: 'J\'ai réussi le défi.',
      cardCta: 'Défi #{number} · sans compte, dans votre navigateur',
      shareLinkedIn: 'LinkedIn',
      instagramCopied: 'Votre phrase et le lien sont copiés : collez-les dans votre publication ou votre story Instagram.',
      saveTitle: 'Garder votre résultat',
      saveText: 'Gratuit. Retrouvez vos temps et recevez le prochain défi chaque lundi.',
      save: 'Sauvegarder',
      timed: 'Défi {number} réussi en {duration}',
      untimed: 'Défi {number} réussi',
      steps: '{done}/{total} étapes',
      hints: 'sans indice | 1 indice | {n} indices',
      ask: 'Et vous ?',
      notTimed: 'Une étape a été terminée trop vite : le temps ne compte pas.',
      copyLink: 'Copier le lien',
      copied: 'Lien copié',
      share: 'Partager',
      another: 'Un autre défi',
      forTrainers: 'Créez ce type de lab pour votre classe',
      price: 'L\'offre Formateur coûte {price} TTC par mois.'
    }
  }
})

// "Défi 6 réussi en 4 min 12 · 3/3 étapes · 1 indice — Et vous ?". The time
// only when ocf-core found it plausible; the hints only when it counts them.
const timed = computed(() => props.info.duration_seconds !== undefined && props.info.plausible !== false)
const duration = computed(() => formatChallengeDuration(props.info.duration_seconds ?? 0, locale.value))

// What the hints added to the time, which already counts it: " (+45 s)".
const penaltyNote = computed(() => props.info.penalty_seconds ? ` ${t('defiResult.penalty', { seconds: props.info.penalty_seconds })}` : '')

const resultLine = computed(() => {
  const hints = props.info.hints_used
  const head = timed.value
    ? t('defiResult.timed', { number: props.number, duration: duration.value })
    : t('defiResult.untimed', { number: props.number })
  const parts = [head, t('defiResult.steps', { done: props.stepCount, total: props.stepCount })]
  if (hints !== undefined) parts.push(t('defiResult.hints', hints) + penaltyNote.value)
  return `${parts.join(' · ')} — ${t('defiResult.ask')}`
})

const shareUrl = computed(() => challengeShareUrl(props.number, props.info.result_share))
const linkedInUrl = computed(() => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl.value)}`)
const facebookUrl = computed(() => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl.value)}`)
// Bluesky takes one text: the line, then the link.
const blueskyUrl = computed(() => `https://bsky.app/intent/compose?text=${encodeURIComponent(`${resultLine.value} ${shareUrl.value}`)}`)
const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

const copied = ref(false)
async function copyLink() {
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    copied.value = true
    sendChallengeEvent(props.number, 'share', 'copy')
  } catch {
    // No clipboard (an insecure origin): the share buttons stay.
  }
}

// The page scrolled down to the lab's steps: the result starts at its top.
const rootRef = ref<HTMLElement | null>(null)
onMounted(() => rootRef.value?.scrollIntoView?.({ block: 'start' }))

function openShare(url: string, channel: ShareChannel) {
  sendChallengeEvent(props.number, 'share', channel)
  window.open(url, '_blank', 'noopener,noreferrer')
}

// Instagram has no share link on the web. A phone's share sheet offers it;
// elsewhere the line is copied before Instagram opens, so the write starts
// while this page still has the focus.
const instagramCopied = ref(false)
function shareInstagram() {
  sendChallengeEvent(props.number, 'share', 'instagram')
  if (canShare) return share()
  navigator.clipboard?.writeText(`${resultLine.value} ${shareUrl.value}`)
    .then(() => { instagramCopied.value = true })
    .catch(() => {})
  window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer')
}

function shareNative() {
  sendChallengeEvent(props.number, 'share', 'native')
  share()
}

function share() {
  navigator.share({ text: resultLine.value, url: shareUrl.value }).catch(() => {})
}
</script>

<style scoped>
/* The result board: two columns (520 and 460 px bases, 48 px apart) in a
   1240 px page, stacked on a narrow screen. */
.ocf-defi-result {
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 32px 16px 40px;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 48px;
}

.ocf-defi-result-main {
  flex: 1 1 520px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 26px;
}

.ocf-defi-result-head {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ocf-defi-result-kicker {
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

.ocf-defi-result-big {
  margin: 0;
  font-size: var(--font-size-display-lg);
  line-height: 1.02;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--color-text-primary);
}

.ocf-defi-result-time { color: var(--color-link); }

.ocf-defi-result-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin: 0;
  font-size: var(--font-size-md);
  color: var(--color-text-muted);
}

.ocf-defi-result-verified {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-success-text);
  font-weight: var(--font-weight-semibold);
}

.ocf-defi-result-note {
  margin: 0;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.ocf-defi-result-next {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.ocf-defi-result-another {
  flex: 1 1 220px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px 24px;
  border-radius: var(--border-radius-pill);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font-size: var(--font-size-lg);
  font-weight: 800;
  text-decoration: none;
}

.ocf-defi-result-trainers {
  flex: 1 1 260px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 14px 22px;
  border: 2px solid var(--color-primary);
  border-radius: var(--border-radius-pill);
  background: var(--color-bg-primary);
  color: var(--color-link);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
}

.ocf-defi-result-another:hover,
.ocf-defi-result-trainers:hover { text-decoration: none; }

.ocf-defi-result-save-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-defi-result-save-text {
  font-size: var(--font-size-base);
  line-height: 1.55;
  color: var(--color-text-muted);
}

.ocf-defi-result-share {
  flex: 1 1 460px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ocf-defi-result-share-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-secondary);
}

/* The share card: a link image's proportions, the billboard's colours. */
.ocf-defi-result-card {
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

.ocf-defi-result-card > * { position: relative; }

/* The disc stays in the corner, clear of the line: at this card's width
   (about 530 px) the board's 340 px disc reached under the time. */
.ocf-defi-result-card > .ocf-defi-result-card-disc {
  position: absolute;
  right: -90px;
  top: -120px;
  width: 240px;
  height: 240px;
  border-radius: var(--border-radius-full);
  background: var(--gradient-brand);
}

.ocf-defi-result-card-brand {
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
.ocf-defi-result-card .ocf-defi-result-card-brand :deep(.instance-default--dark) {
  display: none;
}

.ocf-defi-result-card .ocf-defi-result-card-brand :deep(.instance-default--light) {
  display: block;
}

.ocf-defi-result-card-line {
  max-width: 85%;
  font-size: 38px;
  line-height: 1.08;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-billboard-text);
}

.ocf-defi-result-card-accent {
  color: var(--color-billboard-accent);
  white-space: nowrap;
}

.ocf-defi-result-time { white-space: nowrap; }

.ocf-defi-result-card-cta {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-billboard-muted);
}

.ocf-defi-result-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.ocf-defi-share {
  flex: 1 1 130px;
  min-height: 48px;
  padding: 14px 16px;
  border: 0;
  border-radius: var(--border-radius-pill);
  font: inherit;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
}

.ocf-defi-share--linkedin {
  flex-basis: 150px;
  background: var(--color-brand-linkedin);
  color: #ffffff;
}

.ocf-defi-share--facebook {
  background: var(--color-brand-facebook);
  color: #ffffff;
}

.ocf-defi-share--bluesky {
  background: var(--color-brand-bluesky);
  color: #ffffff;
}

.ocf-defi-share--instagram {
  background: var(--color-brand-instagram);
  color: #ffffff;
}

.ocf-defi-result-hint {
  min-height: 1.5em;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.ocf-defi-share--copy {
  border: var(--border-width-thin) solid var(--color-border-medium);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
}

.ocf-defi-result-url {
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

/* A phone: the stats one per line, without the bullets a wrap leaves, and
   the share card's line at the card's size. */
@media (max-width: 600px) {
  .ocf-defi-result-stats {
    flex-direction: column;
    gap: 6px;
  }

  .ocf-defi-result-stats > [aria-hidden] {
    display: none;
  }

  /* The card keeps a link image's proportions: its line shrinks with it. */
  .ocf-defi-result-card {
    padding: 18px 20px;
  }

  .ocf-defi-result-card-line {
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
