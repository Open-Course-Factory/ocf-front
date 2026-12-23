<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * One public challenge (/challenges/N), for a visitor without an account: what it
 * is, the start, the lab running in this browser, and the result.
 */
-->

<template>
  <PublicChallengeShell :nav="state === 'result' ? 'none' : 'short'">
    <!-- A running challenge: its number and title, its clock and the way out. -->
    <template v-if="state === 'playing' && challenge" #heading>
      <BrandPill>{{ t('challengePage.kicker', { number: challenge.number }) }}</BrandPill>
      <ChallengeLevelBadge v-if="shownLevel" :level="shownLevel" />
      <span class="ocf-challenge-title">{{ title }}</span>
    </template>
    <template v-if="state === 'playing'" #tools>
      <!-- Waits at 00:00, dimmed, until the terminal opens. -->
      <ScenarioElapsedTimer :started-at="readyAt" :stopped-at="solvedAt" :penalty-seconds="penaltySeconds" variant="pill" />
      <!-- The run's workspace puts its button there. -->
      <span ref="runTools" class="labinux-run-tools"></span>
    </template>
    <template v-if="state === 'playing'" #exit>
      <router-link to="/challenges" class="ocf-challenge-quit" data-testid="challenge-quit">{{ t('challengePage.quit') }}</router-link>
    </template>
    <!-- A challenge not out yet reaches an administrator alone (ocf-core): a preview, all the way through. -->
    <template v-if="isPreview" #notice>
      <span class="ocf-challenge-preview-band" data-testid="challenge-preview-band">
        <Eye :size="16" aria-hidden="true" />
        <strong>{{ t('challengePage.preview', { date: formatDayAtTime(challenge!.publish_at, locale) }) }}</strong>
        <AdminBadge icon-only />
      </span>
    </template>
    <template v-else-if="state === 'playing' && !noticeDismissed" #notice>
      <Check :size="16" aria-hidden="true" />
      <strong>{{ t('challengePage.noAccountTitle') }}</strong>
      <span>{{ t('challengePage.noAccountMore') }}</span>
      <button type="button" class="ocf-challenge-notice-close" :aria-label="t('challengePage.dismiss')" data-testid="challenge-notice-close" @click="dismissNotice"><X :size="16" aria-hidden="true" /></button>
    </template>

    <p v-if="state === 'loading'" class="ocf-challenge-center"><Loader2 :size="16" class="ocf-spin" aria-hidden="true" /></p>

    <!-- A challenge that does not exist, or is not out yet. -->
    <div v-else-if="state === 'missing'" class="ocf-challenge-page">
      <router-link to="/challenges" class="ocf-challenge-back"><ArrowLeft :size="16" aria-hidden="true" />{{ t('challengePage.allChallenges') }}</router-link>
      <section class="ocf-challenge-missing" data-testid="challenge-missing">
        <span class="ocf-challenge-missing-tile"><CalendarDays :size="16" aria-hidden="true" /></span>
        <h1 class="ocf-challenge-missing-title">{{ t('challengePage.missing') }}</h1>
        <p class="ocf-challenge-missing-text">{{ t('challengePage.missingText') }}</p>
        <router-link to="/challenges" class="ocf-challenge-go">{{ t('challengePage.seeChallenges') }}</router-link>
      </section>
    </div>

    <!-- Phones, tablets, Safari, a computer too small: the lab cannot run here.
         The challenge, so the visitor knows what they will come back to, the
         link to come back with, and the mailing list. -->
    <div v-else-if="shownRefusal && challenge" class="ocf-challenge-refused" data-testid="challenge-refused">
      <section class="ocf-challenge-refused-billboard">
        <span class="ocf-challenge-refused-disc" aria-hidden="true"></span>
        <span class="ocf-challenge-refused-kicker">{{ t('challengePage.kicker', { number: challenge.number }) }}</span>
        <h1 class="ocf-challenge-refused-title">{{ headline }}<br><span class="ocf-challenge-refused-accent">{{ t('challengePage.minutes', { minutes: levelInfo?.estimated_minutes ?? challenge.estimated_minutes }) }}</span></h1>
        <p class="ocf-challenge-refused-hook">{{ hook }}</p>
        <!-- Another level may fit this computer. -->
        <ChallengeLevelPicker v-if="levelTooBig && levels.length > 1" v-model="level" :levels="levels" />
      </section>
      <section class="ocf-challenge-refused-why">
        <span class="ocf-challenge-refused-tile"><component :is="shownRefusal === 'memory' ? MemoryStick : shownRefusal === 'browser' ? Globe : Monitor" :size="22" aria-hidden="true" /></span>
        <span class="ocf-challenge-refused-why-title">{{ t(`challengePage.refused.${shownRefusal}.title`) }}</span>
        <span class="ocf-challenge-refused-why-text">{{ otherLevelFits ? t('challengePage.refused.memory.otherLevel') : t(`challengePage.refused.${shownRefusal}.text`) }}</span>
        <div class="ocf-challenge-refused-actions">
          <button type="button" class="ocf-challenge-refused-copy" data-testid="challenge-refused-copy" @click="copyLink"><component :is="copied ? Check : Link" :size="16" aria-hidden="true" />{{ copied ? t('challengePage.copied') : t('challengePage.copyLink') }}</button>
          <a class="ocf-challenge-refused-mail" :href="mailtoUrl" @click="sendChallengeEvent(number, 'share', 'email')"><Mail :size="16" aria-hidden="true" />{{ t('challengePage.mailFriends') }}</a>
        </div>
        <code class="ocf-challenge-refused-url">{{ shareUrl.replace(/^https?:\/\//, '') }}</code>
      </section>
      <!-- No run here, so no time to keep: the address alone, for the next ones. -->
      <ChallengeSubscribeForm :submit-label="t('challengePage.byMailSubmit')" data-testid="challenge-refused-subscribe">
        <template #head>
          <span class="ocf-challenge-refused-why-text">{{ t('challengePage.byMail') }}</span>
        </template>
      </ChallengeSubscribeForm>
      <router-link to="/challenges" class="ocf-challenge-refused-others">{{ t('challengePage.others') }}</router-link>
    </div>

    <ChallengePlayer
      v-else-if="state === 'playing' && run"
      :key="run.run"
      :run="run"
      :title="title"
      :hook="hook"
      :minutes="levelInfo!.estimated_minutes"
      :asked-at="askedAt"
      :tools="runTools"
      @ready="readyAt = $event"
      @solved="solvedAt = $event"
      @penalty="penaltySeconds = $event"
      @completed="onCompleted"
      @ended="onEnded"
      @refused="refuse"
    />

    <ChallengeResult v-else-if="state === 'result' && challenge && result" :number="challenge.number" :title="title" :step-count="levelInfo!.step_count" :level="shownLevel" :info="result" :run-token="isPreview ? undefined : resultRunToken" :next-publish-at="nextPublishAt" :expert-next="level === 'discovery' && levels.some(l => l.level === 'expert')" @try-expert="tryExpert" />

    <!-- The intro, and what is left when a run ends early: the same page, so a relaunch starts from here. -->
    <div v-else-if="challenge" class="ocf-challenge-page" data-testid="challenge-intro">
      <router-link to="/challenges" class="ocf-challenge-back"><ArrowLeft :size="16" aria-hidden="true" />{{ t('challengePage.allChallenges') }}</router-link>
      <!-- A shared result's link (?r=, checked by ocf-core): the page opens on
           that result, as its preview card shows it, and the start beats its time. -->
      <section v-if="sharedDuration" class="ocf-challenge-shared" data-testid="challenge-shared-result">
        <ChallengeResultSummary :number="challenge.number" :title="title" :step-count="sharedLevel!.step_count" :duration="sharedDuration" :hints-used="challenge.shared_result?.hints" :level="levels.length > 1 ? sharedLevel!.level : undefined" />
        <ChallengeResultCard class="ocf-challenge-shared-card" :number="challenge.number" :duration="sharedDuration" :level="sharedLevel!.level" />
      </section>
      <ChallengeBillboard :challenge="{ ...challenge, ...levelInfo }" :availability="availability" :heading-tag="sharedDuration ? 'h2' : 'h1'">
        <template #meta>
          <ChallengeLevelPicker v-if="levels.length > 1" v-model="level" :levels="levels" :disabled="starting" />
          <span v-else class="ocf-challenge-meta">{{ t('challengePage.meta', { steps: challenge.step_count, minutes: challenge.estimated_minutes }) }}</span>
        </template>
        <template #status>
          <!-- Reserved: why the last run ended, or why a start was refused.
               It holds its height, so the button never moves. -->
          <div class="ocf-challenge-status" role="status" data-testid="challenge-start-status">
            <span v-if="ended || startStatus" class="ocf-challenge-status-note" :data-testid="ended && !startStatus ? 'challenge-ended' : undefined">
              <Info :size="16" aria-hidden="true" />{{ startStatus || t(`challengePage.ended.${ended}`) }}
            </span>
          </div>
        </template>
        <template #actions>
          <button type="button" class="ocf-challenge-go ocf-challenge-go--lg" :disabled="blocked || starting" data-testid="challenge-start" @click="startRun">
            <component :is="starting ? Loader2 : Play" :size="16" :class="{ 'ocf-spin': starting }" aria-hidden="true" />{{ goLabel }}
          </button>
        </template>
        <template #below>
          <span class="ocf-challenge-meta">{{ t('challengePage.noAccount') }}</span>
        </template>
      </ChallengeBillboard>
      <!-- What the visitor needs to know before starting: three facts, no more. -->
      <ul class="ocf-challenge-facts">
        <li v-for="fact in FACTS" :key="fact.key" class="ocf-challenge-fact">
          <span class="ocf-challenge-fact-tile"><component :is="fact.icon" :size="20" aria-hidden="true" /></span>
          <span class="ocf-challenge-fact-text">
            <span class="ocf-challenge-fact-title">{{ t(`challengePage.facts.${fact.key}.title`) }}</span>
            <span class="ocf-challenge-fact-body">{{ t(`challengePage.facts.${fact.key}.text`) }}</span>
          </span>
        </li>
      </ul>
    </div>
    <!-- From the click: the player goes on with it, in the console's place. -->
    <ScenarioProvisioningOverlay v-if="asked" fullscreen :preparation="asked" :title="preparationTitle" :note="preparationNote" />
  </PublicChallengeShell>
</template>

<script setup lang="ts">
import { ArrowLeft, CalendarDays, Check, CircleCheck, Eye, Globe, Info, Link, Loader2, Mail, MemoryStick, Monitor, Play, Terminal, Timer, X } from 'lucide-vue-next'
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { formatChallengeDuration } from '../../utils/challengeDuration'
import { formatDayAtTime } from '../../utils/formatters'
import { useRoute, useRouter } from 'vue-router'
import { useTranslations } from '../../composables/useTranslations'
import {
  publicChallengeService, challengeText, challengeShareUrl, challengeLevels, challengeLevel, isPublished,
  type PublicChallenge, type ChallengeAvailability, type ChallengeLevel
} from '../../services/domain/challenges/publicChallengeService'
import { scenarioSessionService, type ScenarioSessionInfo } from '../../services/domain/scenario'
import { saveGuestRun, clearGuestRun, loadGuestRun, guestRunExpired, type GuestRun } from '../../services/auth/guestRun'
import { computerTooSmall, deviceClass, localMachineUnavailable, type LocalMachineUnavailable } from '../../services/domain/terminal/localMachineFit'
import { recordChallengeView, sendChallengeEvent } from '../../services/domain/challenges/challengeEvents'
import { warmUpLocalMachine } from '../../services/domain/terminal/localMachine'
import { localeAskedByLink } from '../../services/core/storage'
import PublicChallengeShell from '../Challenges/PublicChallengeShell.vue'
import ScenarioProvisioningOverlay from '../Terminal/ScenarioProvisioningOverlay.vue'
import ChallengePlayer from '../Challenges/ChallengePlayer.vue'
import ChallengeResult from '../Challenges/ChallengeResult.vue'
import ChallengeSubscribeForm from '../Challenges/ChallengeSubscribeForm.vue'
import BrandPill from '../UI/BrandPill.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import { useChallengeLaunch } from '../../composables/useChallengeLaunch'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import ChallengeBillboard from '../Challenges/ChallengeBillboard.vue'
import ChallengeLevelPicker from '../Challenges/ChallengeLevelPicker.vue'
import ChallengeLevelBadge from '../Challenges/ChallengeLevelBadge.vue'
import ChallengeResultCard from '../Challenges/ChallengeResultCard.vue'
import ChallengeResultSummary from '../Challenges/ChallengeResultSummary.vue'
import ScenarioElapsedTimer from '../Terminal/ScenarioElapsedTimer.vue'

type State = 'loading' | 'missing' | 'refused' | 'intro' | 'playing' | 'result'
type Ended = 'expired' | 'setup_failed' | 'other_tab' | 'lost' | 'machine' | 'too_slow'

const { t, locale } = useTranslations({
  en: {
    challengePage: {
      missing: 'This challenge doesn\'t exist, or isn\'t out yet.',
      missingText: 'A new challenge comes out every week. Meanwhile, every previous challenge stays open.',
      seeChallenges: 'See the challenges',
      allChallenges: 'All challenges',
      meta: '{steps} steps · about {minutes} min',
      kicker: 'Challenge #{number}',
      minutes: '{minutes} minutes.',
      quit: 'Quit',
      noAccountTitle: 'No account needed.',
      noAccountMore: 'You can save your time at the end, if you want.',
      start: 'Take the challenge',
      restart: 'Start again',
      beatTime: 'Beat this time',
      fullIn: 'Full, retry in {seconds} s',
      fullNow: 'Full right now',
      closedGo: 'Come back a little later',
      noAccount: 'No account needed. The lab runs in your browser, on a computer.',
      closed: 'The challenges are closed for now.',
      tooMany: 'You started many challenges in a short time. Try again in a few minutes.',
      notInBrowser: 'This challenge cannot run in a browser.',
      startFailed: 'The challenge could not start. Try again.',
      ended: {
        expired: 'Time is up for this challenge. You can start it again.',
        setup_failed: 'The machine could not be prepared. You can start it again.',
        other_tab: 'This challenge is open in another tab.',
        lost: 'The page was reloaded, so the machine stopped. You can start it again.',
        machine: 'The machine in your browser stopped. You can start it again.',
        too_slow: 'Your computer took too long to start the machine. Close the applications and tabs you do not need, then start the challenge again.'
      },
      facts: {
        machine: { title: 'A Debian machine in your browser', text: 'A light Debian starts on your computer, with the tools of the challenge. Nothing to install.' },
        check: { title: 'A check at every step', text: 'The Verify button tells you right away whether the fault is fixed.' },
        clock: { title: 'A time measured by our servers', text: 'The clock starts when your terminal opens, not before.' }
      },
      refused: {
        device: { title: 'This challenge is played on a computer', text: 'The Linux machine starts in your browser, and the browser on this phone or tablet cannot run it. Open this link on a computer, with Chrome or Firefox.' },
        browser: { title: 'This browser can\'t start the machine', text: 'This browser can\'t run the Linux machine yet. Open this link with Chrome or Firefox.' },
        memory: { title: 'This challenge needs more memory', text: 'The Linux machine needs more memory than this device has. Open this link on another computer.', otherLevel: 'This level needs more memory than this device has. Choose the other level, or open this link on another computer.' }
      },
      others: 'See the other challenges',
      copyLink: 'Copy the link',
      copied: 'Link copied',
      dismiss: 'Close',
      preview: 'Preview: this challenge is not out yet (it opens on {date}).',
      mailFriends: 'Share with friends',
      byMail: 'Get each challenge by email, to take it on a computer.',
      byMailSubmit: 'Get the challenges',
      mailSubject: 'A Linux challenge to take on a computer',
      mailBody: 'Hi,\n\nHere is a Labinux challenge: {title}\n{hook}\n\nA Linux machine starts in the browser, with no account and nothing to install. It takes about {minutes} minutes, on a computer.\n\n{url}\n'
    }
  },
  fr: {
    challengePage: {
      missing: 'Ce défi n\'existe pas, ou il n\'est pas encore sorti.',
      missingText: 'Un nouveau défi sort chaque semaine. En attendant, tous les défis précédents restent ouverts.',
      seeChallenges: 'Voir les défis',
      allChallenges: 'Tous les défis',
      meta: '{steps} étapes · environ {minutes} min',
      kicker: 'Défi #{number}',
      minutes: '{minutes} minutes.',
      quit: 'Quitter',
      noAccountTitle: 'Pas besoin de compte.',
      noAccountMore: 'Vous pourrez sauvegarder votre temps à la fin, si vous le souhaitez.',
      start: 'Relever le défi',
      restart: 'Relancer le défi',
      beatTime: 'Battre ce temps',
      fullIn: 'Complet, réessayez dans {seconds} s',
      fullNow: 'Complet pour le moment',
      closedGo: 'Revenez un peu plus tard',
      noAccount: 'Pas besoin de compte. Le lab tourne dans votre navigateur, sur un ordinateur.',
      closed: 'Les défis sont fermés pour le moment.',
      tooMany: 'Vous avez lancé beaucoup de défis en peu de temps. Réessayez dans quelques minutes.',
      notInBrowser: 'Ce défi ne peut pas tourner dans un navigateur.',
      startFailed: 'Le défi n\'a pas pu démarrer. Réessayez.',
      ended: {
        expired: 'Le temps de ce défi est écoulé. Vous pouvez le relancer.',
        setup_failed: 'La machine n\'a pas pu être préparée. Vous pouvez relancer le défi.',
        other_tab: 'Ce défi est ouvert dans un autre onglet.',
        lost: 'La page a été rechargée et la machine s\'est arrêtée. Vous pouvez relancer le défi.',
        machine: 'La machine de votre navigateur s\'est arrêtée. Vous pouvez relancer le défi.',
        too_slow: 'Votre ordinateur a mis trop de temps à démarrer la machine. Fermez les applications et les onglets dont vous n\'avez pas besoin, puis relancez le défi.'
      },
      facts: {
        machine: { title: 'Une machine Debian dans votre navigateur', text: 'Une Debian allégée démarre sur votre ordinateur, avec les outils du défi. Rien à installer.' },
        check: { title: 'Une vérification à chaque étape', text: 'Le bouton Vérifier vous dit tout de suite si la panne est réparée.' },
        clock: { title: 'Un temps mesuré par nos serveurs', text: 'Le chrono part quand votre terminal s\'ouvre, pas avant.' }
      },
      refused: {
        device: { title: 'Ce défi se joue sur ordinateur', text: 'La machine Linux démarre dans votre navigateur, et le navigateur de ce téléphone ou de cette tablette ne peut pas la lancer. Ouvrez ce lien sur un ordinateur, avec Chrome ou Firefox.' },
        browser: { title: 'Ce navigateur ne peut pas lancer la machine', text: 'Ce navigateur ne fait pas encore tourner la machine Linux. Ouvrez ce lien avec Chrome ou Firefox.' },
        memory: { title: 'Il manque de la mémoire pour ce défi', text: 'La machine Linux a besoin de plus de mémoire que cet appareil n\'en offre. Ouvrez ce lien sur un autre ordinateur.', otherLevel: 'Ce niveau a besoin de plus de mémoire que cet appareil n\'en offre. Choisissez l\'autre niveau, ou ouvrez ce lien sur un autre ordinateur.' }
      },
      others: 'Voir les autres défis',
      copyLink: 'Copier le lien',
      copied: 'Lien copié',
      dismiss: 'Fermer',
      preview: 'Aperçu\u00a0: ce défi n\'est pas encore sorti (ouverture le {date}).',
      mailFriends: 'Partager avec des amis',
      byMail: 'Recevez chaque défi par e-mail, pour le faire sur un ordinateur.',
      byMailSubmit: 'Recevoir les défis',
      mailSubject: 'Un défi Linux à relever sur ordinateur',
      mailBody: 'Bonjour,\n\nVoici un défi Labinux : {title}\n{hook}\n\nUne machine Linux démarre dans le navigateur, sans compte et sans rien installer. Il suffit d\'un ordinateur et d\'environ {minutes} minutes.\n\n{url}\n'
    }
  }
})

// The three facts under the intro's billboard.
const FACTS = [
  { key: 'machine', icon: Terminal },
  { key: 'check', icon: CircleCheck },
  { key: 'clock', icon: Timer }
]

const route = useRoute()
const router = useRouter()
const number = Number(route.params.number)

// A link shared from an English page carries ?lang=en: a visitor who never
// chose a language reads the challenge in the sharer's. Not saved.
const linkLocale = localeAskedByLink(route.query.lang)
if (linkLocale) locale.value = linkLocale

const state = ref<State>('loading')
const runTools = ref<HTMLElement | null>(null)
const challenge = ref<PublicChallenge | null>(null)
const availability = ref<ChallengeAvailability | null>(null)
const run = ref<GuestRun | null>(null)
const result = ref<ScenarioSessionInfo | null>(null)
const ended = ref<Ended | null>(null)
const refusal = ref<LocalMachineUnavailable | null>(null)
const starting = ref(false)
const startStatus = ref('')
const retryIn = ref(0)
const copied = ref(false)
const readyAt = ref<string | null>(null)
const solvedAt = ref<string | null>(null)
const penaltySeconds = ref(0)
// The level the start starts: discovery unless the visitor, a shared result
// or the site's link (?level=expert) asked for expert and the challenge has it.
const level = ref<ChallengeLevel>('discovery')
const levels = computed(() => challenge.value ? challengeLevels(challenge.value) : [])
const levelInfo = computed(() => challenge.value ? challengeLevel(challenge.value, level.value) : null)
// The shared result's own level, whichever the visitor picks after.
const sharedLevel = computed(() => challenge.value ? challengeLevel(challenge.value, challenge.value.shared_result?.level) : null)
// ocf-core says how much memory a level's machines take: a computer too small
// for the chosen level is refused before its start, and may pick another. The
// player checks again once the run says: the only check with an ocf-core that
// does not say.
const levelTooBig = computed(() => state.value === 'intro' && computerTooSmall(levelInfo.value?.memory_mib))
const shownRefusal = computed(() => levelTooBig.value ? 'memory' : state.value === 'refused' ? refusal.value : null)
const otherLevelFits = computed(() => levelTooBig.value && levels.value.some(l => !computerTooSmall(l.memory_mib)))
// One refusal per visit, however often the visitor looks at the level again.
watch(levelTooBig, () => sendChallengeEvent(number, 'refused', 'memory'), { once: true })
// The level named on the run and its result: only when there was a choice.
const shownLevel = computed(() => levels.value.length > 1 ? level.value : undefined)

// ocf-core hands a challenge not out yet to administrators alone: for anyone
// else, a publish date ahead of this clock is only a clock running late.
const { isAdmin } = useAdminViewMode()
const isPreview = computed(() => isAdmin.value && !!challenge.value && !isPublished(challenge.value))

const title = computed(() => challenge.value ? challengeText(challenge.value, 'title', locale.value) : '')
// A shared link's time, once ocf-core checked its signature: the time to beat.
const sharedDuration = computed(() => challenge.value?.shared_result ? formatChallengeDuration(challenge.value.shared_result.seconds, locale.value) : undefined)
const hook = computed(() => challenge.value ? challengeText(challenge.value, 'hook', locale.value) : '')
// A headline is a sentence: the title, closed by a full stop.
const headline = computed(() => /[.!?…]$/.test(title.value) ? title.value : `${title.value}.`)
const shareUrl = computed(() => challengeShareUrl(number, undefined, locale.value))

// No start while every machine is taken (until the wait the server gave runs
// out) or while the challenges are closed.
const blocked = computed(() => retryIn.value > 0 || availability.value?.state === 'closed')
const goLabel = computed(() => {
  if (retryIn.value > 0) return t('challengePage.fullIn', { seconds: retryIn.value })
  if (availability.value?.state === 'closed') return t('challengePage.closedGo')
  if (ended.value) return t('challengePage.restart')
  // A shared time is beaten on its own level only.
  return sharedDuration.value && level.value === sharedLevel.value?.level ? t('challengePage.beatTime') : t('challengePage.start')
})
// A link alone looks like spam: the mail says what the challenge is.
const mailtoUrl = computed(() => {
  const body = t('challengePage.mailBody', { title: headline.value, hook: hook.value, minutes: challenge.value?.estimated_minutes ?? '', url: shareUrl.value })
  return `mailto:?subject=${encodeURIComponent(t('challengePage.mailSubject'))}&body=${encodeURIComponent(body)}`
})

// The "no account" band, until the visitor closes it once.
const NOTICE_KEY = 'ocf-challenge-notice-dismissed'
const noticeDismissed = ref(localStorage.getItem(NOTICE_KEY) === '1')
function dismissNotice() {
  noticeDismissed.value = true
  localStorage.setItem(NOTICE_KEY, '1')
}

function refuse(why: LocalMachineUnavailable) {
  endRun()
  refusal.value = why
  state.value = 'refused'
  sendChallengeEvent(number, 'refused', why)
}

// When the visitor clicked: the preparation's clock counts from there.
const askedAt = ref(0)
const { asked, title: preparationTitle, note: preparationNote } = useChallengeLaunch(() => title.value, () => (starting.value ? askedAt.value : null))

async function startRun() {
  if (levelTooBig.value) return
  askedAt.value = Date.now()
  starting.value = true
  sessionStorage.removeItem(RESULT_KEY)
  await endRun()
  startStatus.value = ''
  try {
    const started = await publicChallengeService.start(number, deviceClass(), locale.value, level.value)
    run.value = { number, run: started.session_id, token: started.token, expiresAt: started.expires_at }
    readyAt.value = null
    solvedAt.value = null
  penaltySeconds.value = 0
    saveGuestRun(run.value)
    ended.value = null
    state.value = 'playing'
  } catch (err: any) {
    startStatus.value = startRefusal(err)
  } finally {
    starting.value = false
  }
}

// From a discovery result: the same challenge again, one level up. The intro
// shows the start, and says why if it is refused (full, too many runs).
function tryExpert() {
  level.value = 'expert'
  state.value = 'intro'
  startRun()
}

function startRefusal(err: any): string {
  const status = err.response?.status
  if (status === 404) state.value = 'missing'
  if (status === 409) return t('challengePage.notInBrowser')
  if (status === 429) return t('challengePage.tooMany')
  // Full: the button itself counts down ("Complet, réessayez dans 42 s").
  if (status === 503 && err.response?.data?.state === 'full') {
    countDown(Number(err.response.data.retry_after) || 60)
    return ''
  }
  if (status === 503) return t('challengePage.closed')
  return t('challengePage.startFailed')
}

let retryTimer: ReturnType<typeof setInterval> | null = null
function countDown(seconds: number) {
  retryIn.value = seconds
  if (retryTimer) clearInterval(retryTimer)
  retryTimer = setInterval(() => {
    retryIn.value--
    if (retryIn.value <= 0 && retryTimer) clearInterval(retryTimer)
  }, 1000)
}

// The finished run's guest token, kept in memory for the result's form: it
// lets ocf-core keep this run's time once the address is confirmed.
const resultRunToken = ref<string | undefined>()
const nextPublishAt = ref<string | null>(null)

function onCompleted(info: ScenarioSessionInfo) {
  const kept: KeptResult = { info, level: level.value, runToken: run.value?.token }
  sessionStorage.setItem(RESULT_KEY, JSON.stringify(kept))
  showResult(kept)
  clearGuestRun()
  run.value = null
}

// The finished run's result, kept for this tab: a reload opens on it again
// rather than on the intro. Leaving the page forgets it.
interface KeptResult { info: ScenarioSessionInfo; level: ChallengeLevel; runToken?: string }
const RESULT_KEY = `ocf-challenge-result-${number}`

function keptResult(): KeptResult | null {
  try {
    return JSON.parse(sessionStorage.getItem(RESULT_KEY) ?? 'null')
  } catch {
    return null
  }
}

function showResult(kept: KeptResult) {
  resultRunToken.value = kept.runToken
  publicChallengeService.list().then(list => { nextPublishAt.value = list.next_publish_at }).catch(() => {})
  result.value = kept.info
  level.value = kept.level
  state.value = 'result'
}

function onEnded(why: Ended) {
  endRun()
  ended.value = why
  state.value = 'intro'
}

// A run left unfinished gives its machine back at once rather than at its TTL.
// Its token is forgotten once the abandon is sent: the interceptor reads it then.
async function endRun() {
  const left = run.value
  run.value = null
  if (!left) return
  await scenarioSessionService.abandonSession(left.run).catch(() => {})
  if (loadGuestRun()?.run === left.run) clearGuestRun()
}

watch(guestRunExpired, (expired) => { if (expired && state.value === 'playing') onEnded('expired') })

async function copyLink() {
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    copied.value = true
    sendChallengeEvent(number, 'share', 'copy')
  } catch {
    // No clipboard: the email link stays.
  }
}

onMounted(async () => {
  try {
    challenge.value = await publicChallengeService.get(number, typeof route.query.r === 'string' ? route.query.r : undefined)
  } catch {
    state.value = 'missing'
    return
  }
  level.value = challenge.value.shared_result ? sharedLevel.value!.level : challengeLevel(challenge.value, route.query.level).level
  // A preview counts as no visit: the challenge has no public yet.
  if (!isPreview.value) recordChallengeView(number)
  const kept = keptResult()
  if (kept) return showResult(kept)
  const unavailable = localMachineUnavailable()
  if (unavailable) return refuse(unavailable)
  state.value = 'intro'
  warmUpLocalMachine()
  availability.value = await publicChallengeService.availability().catch(() => null)
  if (availability.value?.state === 'full') countDown(availability.value.retry_after || 60)
  // The visitor already clicked "Relever le défi" on the list or the site:
  // start, rather than ask again, unless the challenge has two levels and the
  // link names none: then the intro asks which one. A refused start stays on
  // the intro, which says why; the query is dropped so a reload shows the intro.
  const levelChosen = levels.value.length < 2 || route.query.level !== undefined
  if (route.query.start !== undefined) {
    router.replace({ query: {} })
    if (levelChosen && !blocked.value) startRun()
  }
})

onBeforeUnmount(() => {
  sessionStorage.removeItem(RESULT_KEY)
  if (retryTimer) clearInterval(retryTimer)
  if (state.value === 'playing') endRun()
})
</script>

<style scoped>
.labinux-run-tools {
  display: contents;
}

.ocf-challenge-center {
  text-align: center;
  padding: var(--spacing-2xl);
  color: var(--color-text-muted);
}

/* A shared result above the board: its words left, its card right, stacked on a narrow screen. */
.ocf-challenge-shared {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 32px 48px;
  padding: 8px 0 16px;
}

.ocf-challenge-shared > :first-child { flex: 1 1 420px; }

.ocf-challenge-shared-card { flex: 1 1 380px; max-width: 520px; }

/* The intro and missing boards' column: 1320 px, 20 px between blocks. */
.ocf-challenge-page {
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 24px 16px 40px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.ocf-challenge-back {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.ocf-challenge-meta {
  font-size: var(--font-size-control);
  color: #94a3b8;
}

/* Reserved: holds its height whether it says anything or not. */
.ocf-challenge-status {
  min-height: 46px;
  display: flex;
  align-items: center;
}

.ocf-challenge-status-note {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border: var(--border-width-thin) solid rgba(250, 204, 21, 0.35);
  border-radius: var(--border-radius-lg);
  background: rgba(250, 204, 21, 0.12);
  color: #fde68a;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
}

/* The gradient call to action, as a button or a link. */
.ocf-challenge-go {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px 26px;
  border: 0;
  border-radius: var(--border-radius-pill);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font: inherit;
  font-size: var(--font-size-lg);
  font-weight: 800;
  text-decoration: none;
  cursor: pointer;
}

.ocf-challenge-go:hover { text-decoration: none; color: var(--color-on-brand); }

.ocf-challenge-go--lg {
  min-width: 260px;
  padding: 15px 28px;
  font-size: 18px;
}

.ocf-challenge-go:disabled {
  background: rgba(255, 255, 255, 0.12);
  color: #cbd5e1;
  cursor: not-allowed;
}

.ocf-challenge-facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ocf-challenge-fact {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 18px 20px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-xs);
}

.ocf-challenge-fact-tile,
.ocf-challenge-missing-tile,
.ocf-challenge-refused-tile {
  flex: 0 0 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-lg);
  background: var(--color-primary-bg);
  color: var(--color-link);
}

.ocf-challenge-fact-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ocf-challenge-fact-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-challenge-fact-body {
  font-size: var(--font-size-control);
  line-height: 1.5;
  color: var(--color-text-muted);
}

/* Missing. */
.ocf-challenge-missing {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 48px 40px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
}

.ocf-challenge-missing-tile {
  flex-basis: 48px;
  width: 48px;
  height: 48px;
}

.ocf-challenge-missing-title {
  margin: 0;
  font-size: 32px;
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-text-primary);
}

.ocf-challenge-missing-text {
  max-width: 620px;
  margin: 0;
  font-size: var(--font-size-lg);
  line-height: 1.55;
  color: var(--color-text-muted);
}

/* Refused: the phone board's column, centred on a larger screen. */
.ocf-challenge-refused {
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
  padding: 18px 0 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.ocf-challenge-refused-billboard {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 22px 20px;
  border-radius: 18px;
  background: var(--color-billboard-bg);
  color: var(--color-billboard-text);
}

.ocf-challenge-refused-billboard > * { position: relative; }

.ocf-challenge-refused-billboard > .ocf-challenge-refused-disc {
  position: absolute;
  right: -70px;
  top: -80px;
  width: 200px;
  height: 200px;
  border-radius: var(--border-radius-full);
  background: var(--gradient-brand);
  opacity: 0.35;
}

.ocf-challenge-refused-kicker {
  align-self: flex-start;
  padding: 5px 10px;
  border-radius: var(--border-radius-pill);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.ocf-challenge-refused-title {
  margin: 0;
  font-size: 28px;
  line-height: 1.08;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-billboard-text);
}

.ocf-challenge-refused-accent { color: var(--color-billboard-accent); }

.ocf-challenge-refused-hook {
  margin: 0;
  font-size: var(--font-size-base);
  line-height: 1.5;
  color: var(--color-billboard-muted);
}

.ocf-challenge-refused-why {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 18px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
}

.ocf-challenge-refused-tile {
  flex-basis: 44px;
  width: 44px;
  height: 44px;
}

.ocf-challenge-refused-why-title {
  font-size: var(--font-size-xl);
  line-height: 1.25;
  font-weight: 800;
  color: var(--color-text-primary);
}

.ocf-challenge-refused-why-text {
  font-size: var(--font-size-base);
  line-height: 1.55;
  color: var(--color-text-muted);
}

.ocf-challenge-refused-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}

.ocf-challenge-refused-copy,
.ocf-challenge-refused-mail {
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  border-radius: var(--border-radius-pill);
  font: inherit;
  font-size: var(--font-size-md);
  text-decoration: none;
  cursor: pointer;
}

.ocf-challenge-refused-copy {
  border: 0;
  background: var(--color-primary);
  color: var(--color-white);
  font-weight: var(--font-weight-bold);
}

.ocf-challenge-refused-mail {
  border: var(--border-width-thin) solid var(--color-border-medium);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.ocf-challenge-refused-url {
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  text-align: center;
}

.ocf-challenge-refused-others {
  align-self: center;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

/* The header of a running challenge. */
.ocf-challenge-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-challenge-quit {
  padding: 12px 6px;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.ocf-challenge-quit:hover {
  color: var(--color-text-primary);
}

.ocf-challenge-preview-band {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.ocf-challenge-notice-close {
  margin-left: auto;
  min-width: 32px;
  min-height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: var(--border-radius-full);
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.ocf-challenge-notice-close:hover {
  background: var(--color-success-border);
}

/* A phone: the header keeps the challenge's number, not its title. */
@media (max-width: 600px) {
  .ocf-challenge-title {
    display: none;
  }
}
/* A lucide icon here takes its size from the box's font-size. */
.ocf-challenge-missing-tile svg,
.ocf-challenge-center svg {
  width: 1em;
  height: 1em;
}

</style>
