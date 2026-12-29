<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A lab in a person's list: where they stand, what to know before starting it,
 * and the one button that goes on. Everything else is in its menu.
 */
-->

<template>
  <ListRow
    lead-on-top
    class="labinux-lab"
    :class="{ 'is-focused': focused }"
    :title="title"
    :description="describe ? description : ''"
    :details="details"
    :menu-testid="`lab-menu-${lab.id}`"
    :accent="labPalette(lab).bg"
    data-testid="scenario-card"
    :data-scenario-name="scenario?.name || lab.title"
    :data-scenario-id="lab.id"
    :data-standing="lab.standing"
  >
    <template #lead>
      <span v-if="position" class="badge badge-soft-neutral labinux-badge-rank labinux-lab-position"><span aria-hidden="true" data-testid="lab-position">{{ position }}</span><span class="ocf-sr-only">{{ t('labRow.position', { n: position }) }}</span></span>
      <StateLabel v-bind="look" :data-testid="lab.run && isPausedRun(lab.run) ? 'scenario-paused-badge' : 'lab-state'">{{ t(`labRow.states.${state}`) }}</StateLabel>
    </template>
    <template #badges>
      <span v-if="dueSoon" class="badge badge-soft-warning" data-testid="lab-due-soon">{{ dueSoon }}</span>
      <AdminBadge v-if="scenario?.admin_only" icon-only />
      <span v-if="markPublic" class="badge badge-soft-purple" data-testid="lab-public-badge">{{ t('labRow.publicLab') }}</span>
    </template>
    <template #extra>
      <span v-if="lab.standing === 'going' && totalSteps" class="labinux-lab-progress"><ProgressBar :value="lab.run?.completed_steps || 0" :max="totalSteps" /></span>

      <template v-if="scenario && lab.standing !== 'going'">
        <!-- A machine in the browser above 2 GiB: said before the learner starts. -->
        <p v-if="(scenario.local_machine_memory_mib ?? 0) > LOCAL_MACHINE_PLAIN_MIB" class="labinux-lab-note" data-testid="scenario-ram-badge" :title="t('labRow.ramTitle')">{{ t('labRow.ramNeeded', { gb: computerGiBNeeded(scenario.local_machine_memory_mib) }) }}</p>
        <!-- A browser that cannot isolate the page (Safari) gives its machine one
             CPU. Not said when it cannot run at all: the notice names the browsers. -->
        <p v-if="scenario.local_machine_memory_mib && !scenario.local_machine_unavailable && oneCpuOnly()" class="labinux-lab-note" data-testid="scenario-one-cpu-badge" :title="t('labRow.oneCpuTitle')">{{ t('labRow.oneCpu') }}</p>
        <p v-if="!isBlocked(scenario) && scenario.machine_reason === 'quota'" class="labinux-lab-note" data-testid="scenario-quota-hint">{{ t('labRow.quotaFallback') }}</p>
      </template>
      <p v-if="lockedBehind" class="labinux-lab-note is-warning" data-testid="lab-path-locked"><Lock :size="14" aria-hidden="true" /> {{ t('labRow.pathLocked', { lab: lockedBehind }) }}</p>
      <p v-if="scenario && blocked" class="labinux-lab-note is-warning" data-testid="scenario-unavailable-notice">
        {{ reasonOf(scenario) }} {{ hintOf(scenario) }}
        <router-link v-if="action" :to="action.to" data-testid="scenario-unavailable-action">{{ action.label }}</router-link>
      </p>

      <!-- The world is built in this language: chosen before starting, and gone after. -->
      <label v-if="asksLanguage" class="labinux-lab-language" :title="t('labRow.languageHint')">
        {{ t('labRow.language') }}
        <select class="form-control" data-testid="scenario-language-select" :value="locale" :disabled="busy" @change="chosenLocale = ($event.target as HTMLSelectElement).value">
          <option v-for="code in scenario?.available_locales" :key="code" :value="code">{{ languageName(code) }}</option>
        </select>
      </label>

      <ul v-if="showsEarlier" class="labinux-lab-earlier" data-testid="earlier-attempts">
        <li v-for="attempt in lab.earlier" :key="attempt.id">
          {{ earlierWords(attempt) }}
          <router-link v-if="attempt.terminal_session_id" :to="`/terminal-session/${attempt.terminal_session_id}`">{{ attempt.resumable ? t('labRow.resume') : t('labRow.review') }}</router-link>
        </li>
      </ul>
    </template>

    <template #action>
      <Button v-if="rebuilds" variant="primary" :loading="launching" :disabled="busy" data-testid="scenario-rebuild-btn" :title="relaunch.note" @click="emit('rebuild')">{{ relaunch.button(lab.run!) }}</Button>
      <Button v-else-if="lab.standing === 'going' && runPage" variant="primary" :to="runPage" data-testid="scenario-resume-btn">{{ t('labRow.resume') }}</Button>
      <Button v-else-if="lab.standing === 'done' && runPage" variant="outline-primary" :to="runPage" data-testid="scenario-review-btn">{{ t('labRow.review') }}</Button>
      <Button v-else-if="startsAgain" variant="outline-primary" :loading="launching" :disabled="busy || !scenario?.launchable || !!lockedBehind" data-testid="scenario-relaunch-btn" @click="emit('launch', locale, title)">{{ t('labRow.relaunch') }}</Button>
      <Button v-else-if="scenario?.launchable && !lab.run && !examLocked && !lockedBehind" variant="outline-primary" :loading="launching" :disabled="busy" data-testid="scenario-launch-btn" @click="emit('launch', locale, title)">{{ t('labRow.launch') }}</Button>
      <!-- In the place of Start, so the rows of a path line up. -->
      <Button v-else-if="lockedBehind" variant="outline-primary" disabled data-testid="scenario-locked-btn">{{ t('labRow.states.locked') }}</Button>
    </template>
    <template v-if="hasMenu" #menu>
      <button v-if="lab.earlier.length" type="button" class="ocf-dropdown-item" data-testid="show-attempts" @click="showsEarlier = !showsEarlier">{{ showsEarlier ? t('labRow.hideEarlier') : t('labRow.earlier', { n: lab.earlier.length }, lab.earlier.length) }}</button>
      <button v-if="examLocked" type="button" class="ocf-dropdown-item" disabled data-testid="exam-locked-note">{{ t('labRow.examLocked') }}</button>
      <template v-else>
        <button v-if="lab.standing === 'going'" type="button" class="ocf-dropdown-item" :disabled="busy" data-testid="scenario-start-over-btn" @click="emit('start-over', locale, title)">{{ t('labRow.startOver') }}</button>
        <button v-else-if="startsAgain && runPage" type="button" class="ocf-dropdown-item" :disabled="busy || !scenario?.launchable || !!lockedBehind" data-testid="scenario-relaunch-btn" @click="emit('launch', locale, title)">{{ t('labRow.relaunch') }}</button>
      </template>
      <template v-if="scenario && canExportScenario(scenario)">
        <button type="button" class="ocf-dropdown-item" data-testid="scenario-export-killercoda" @click="emit('export', 'killercoda')">{{ t('labRow.exportKillercoda') }}</button>
        <button type="button" class="ocf-dropdown-item" data-testid="scenario-export-json" @click="emit('export', 'json')">{{ t('labRow.exportJson') }}</button>
      </template>
      <button v-if="lab.standing === 'going'" type="button" class="ocf-dropdown-item ocf-dropdown-item--danger" :disabled="busy" data-testid="lab-history-abandon" @click="emit('abandon')">{{ t('labRow.abandon') }}</button>
    </template>
  </ListRow>
</template>

<script setup lang="ts">
import { Lock } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AdminBadge from '../Common/AdminBadge.vue'
import ListRow from '../Common/ListRow.vue'
import ProgressBar from '../Common/ProgressBar.vue'
import StateLabel from '../Common/StateLabel.vue'
import Button from '../UI/Button.vue'
import { useFormatters } from '../../composables/useFormatters'
import { useLabDifficulty } from '../../composables/useLabDifficulty'
import { isBlocked, useLabAvailability } from '../../composables/useLabAvailability'
import { examHandedIn, labLocale, labText, publishedGrade, type MyLab } from '../../composables/useMyLabs'
import { languageName } from '../../composables/useScenarioLexicon'
import { useRunOutcome } from '../../composables/useRunOutcome'
import { useScenarioEditorAccess } from '../../composables/useScenarioEditorAccess'
import type { ScenarioExportFormat } from '../../composables/useScenarioExport'
import { isPausedRun, isRebuildRun, resumeStep, useRelaunchWords, useScenarioRunLabel } from '../../composables/useScenarioRunLabel'
import { useTranslations } from '../../composables/useTranslations'
import type { MyScenarioSession } from '../../services/domain/scenario'
import { computerGiBNeeded, LOCAL_MACHINE_PLAIN_MIB } from '../../services/domain/terminal/localMachineFit'
import { formatMinutes } from '../../utils/formatters'
import { labPalette } from '../Showcase/posterPalette'

const props = defineProps<{
  lab: MyLab
  deadline?: string
  /** Say what it is about: for a lab nobody assigned, which they choose. */
  describe?: boolean
  focused?: boolean
  /** Open to all, in an organization: outside its programme, and said so. */
  markPublic?: boolean
  /** A launch or a recovery is under way somewhere: nothing else starts. */
  busy: boolean
  /** ... and it is this lab's. */
  launching: boolean
  /** A learning path keeps it closed until this lab, named, is finished. */
  lockedBehind?: string
  /** Its place on a learning path, from 1. */
  position?: number
}>()

const emit = defineEmits<{
  launch: [locale: string, title: string]
  'start-over': [locale: string, title: string]
  rebuild: []
  abandon: []
  export: [format: ScenarioExportFormat]
}>()

const { t } = useTranslations({
  en: {
    labRow: {
      states: { todo: 'To do', locked: 'Locked', active: 'In progress', provisioning: 'Being prepared', paused: 'Paused', lost: 'To restart', done: 'Finished' },
      step: 'Step {n} of {total}',
      steps: '1 step | {n} steps',
      machines: '{n} machines',
      about: 'about {time}',
      dueToday: 'Due today',
      dueTomorrow: 'Due tomorrow',
      dueOn: 'due on {date}',
      startedOn: 'started on {date}',
      launch: 'Start',
      publicLab: 'Public lab',
      relaunch: 'Start again',
      position: 'Lab {n} of the learning path',
      pathLocked: 'Finish the lab "{lab}" first.',
      resume: 'Resume',
      review: 'Review',
      startOver: 'Start over',
      abandon: 'Give up',
      earlier: 'My earlier attempt | My {n} earlier attempts',
      hideEarlier: 'Hide my earlier attempts',
      examLocked: 'Exam already submitted',
      exportKillercoda: 'Export for KillerCoda',
      exportJson: 'Export as JSON',
      language: 'Language',
      languageHint: 'The lab runs in this language. It cannot be changed once started.',
      quotaFallback: 'Your machine quota is full: this lab will run in your browser. For a more reliable machine, stop another session first.',
      ramNeeded: 'Computer with {gb} GB of RAM required',
      ramTitle: 'This lab runs in your browser: your computer needs at least this much memory.',
      oneCpu: 'Faster in Firefox',
      oneCpuTitle: 'This lab runs in your browser. Here it gets only one processor; in Firefox, Chrome or Edge it gets several and runs faster.'
    }
  },
  fr: {
    labRow: {
      states: { todo: 'À faire', locked: 'Verrouillé', active: 'En cours', provisioning: 'En préparation', paused: 'En pause', lost: 'À relancer', done: 'Terminé' },
      step: 'Étape {n} sur {total}',
      steps: '1 étape | {n} étapes',
      machines: '{n} machines',
      about: 'environ {time}',
      dueToday: 'À rendre aujourd\'hui',
      dueTomorrow: 'À rendre demain',
      dueOn: 'à rendre le {date}',
      startedOn: 'commencé le {date}',
      launch: 'Commencer',
      publicLab: 'Lab public',
      relaunch: 'Refaire le lab',
      position: 'Lab {n} du parcours',
      pathLocked: 'Terminez d\'abord le lab "{lab}".',
      resume: 'Reprendre',
      review: 'Revoir',
      startOver: 'Recommencer',
      abandon: 'Abandonner',
      earlier: 'Mon essai précédent | Mes {n} essais précédents',
      hideEarlier: 'Masquer mes essais précédents',
      examLocked: 'Examen déjà rendu',
      exportKillercoda: 'Exporter pour KillerCoda',
      exportJson: 'Exporter en JSON',
      language: 'Langue',
      languageHint: 'Le lab se déroule dans cette langue. Elle ne peut plus être changée une fois le lab commencé.',
      quotaFallback: 'Votre quota de machines est plein\u00a0: ce lab tournera dans votre navigateur. Pour une machine plus fiable, arrêtez d\'abord une autre session.',
      ramNeeded: 'Ordinateur avec {gb} Go de mémoire vive nécessaire',
      ramTitle: 'Ce lab tourne dans votre navigateur\u00a0: votre ordinateur doit avoir au moins cette mémoire.',
      oneCpu: 'Plus rapide dans Firefox',
      oneCpuTitle: 'Ce lab tourne dans votre navigateur. Ici, il n\'a qu\'un processeur\u00a0; dans Firefox, Chrome ou Edge, il en a plusieurs et va plus vite.'
    }
  }
})

const { formatDate } = useFormatters()
const { reasonOf, hintOf, actionOf } = useLabAvailability()
const { gradeWords, finishedWords, unfinishedWords } = useRunOutcome()
const difficultyWord = useLabDifficulty()
const { canExportScenario } = useScenarioEditorAccess()
const runLabel = useScenarioRunLabel()
const { locale: uiLocale } = useI18n()
// A machine in the browser runs on several CPUs only in an isolated page
// (nginx.conf: COOP/COEP); Safari cannot isolate it.
const oneCpuOnly = () => !globalThis.crossOriginIsolated

const scenario = computed(() => props.lab.scenario)
const blocked = computed(() => props.lab.standing !== 'going' && !!scenario.value && isBlocked(scenario.value) && !(props.lab.standing === 'done' && examLocked.value))
const examLocked = computed(() => examHandedIn(props.lab))
const action = computed(() => scenario.value ? actionOf(scenario.value) : null)

// --- Its words, in the language it would start in -------------------------------------

const chosenLocale = ref('')
const locale = computed(() => labLocale(scenario.value, uiLocale.value, chosenLocale.value))
const title = computed(() => labText(props.lab, locale.value).title)
const description = computed(() => labText(props.lab, locale.value).description)
const asksLanguage = computed(() => !!scenario.value?.launchable && (scenario.value.available_locales?.length ?? 0) > 1)

// --- Where they stand ------------------------------------------------------------------

const LOOKS = {
  todo: { tone: 'muted' },
  locked: { tone: 'warning' },
  active: { tone: 'success' },
  provisioning: { tone: 'warning' },
  paused: { tone: 'muted' },
  lost: { tone: 'warning' },
  done: { tone: 'muted', over: true }
} as const
const state = computed<keyof typeof LOOKS>(() => {
  const run = props.lab.run
  if (props.lab.standing === 'todo' && props.lockedBehind) return 'locked'
  if (props.lab.standing !== 'going' || !run) return props.lab.standing === 'done' ? 'done' : 'todo'
  if (isPausedRun(run)) return 'paused'
  if (isRebuildRun(run)) return 'lost'
  return run.status === 'provisioning' ? 'provisioning' : 'active'
})
const look = computed(() => LOOKS[state.value])
const rebuilds = computed(() => state.value === 'lost')
const relaunch = useRelaunchWords()
const runPage = computed(() => props.lab.run?.terminal_session_id ? `/terminal-session/${props.lab.run.terminal_session_id}` : undefined)
/** Played before, and not under way. */
const startsAgain = computed(() => props.lab.standing !== 'going' && !!props.lab.run && !!scenario.value && !examLocked.value)
const hasMenu = computed(() =>
  props.lab.standing === 'going' || props.lab.earlier.length > 0 || examLocked.value || (startsAgain.value && !!runPage.value) || (!!scenario.value && canExportScenario(scenario.value))
)

const totalSteps = computed(() => scenario.value?.step_count || props.lab.run?.total_steps || 0)

const DAY_MS = 86_400_000
const dayOf = (date: Date) => Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / DAY_MS)
const daysLeft = computed(() => props.deadline ? dayOf(new Date(props.deadline)) - dayOf(new Date()) : null)
const dueSoon = computed(() => {
  if (props.lab.standing === 'done' || daysLeft.value === null || daysLeft.value > 1) return ''
  return t(daysLeft.value === 1 ? 'labRow.dueTomorrow' : 'labRow.dueToday')
})
const dueLater = computed(() => props.deadline && !dueSoon.value ? t('labRow.dueOn', { date: formatDate(props.deadline) }) : '')

function stepWords(run: MyScenarioSession): string {
  const step = resumeStep(run)
  return step === null || !totalSteps.value ? '' : t('labRow.step', { n: Math.min(step, totalSteps.value), total: totalSteps.value })
}

function aboutWords(): string[] {
  const lab = scenario.value
  if (!lab) return []
  const time = formatMinutes(lab.estimated_time_minutes, uiLocale.value)
  return [
    lab.step_count ? t('labRow.steps', { n: lab.step_count }, lab.step_count) : '',
    (lab.machine_count ?? 1) > 1 ? t('labRow.machines', { n: lab.machine_count }) : '',
    time && t('labRow.about', { time }),
    difficultyWord(lab.difficulty)
  ]
}

// A run to restart says its progress is safe: the button already names the step.
function goingWords(run: MyScenarioSession): string {
  return rebuilds.value ? relaunch.note : runLabel(run) || stepWords(run)
}

const details = computed(() => {
  const { run, standing } = props.lab
  const words = standing === 'going' && run ? [goingWords(run), dueLater.value]
    : standing === 'done' ? (run?.status === 'completed' ? finishedWords(run, props.lab.bestGrade) : [t('labRow.examLocked')])
      : [...aboutWords(), dueLater.value, run ? unfinishedWords(run) : '']
  return words.filter(Boolean).join(' · ')
})

// --- The attempts before this one --------------------------------------------------------

const showsEarlier = ref(false)
function earlierWords(attempt: MyScenarioSession): string {
  const grade = publishedGrade(attempt)
  return [
    t('labRow.startedOn', { date: formatDate(attempt.started_at, '') }),
    attempt.status === 'completed' ? t('labRow.states.done') : stepWords(attempt),
    grade === null ? '' : gradeWords(grade)
  ].filter(Boolean).join(' · ')
}
</script>

<style scoped>
.labinux-lab .labinux-state {
  width: 116px;
}

.labinux-lab-position {
  margin-right: var(--spacing-sm);
}

.labinux-lab.is-focused {
  background: var(--color-primary-bg);
  box-shadow: inset 3px 0 0 var(--color-primary);
}

.labinux-lab-progress {
  display: block;
  max-width: 320px;
  margin-top: 6px;
}

.labinux-lab-note {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.labinux-lab-note.is-warning {
  color: var(--color-warning-text);
}

.labinux-lab-language {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-xs);
  font-size: var(--font-size-sm);
}

.labinux-lab-language select {
  width: auto;
}

.labinux-lab-earlier {
  margin: var(--spacing-sm) 0 0;
  padding-left: var(--spacing-lg);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}
</style>
