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
  <!-- The result on one screen: what happened on the left (the time, then the
       debrief, which scrolls on its own when long); what to do next on the
       right, most wanted first (the next level, keeping the time, sharing). -->
  <section ref="rootRef" class="ocf-challenge-result" data-testid="challenge-result">
    <div class="ocf-challenge-result-main">
      <ChallengeResultSummary
        :number="number" :title="title" :step-count="stepCount" :duration="measuredDuration"
        :hints-used="info.hints_used" :penalty-seconds="info.penalty_seconds" :not-timed="info.plausible === false" :level="level"
      />

      <!-- The lab's farewell: what happened and what to remember. -->
      <article v-if="debrief" class="ocf-challenge-result-debrief" data-testid="challenge-result-debrief">
        <span class="ocf-challenge-result-debrief-kicker">{{ t('challengeResult.debrief') }}</span>
        <div class="markdown-content" v-html="debrief"></div>
      </article>
    </div>

    <div class="ocf-challenge-result-side">
      <div class="ocf-challenge-result-next">
        <button v-if="expertNext" type="button" class="ocf-challenge-result-another" data-testid="challenge-result-expert" @click="emit('tryExpert')"><Play :size="16" aria-hidden="true" />{{ t('challengeResult.tryExpert') }}</button>
        <router-link to="/challenges" :class="expertNext ? 'ocf-challenge-result-trainers' : 'ocf-challenge-result-another'"><Play v-if="!expertNext" :size="16" aria-hidden="true" />{{ t('challengeResult.another') }}</router-link>
      </div>

      <ChallengeSubscribeForm :submit-label="t('challengeResult.save')" :run-token="runToken" :next-publish-at="nextPublishAt" data-testid="challenge-result-save">
        <template #head>
          <span class="ocf-challenge-result-save-title">{{ t('challengeResult.saveTitle') }}</span>
          <span class="ocf-challenge-result-save-text">{{ t('challengeResult.saveText') }}</span>
        </template>
      </ChallengeSubscribeForm>

      <div class="ocf-challenge-result-share">
        <span class="ocf-challenge-result-share-title">{{ t('challengeResult.shareTitle') }}</span>
        <div class="ocf-challenge-result-share-row">
        <div class="ocf-challenge-result-card-frame">
          <ChallengeResultCard :number="number" :duration="timedDuration" :caption="resultLine" :level="level" />
        </div>
        <div class="ocf-challenge-result-buttons">
          <button type="button" class="ocf-challenge-share ocf-challenge-share--linkedin" data-testid="challenge-share-linkedin" @click="openShare(linkedInUrl, 'linkedin')">{{ t('challengeResult.shareLinkedIn') }}</button>
          <button type="button" class="ocf-challenge-share ocf-challenge-share--facebook" data-testid="challenge-share-facebook" @click="openShare(facebookUrl, 'facebook')">Facebook</button>
          <button type="button" class="ocf-challenge-share ocf-challenge-share--bluesky" data-testid="challenge-share-bluesky" @click="openShare(blueskyUrl, 'bluesky')">Bluesky</button>
          <button type="button" class="ocf-challenge-share ocf-challenge-share--instagram" data-testid="challenge-share-instagram" @click="shareInstagram">Instagram</button>
          <button type="button" class="ocf-challenge-share ocf-challenge-share--copy" data-testid="challenge-copy-link" @click="copyLink">{{ copied ? t('challengeResult.copied') : t('challengeResult.copyLink') }}</button>
          <button v-if="canShare" type="button" class="ocf-challenge-share ocf-challenge-share--copy" data-testid="challenge-share-native" @click="shareNative">{{ t('challengeResult.share') }}</button>
        </div>
        </div>
        <!-- Reserved: Instagram takes no link, so its line is copied for the visitor to paste. -->
        <span class="ocf-challenge-result-hint" role="status">{{ instagramCopied ? t('challengeResult.instagramCopied') : '' }}</span>
      </div>

      <p class="ocf-challenge-result-note">
        <a :href="TRAINER_CTA_URL" target="_blank" rel="noopener" data-testid="challenge-result-trainers" @click="sendChallengeEvent(number, 'trainer_cta')">{{ t('challengeResult.forTrainers') }}</a>.
        <span data-testid="challenge-result-price">{{ t('challengeResult.price', { price: formatCurrency(TRAINER_OFFER.monthly, 'EUR', locale) }) }}</span>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Play } from 'lucide-vue-next'
import { ref, computed, onMounted } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { formatChallengeDuration } from '../../utils/challengeDuration'
import { challengeShareUrl, TRAINER_CTA_URL, TRAINER_OFFER, type ChallengeLevel } from '../../services/domain/challenges/publicChallengeService'
import { formatCurrency } from '../../utils/formatters'
import { renderKillercodaMarkdown } from '../../utils/killercodaMarkdown'
import { sendChallengeEvent, type ShareChannel } from '../../services/domain/challenges/challengeEvents'
import type { ScenarioSessionInfo } from '../../services/domain/scenario'
import ChallengeResultCard from './ChallengeResultCard.vue'
import ChallengeResultSummary from './ChallengeResultSummary.vue'
import ChallengeSubscribeForm from './ChallengeSubscribeForm.vue'

const props = withDefaults(defineProps<{
  number: number
  title: string
  stepCount: number
  info: ScenarioSessionInfo
  /** The finished run's guest token, so the form can keep its time. */
  runToken?: string
  nextPublishAt?: string | null
  /** A two-level challenge's level; none for a one-level challenge. */
  level?: ChallengeLevel
  // The run was the discovery level of a challenge that has an expert one.
  expertNext?: boolean
}>(), { runToken: undefined, nextPublishAt: null, level: undefined, expertNext: false })

const emit = defineEmits<{ tryExpert: [] }>()

const { t, locale } = useTranslations({
  en: {
    challengeResult: {
      penalty: '(+{seconds} s)',
      shareTitle: 'Share your time',
      shareLinkedIn: 'LinkedIn',
      instagramCopied: 'Your line and the link are copied: paste them into your Instagram post or story.',
      saveTitle: 'Keep your result',
      saveText: 'Free. Find your times again and get each new challenge as soon as it is out.',
      save: 'Save',
      solved: 'I solved Labinux\'s Linux challenge #{number}',
      atExpert: 'at Expert level',
      inTime: 'in {duration}',
      hints: 'with no hints | with 1 hint | with {n} hints',
      beat: 'Can you beat that?',
      ask: 'Your turn?',
      copyLink: 'Copy the link',
      copied: 'Link copied',
      share: 'Share',
      another: 'Another challenge',
      tryExpert: 'Try the Expert level',
      debrief: 'Debrief',
      forTrainers: 'Trainer? Create far richer labs for your class',
      price: 'The Trainer plan costs {price} a month, VAT included.'
    }
  },
  fr: {
    challengeResult: {
      penalty: '(+{seconds}\u00a0s)',
      shareTitle: 'Partagez votre temps',
      shareLinkedIn: 'LinkedIn',
      instagramCopied: 'Votre phrase et le lien sont copiés : collez-les dans votre publication ou votre story Instagram.',
      saveTitle: 'Gardez votre résultat',
      saveText: 'Gratuit. Retrouvez vos temps et recevez chaque nouveau défi dès sa sortie.',
      save: 'Sauvegarder',
      solved: 'J\'ai relevé le défi Linux #{number} de Labinux',
      atExpert: 'au niveau Expert',
      inTime: 'en {duration}',
      hints: 'sans indice | avec 1 indice | avec {n} indices',
      beat: 'Vous faites mieux\u00a0?',
      ask: 'Et vous\u00a0?',
      copyLink: 'Copier le lien',
      copied: 'Lien copié',
      share: 'Partager',
      another: 'Un autre défi',
      tryExpert: 'Tenter le niveau Expert',
      debrief: 'Le débriefing',
      forTrainers: 'Formateur\u00a0? Créez des labs bien plus poussés pour votre classe',
      price: 'L\'offre Formateur coûte {price} TTC par mois.'
    }
  }
})

// "Défi 6 réussi en 4 min 12 · 3/3 étapes · 1 indice — Et vous ?", the line to
// share. The time only when ocf-core found it plausible; the hints only when
// it counts them.
const debrief = computed(() => renderKillercodaMarkdown(props.info.scenario_text?.finish_text ?? ''))
const timed = computed(() => props.info.duration_seconds !== undefined && props.info.plausible !== false)
const duration = computed(() => formatChallengeDuration(props.info.duration_seconds ?? 0, locale.value))
// What the card to share shows: no time when it does not count.
const timedDuration = computed(() => timed.value ? duration.value : undefined)
// What the visitor sees: their time, even one too fast to count (the summary
// says so); only a validated time is ever shared.
const measuredDuration = computed(() => props.info.duration_seconds !== undefined ? duration.value : undefined)

// What the hints added to the time, which already counts it: " (+45 s)".
const penaltyNote = computed(() => props.info.penalty_seconds ? ` ${t('challengeResult.penalty', { seconds: props.info.penalty_seconds })}` : '')

// One sentence the visitor posts as their own: what they solved, how, and a
// dare to beat it. An untimed run shares no time, so it asks rather than dares.
const resultLine = computed(() => {
  const hints = props.info.hints_used
  let line = t('challengeResult.solved', { number: props.number })
  if (props.level === 'expert') line += ` ${t('challengeResult.atExpert')}`
  if (timed.value) line += ` ${t('challengeResult.inTime', { duration: duration.value })}`
  if (hints !== undefined) line += `, ${t('challengeResult.hints', hints)}${penaltyNote.value}`
  return `${line}. ${t(timed.value ? 'challengeResult.beat' : 'challengeResult.ask')}`
})

const shareUrl = computed(() => challengeShareUrl(props.number, props.info.result_share, locale.value))
// share-offsite takes a link only; the feed composer takes the text too, and
// draws the link's preview from the URL at its end.
const linkedInUrl = computed(() => `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(`${resultLine.value} ${shareUrl.value}`)}`)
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
.ocf-challenge-result {
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 16px 16px 24px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 32px;
}

.ocf-challenge-result-main,
.ocf-challenge-result-side {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.ocf-challenge-result-side {
  gap: 14px;
}

/* A phone or a tablet: one column, the next level right under the time,
   before the debrief that would push it out of sight. */
@media (max-width: 1023px) {
  .ocf-challenge-result-main,
  .ocf-challenge-result-side {
    display: contents;
  }

  .ocf-challenge-result-next { order: 1; }
  .ocf-challenge-result-debrief { order: 2; }
  .ocf-challenge-result-side > :not(.ocf-challenge-result-next) { order: 3; }
}

/* A computer: two columns, one screen high. The page under the header has a
   fixed height, so the debrief takes what the left column leaves and scrolls
   on its own; nothing on the right goes below the fold. */
@media (min-width: 1024px) {
  .ocf-challenge-result {
    flex: 1 1 0;
    min-height: 0;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    gap: 40px;
  }

  .ocf-challenge-result-main,
  .ocf-challenge-result-side {
    min-height: 0;
  }

  .ocf-challenge-result-debrief {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
  }

  /* A screen too short for the right column scrolls it rather than clip it. */
  .ocf-challenge-result-side {
    overflow-y: auto;
  }
}

.ocf-challenge-result-debrief {
  padding: 20px 24px;
  border: 1px solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-secondary);
}

.ocf-challenge-result-debrief-kicker {
  font-size: var(--font-size-sm);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
}

.ocf-challenge-result-debrief :deep(h1) {
  margin: 6px 0 12px;
  font-size: var(--font-size-xl);
}

.ocf-challenge-result-note {
  margin: 0;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.ocf-challenge-result-note a {
  font-weight: var(--font-weight-bold);
  color: var(--color-link);
}

.ocf-challenge-result-next {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.ocf-challenge-result-another {
  flex: 1.4 1 200px;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 18px;
  border-radius: var(--border-radius-pill);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font-size: var(--font-size-md);
  font-weight: 800;
  text-decoration: none;
}

.ocf-challenge-result-trainers {
  flex: 1 1 160px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 18px;
  border: 2px solid var(--color-primary);
  border-radius: var(--border-radius-pill);
  background: var(--color-bg-primary);
  color: var(--color-link);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
}

.ocf-challenge-result-another:hover,
.ocf-challenge-result-trainers:hover { text-decoration: none; }

.ocf-challenge-result-save-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-challenge-result-save-text {
  font-size: var(--font-size-base);
  line-height: 1.55;
  color: var(--color-text-muted);
}

.ocf-challenge-result-share {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* The card beside its buttons; it shrinks with the column, its words with
   it (ChallengeResultCard). On a phone, the buttons go under it. */
.ocf-challenge-result-share-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: 12px;
}

.ocf-challenge-result-card-frame {
  container-type: inline-size;
}

@media (max-width: 600px) {
  .ocf-challenge-result-share-row {
    grid-template-columns: minmax(0, 1fr);
  }
}

.ocf-challenge-result-share-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-secondary);
}

.ocf-challenge-result-buttons {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.ocf-challenge-share {
  min-height: 38px;
  padding: 6px 10px;
  border: 0;
  border-radius: var(--border-radius-pill);
  font: inherit;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
}

.ocf-challenge-share--linkedin {
  background: var(--color-brand-linkedin);
  color: #ffffff;
}

.ocf-challenge-share--facebook {
  background: var(--color-brand-facebook);
  color: #ffffff;
}

.ocf-challenge-share--bluesky {
  background: var(--color-brand-bluesky);
  color: #ffffff;
}

.ocf-challenge-share--instagram {
  background: var(--color-brand-instagram);
  color: #ffffff;
}

.ocf-challenge-result-hint {
  min-height: 1.5em;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.ocf-challenge-share--copy {
  border: var(--border-width-thin) solid var(--color-border-medium);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
}
</style>
