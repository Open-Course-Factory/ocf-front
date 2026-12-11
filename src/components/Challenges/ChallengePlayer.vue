<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A visitor's run of a public challenge, in the same workspace as an
 * account's: what a challenge adds is its headline and alert, its clock, the
 * cheer once it is solved, and the end of the run when its machine goes. It
 * knows no account: every call goes to the run's own routes, which take the
 * guest token (guestRun.ts).
 */
-->

<template>
  <RunWorkspace
    :run="labRun"
    :terminal="consoleInfo"
    is-active
    :console-title="machineName"
    bare-console
    fixed-panel
    audience="public"
    :lab-title="title"
    :preparation-note="t('challengePlayer.clockNote')"
    @session-expired="finish(() => emit('ended', 'expired'))"
    @session-completed="completing = true; readInfo()"
    @hint-revealed="readPenalty"
  >
    <template #instructions-banner>
      <Billboard class="ocf-challenge-player-billboard">
        <p class="ocf-billboard-title">{{ headline }} <span class="ocf-billboard-accent">{{ t('challengePlayer.minutes', { minutes }) }}</span></p>
        <p class="ocf-billboard-text">{{ hook }}</p>
      </Billboard>
      <!-- The commander's whole alert, folded: the hook above is its summary. -->
      <details v-if="alert" class="ocf-challenge-alert" data-testid="challenge-alert">
        <summary>{{ t('challengePlayer.readAlert') }}</summary>
        <div class="markdown-content" v-html="alert"></div>
      </details>
    </template>
    <!-- The lab is solved: the panel says so, and counts down to the result,
         so the jump to it does not look like a crash. -->
    <template v-if="completing" #instead-of-instructions>
      <section ref="doneRef" class="ocf-challenge-done" role="status" data-testid="challenge-done">
        <span class="ocf-challenge-done-confetti" aria-hidden="true"><i v-for="n in 14" :key="n"></i></span>
        <span class="ocf-challenge-done-mark" aria-hidden="true"><Check :size="44" :stroke-width="3" /></span>
        <span class="ocf-challenge-done-title">{{ t('challengePlayer.doneTitle') }}</span>
        <span class="ocf-challenge-done-text">{{ doneText }}</span>
        <button type="button" class="ocf-challenge-done-go" :disabled="!solved" data-testid="challenge-done-go" @click="showResult">{{ t('challengePlayer.doneGo') }}</button>
        <button v-if="tick" type="button" class="ocf-challenge-done-stay" data-testid="challenge-done-stay" @click="stayHere">{{ t('challengePlayer.doneStay') }}</button>
      </section>
    </template>
  </RunWorkspace>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { describeRun } from '../../services/domain/terminal/runDescriptor'
import { Check } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { scenarioSessionService, type ScenarioSessionInfo } from '../../services/domain/scenario'
import { useLabRun } from '../../composables/useLabRun'
import { onThisClock } from '../../utils/serverClock'
import { localMachineUnavailable, runMemoryMiB, type LocalMachineUnavailable } from '../../services/domain/terminal/localMachineFit'
import type { GuestRun } from '../../services/auth/guestRun'
import RunWorkspace from '../Run/RunWorkspace.vue'
import Billboard from '../UI/Billboard.vue'
import { renderKillercodaMarkdown } from '../../utils/killercodaMarkdown'

const props = defineProps<{ run: GuestRun; title: string; hook: string; minutes: number }>()

const emit = defineEmits<{
  // The run's time starts (its console opened): the page's clock counts from here.
  ready: [readyAt: string]
  // Solved: the page's clock stops at that time, before the result shows.
  solved: [completedAt: string]
  // What the hints revealed add to the run's time so far, from ocf-core.
  penalty: [seconds: number]
  completed: [info: ScenarioSessionInfo]
  // Why the run cannot go on: its time is up, its setup failed, another tab
  // has its machine, or the machine was lost with a reload or died.
  ended: [why: 'expired' | 'setup_failed' | 'other_tab' | 'lost' | 'machine']
  refused: [why: LocalMachineUnavailable]
}>()

const { t } = useTranslations({
  en: {
    challengePlayer: {
      clockNote: 'The clock starts when your terminal opens.',
      machine: 'Your machine',
      minutes: '{minutes} minutes.',
      doneTitle: 'Well done, challenge solved!',
      doneIn: 'Your result in {seconds} s.',
      doneReading: 'Your time is being counted…',
      doneStayed: 'Your terminal stays open. Your result is waiting for you.',
      doneGo: 'See my result',
      doneStay: 'Stay here',
      readAlert: 'Read the full alert'
    }
  },
  fr: {
    challengePlayer: {
      clockNote: 'Le chrono part quand votre terminal s\'ouvre.',
      machine: 'Votre machine',
      minutes: '{minutes} minutes.',
      doneTitle: 'Bravo, défi réussi\u00a0!',
      doneIn: 'Votre résultat s\'affiche dans {seconds}\u00a0s.',
      doneReading: 'Calcul de votre temps…',
      doneStayed: 'Votre terminal reste ouvert. Votre résultat vous attend.',
      doneGo: 'Voir mon résultat',
      doneStay: 'Rester ici',
      readAlert: "Lire l'alerte en entier"
    }
  }
})

const completing = ref(false)
// The run's terminal, once ocf-core names it.
const terminal = ref('')
const consoleInfo = computed(() => terminal.value
  ? { session_id: terminal.value, state: 'running', expires_at: props.run.expiresAt }
  : null)

// A visitor's run: easily started again, so its machine goes with the page and
// one that is lost ends the run.
const labRun = useLabRun({
  terminal: () => terminal.value,
  page: {
    token: () => props.run.token,
    isActive: () => true,
    freesMachine: true,
    withoutInternet: true,
    withoutDesktop: true,
    rebuild: () => finish(() => emit('ended', 'lost')),
    // ocf-core ending the agent may be the run completing or expiring: read it.
    reload: () => readInfo().then(() => finish(() => emit('ended', 'expired'))),
    // The page gives back any run that ends.
    giveBack: () => {}
  }
})
// Just started, before its first read.
Object.assign(labRun, { id: props.run.run, status: 'provisioning', phase: 'terminal_creation' })
watch(() => labRun.ended, end => {
  if (end) finish(() => emit('ended', end.reason === 'open_elsewhere' ? 'other_tab' : 'machine'))
})

// The billboard's headline is a sentence: the title, closed by a full stop.
const headline = computed(() => /[.!?…]$/.test(props.title) ? props.title : `${props.title}.`)

// The card says the machine's name, as its prompt does, once ocf-core gives it.
const machineName = computed(() => labRun.info?.hostname || t('challengePlayer.machine'))

// Each read is a light GET; a shorter wait opens the console sooner once setup ends.
const POLL_MS = 1000
let over = false
let readyAt: string | null = null

// Reads the run until it is ready (setup done, console opened: ready_at), and
// once more when the panel says it is completed, for its time.
async function readInfo() {
  if (over) return
  let run: ScenarioSessionInfo
  try {
    run = await scenarioSessionService.getSessionInfo(props.run.run)
  } catch {
    // A refused token (401) is the page's to show (guestRunExpired); anything else is retried.
    return labRun.readAgainIn(POLL_MS, readInfo)
  }
  if (over) return
  // The console's opening on this computer's clock, whatever its error.
  if (run.ready_at) {
    readyAt = onThisClock(run.ready_at, run.server_time, Date.now())
    emit('ready', readyAt)
  }
  emit('penalty', run.penalty_seconds ?? 0)
  if (run.status === 'setup_failed') return finish(() => emit('ended', 'setup_failed'))
  const unavailable = run.terminal_session_id && describeRun(run.terminal_session_id, run).console.kind === 'in_page'
    ? localMachineUnavailable(runMemoryMiB(run)) : undefined
  if (unavailable) return finish(() => emit('refused', unavailable))
  terminal.value = run.terminal_session_id ?? ''
  void labRun.take(run)
  if (run.status === 'completed') return finish(() => celebrate(run))
  if (completing.value || run.status !== 'active' || !run.ready_at) labRun.readAgainIn(POLL_MS, readInfo)
}

// ocf-core counts a revealed hint's penalty: the clock shows it at once.
async function readPenalty() {
  try {
    emit('penalty', (await scenarioSessionService.getSessionInfo(props.run.run)).penalty_seconds ?? 0)
  } catch {
    // The clock catches up at the next read; the result's time is ocf-core's anyway.
  }
}

// The run as completed, once read: the result waits for the countdown.
const solved = ref<ScenarioSessionInfo | null>(null)
const DONE_SECONDS = 10
const countdown = ref(0)
const tick = ref<ReturnType<typeof setInterval> | null>(null)
const doneRef = ref<HTMLElement | null>(null)

function celebrate(run: ScenarioSessionInfo) {
  completing.value = true
  solved.value = run
  if (readyAt && run.duration_seconds !== undefined) emit('solved', solvedAt(readyAt, run.duration_seconds))
  countdown.value = DONE_SECONDS
  tick.value = setInterval(() => { if (--countdown.value <= 0) showResult() }, 1000)
}

// The time the result shows: ocf-core's duration, counted from the console's opening.
function solvedAt(readyAt: string, durationSeconds: number): string {
  return new Date(Date.parse(readyAt) + durationSeconds * 1000).toISOString()
}

function stopCountdown() {
  if (tick.value) clearInterval(tick.value)
  tick.value = null
}

// The visitor stays with their console: no countdown, the result one click away.
function stayHere() {
  stopCountdown()
  countdown.value = 0
}

function showResult() {
  stopCountdown()
  if (solved.value) emit('completed', solved.value)
}

const alert = computed(() => renderKillercodaMarkdown(labRun.info?.scenario_text?.intro_text ?? ''))

const doneText = computed(() => {
  if (!solved.value) return t('challengePlayer.doneReading')
  return tick.value ? t('challengePlayer.doneIn', { seconds: countdown.value }) : t('challengePlayer.doneStayed')
})

// On a phone the panel is below the console: bring the news into view.
watch(completing, async (done) => {
  if (!done) return
  await nextTick()
  doneRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
})

// Says once how the run ended: nothing that comes after changes it.
function finish(report: () => void) {
  if (over) return
  over = true
  report()
}

onMounted(readInfo)

onBeforeUnmount(() => {
  over = true
  stopCountdown()
})
</script>

<style scoped>
.ocf-challenge-player-billboard {
  padding: 22px 22px 20px;
  flex-shrink: 0;
}

.ocf-challenge-alert {
  flex-shrink: 0;
  padding: 10px 22px;
  border-bottom: 1px solid var(--color-border-light);
}

.ocf-challenge-alert summary {
  cursor: pointer;
  font-weight: 600;
  color: var(--color-primary);
}

/* The panel already shows the challenge's title. */
.ocf-challenge-alert :deep(h1) {
  display: none;
}

/* The solved panel: a check that pops, confetti that falls, the countdown. */
.ocf-challenge-done {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  min-height: 320px;
  padding: 32px 24px;
  border-radius: var(--border-radius-xl);
  background: var(--color-billboard-bg);
  color: var(--color-billboard-text);
  text-align: center;
}

.ocf-challenge-done-mark {
  width: 96px;
  height: 96px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-full);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  animation: ocf-challenge-done-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both, ocf-challenge-done-ring 1.6s ease-out 0.4s 2;
}

.ocf-challenge-done-title {
  font-size: var(--font-size-2xl);
  line-height: 1.15;
  font-weight: 800;
  animation: ocf-challenge-done-rise 0.5s ease-out 0.25s both;
}

.ocf-challenge-done-text {
  font-size: var(--font-size-md);
  color: var(--color-billboard-muted);
  animation: ocf-challenge-done-rise 0.5s ease-out 0.4s both;
}

.ocf-challenge-done-go {
  padding: 12px 24px;
  border: 0;
  border-radius: var(--border-radius-pill);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font: inherit;
  font-weight: 800;
  cursor: pointer;
}

.ocf-challenge-done-stay {
  padding: 8px 16px;
  border: 0;
  background: transparent;
  color: var(--color-billboard-muted);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  text-decoration: underline;
  cursor: pointer;
}

.ocf-challenge-done-go:disabled {
  opacity: 0.5;
  cursor: default;
}

.ocf-challenge-done-confetti {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.ocf-challenge-done-confetti i {
  position: absolute;
  top: -16px;
  width: 8px;
  height: 14px;
  border-radius: 2px;
  background: var(--color-billboard-accent);
  animation: ocf-challenge-done-fall 2.4s ease-in both;
}

.ocf-challenge-done-confetti i:nth-child(3n + 1) { background: var(--color-primary); }
.ocf-challenge-done-confetti i:nth-child(3n + 2) { background: var(--color-success-dot); }
.ocf-challenge-done-confetti i:nth-child(1) { left: 6%; animation-delay: 0.1s; }
.ocf-challenge-done-confetti i:nth-child(2) { left: 13%; animation-delay: 0.5s; }
.ocf-challenge-done-confetti i:nth-child(3) { left: 20%; animation-delay: 0.2s; }
.ocf-challenge-done-confetti i:nth-child(4) { left: 27%; animation-delay: 0.7s; }
.ocf-challenge-done-confetti i:nth-child(5) { left: 34%; animation-delay: 0s; }
.ocf-challenge-done-confetti i:nth-child(6) { left: 41%; animation-delay: 0.4s; }
.ocf-challenge-done-confetti i:nth-child(7) { left: 48%; animation-delay: 0.15s; }
.ocf-challenge-done-confetti i:nth-child(8) { left: 55%; animation-delay: 0.6s; }
.ocf-challenge-done-confetti i:nth-child(9) { left: 62%; animation-delay: 0.3s; }
.ocf-challenge-done-confetti i:nth-child(10) { left: 69%; animation-delay: 0.05s; }
.ocf-challenge-done-confetti i:nth-child(11) { left: 76%; animation-delay: 0.55s; }
.ocf-challenge-done-confetti i:nth-child(12) { left: 83%; animation-delay: 0.25s; }
.ocf-challenge-done-confetti i:nth-child(13) { left: 90%; animation-delay: 0.45s; }
.ocf-challenge-done-confetti i:nth-child(14) { left: 96%; animation-delay: 0.35s; }

@keyframes ocf-challenge-done-pop {
  from { transform: scale(0); }
  to { transform: scale(1); }
}

@keyframes ocf-challenge-done-ring {
  from { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.6); }
  to { box-shadow: 0 0 0 28px rgba(250, 204, 21, 0); }
}

@keyframes ocf-challenge-done-rise {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: none; }
}

@keyframes ocf-challenge-done-fall {
  from { transform: translateY(0) rotate(0); opacity: 1; }
  to { transform: translateY(420px) rotate(540deg); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .ocf-challenge-done *,
  .ocf-challenge-done-confetti i {
    animation: none;
  }

  .ocf-challenge-done-confetti {
    display: none;
  }
}
</style>
