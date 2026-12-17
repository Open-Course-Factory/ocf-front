<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Student-facing page to view scenario session history and performance.
 */
-->

<!--
  The labs a learner has run, each once: the run to go back to, else the one
  that counts, with its earlier attempts folded under it.
-->
<template>
  <div class="labinux-lab-history">
    <PageHeader :title="t('myScenarios.title')">
      <Button to="/labs" variant="primary">{{ t('myScenarios.browse') }}</Button>
    </PageHeader>

    <input
      v-model="search"
      type="search"
      class="form-control labinux-lab-history-search"
      :aria-label="t('myScenarios.search')"
      :placeholder="t('myScenarios.search')"
    />
    <FilterChips v-model="state" :options="stateOptions" :label="t('myScenarios.state')" />

    <ErrorAlert :message="loadError" @dismiss="loadSessions" />

    <RowList
      v-if="shownLabs.length"
      :more-label="foundLabs.length > shownLabs.length ? t('myScenarios.showMore', { n: foundLabs.length - shownLabs.length }) : ''"
      @more="shownCount += PAGE_SIZE"
    >
      <ListRow
        v-for="{ run, earlier, bestGrade } in shownLabs"
        :key="run.id"
        lead-on-top
        :title="run.scenario_title"
        :details="detailsOf(run)"
        data-testid="lab-history-row"
      >
        <template #lead>
          <StateLabel
            v-bind="STATE_LOOKS[runState(run)]"
            data-testid="lab-run-state"
          >{{ t(`myScenarios.states.${runState(run)}`) }}</StateLabel>
        </template>
        <template #badges>
          <span v-if="run.grade_withheld" class="badge badge-soft-neutral" data-testid="grade-withheld">{{ t('myScenarios.gradeWithheld') }}</span>
          <span v-else-if="run.status === 'completed' && run.grade != null" class="badge" :class="gradeBadge(run.grade)" data-testid="grade">{{ Math.round(run.grade) }}%</span>
          <span v-if="earlier.length && bestGrade != null" class="badge" :class="gradeBadge(bestGrade)" data-testid="best-grade">
            {{ t('myScenarios.bestGrade', { grade: Math.round(bestGrade) }) }}
          </span>
        </template>
        <template #extra>
          <span v-if="run.total_steps" class="labinux-lab-history-progress">
            <ProgressBar :value="run.completed_steps || 0" :max="run.total_steps" :variant="run.status === 'completed' ? 'success' : 'primary'" />
            {{ t('myScenarios.steps', { done: run.completed_steps || 0, total: run.total_steps }) }}
          </span>
          <button
            v-if="earlier.length"
            type="button"
            class="labinux-lab-history-unfold"
            data-testid="show-attempts"
            :aria-expanded="unfolded === run.id"
            @click="unfolded = unfolded === run.id ? '' : run.id"
          >
            <ChevronRight :size="14" aria-hidden="true" />
            {{ t('myScenarios.earlier', { n: earlier.length }, earlier.length) }}
          </button>
          <ul v-if="unfolded === run.id" class="labinux-lab-history-attempts" data-testid="earlier-attempts">
            <li v-for="attempt in earlier" :key="attempt.id">
              {{ [t(`myScenarios.states.${runState(attempt)}`), detailsOf(attempt), gradeOf(attempt)].filter(Boolean).join(' · ') }}
              <router-link v-if="attempt.terminal_session_id" :to="`/terminal-session/${attempt.terminal_session_id}`">{{ t('myScenarios.review') }}</router-link>
            </li>
          </ul>
        </template>
        <template v-if="run.resumable || run.terminal_session_id" #action>
          <Button
            v-if="isRebuildRun(run)"
            variant="primary"
            data-testid="scenario-rebuild-btn"
            :title="t('myScenarios.rebuildTitle')"
            :loading="recoveringRunId === run.id"
            :disabled="!!recoveringRunId"
            @click="handleRebuild(run)"
          >{{ t('myScenarios.rebuild') }}</Button>
          <Button
            v-else-if="run.terminal_session_id"
            :variant="run.resumable ? 'primary' : 'outline-secondary'"
            :data-testid="run.resumable ? 'scenario-resume-btn' : 'scenario-review-btn'"
            :to="`/terminal-session/${run.terminal_session_id}`"
          >{{ run.resumable ? t('myScenarios.resume') : t('myScenarios.review') }}</Button>
        </template>
        <template v-if="run.resumable" #menu>
          <template v-if="isPausedRun(run) || isRebuildRun(run)">
            <!-- A handed-in exam takes no new attempt. -->
            <button v-if="run.exam_locked" type="button" class="ocf-dropdown-item" disabled data-testid="exam-locked-note">{{ t('myScenarios.examLocked') }}</button>
            <button
              v-else
              type="button"
              class="ocf-dropdown-item"
              data-testid="scenario-start-over-btn"
              :disabled="!!recoveringRunId"
              @click="handleStartOver(run)"
            >{{ t('myScenarios.startOver') }}</button>
          </template>
          <button type="button" class="ocf-dropdown-item ocf-dropdown-item--danger" data-testid="lab-history-abandon" @click="handleAbandon(run)">
            {{ t('myScenarios.abandon') }}
          </button>
        </template>
      </ListRow>
    </RowList>

    <p v-else-if="isLoading" class="labinux-lab-history-loading" aria-busy="true">{{ t('myScenarios.loading') }}</p>
    <EmptyState
      v-else-if="!loadError"
      icon-class="fas fa-flag-checkered"
      :title="sessions.length ? t('myScenarios.noMatchTitle') : t('myScenarios.emptyTitle')"
      :description="sessions.length ? t('myScenarios.noMatch') : t('myScenarios.empty')"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ChevronRight } from 'lucide-vue-next'
import EmptyState from '../Common/EmptyState.vue'
import FilterChips from '../Common/FilterChips.vue'
import ListRow from '../Common/ListRow.vue'
import PageHeader from '../Common/PageHeader.vue'
import ProgressBar from '../Common/ProgressBar.vue'
import RowList from '../Common/RowList.vue'
import StateLabel from '../Common/StateLabel.vue'
import Button from '../UI/Button.vue'
import ErrorAlert from '../UI/ErrorAlert.vue'
import { useFormatters } from '../../composables/useFormatters'
import { useNotification } from '../../composables/useNotification'
import { useScenarioRunLabel, isPausedRun, isEndedRun, isRebuildRun } from '../../composables/useScenarioRunLabel'
import { useScenarioRunRecovery, isExamAlreadySubmitted } from '../../composables/useScenarioRunRecovery'
import { useTranslations } from '../../composables/useTranslations'
import { scenarioSessionService } from '../../services/domain/scenario'
import type { MyScenarioSession } from '../../services/domain/scenario'

const PAGE_SIZE = 20

const { t } = useTranslations({
  en: {
    myScenarios: {
      title: 'Lab history',
      browse: 'Browse the labs',
      search: 'Search for a lab',
      state: 'State',
      all: 'All',
      resumable: 'To resume',
      completed: 'Completed',
      unfinished: 'Unfinished',
      states: {
        active: 'In progress',
        provisioning: 'Being prepared',
        paused: 'Paused',
        lost: 'To rebuild',
        ended: 'Ended',
        completed: 'Completed',
        abandoned: 'Abandoned'
      },
      loading: 'Loading your labs…',
      emptyTitle: 'No lab yet',
      empty: 'The labs you start will be listed here.',
      noMatchTitle: 'No lab matches',
      noMatch: 'Change the search or the state.',
      showMore: 'Show more ({n})',
      steps: '{done} of {total} steps',
      startedOn: 'started on {date}',
      duration: 'finished in {duration}',
      earlier: '{n} earlier attempt | {n} earlier attempts',
      bestGrade: 'Best grade: {grade}%',
      gradeWithheld: 'Results not published yet',
      examLocked: 'Exam already submitted',
      resume: 'Resume',
      rebuild: 'Rebuild',
      rebuildTitle: 'Rebuild the environment and resume',
      startOver: 'Start over',
      abandon: 'Abandon',
      review: 'Review',
      abandonConfirm: 'Abandon this lab session? This cannot be undone.',
      abandonError: 'Failed to abandon session.',
      loadError: 'Failed to load lab sessions.'
    }
  },
  fr: {
    myScenarios: {
      title: 'Historique des labs',
      browse: 'Voir les labs',
      search: 'Rechercher un lab',
      state: 'État',
      all: 'Tous',
      resumable: 'À reprendre',
      completed: 'Terminés',
      unfinished: 'Non terminés',
      states: {
        active: 'En cours',
        provisioning: 'En préparation',
        paused: 'En pause',
        lost: 'À reconstruire',
        ended: 'Interrompu',
        completed: 'Terminé',
        abandoned: 'Abandonné'
      },
      loading: 'Chargement de vos labs…',
      emptyTitle: 'Aucun lab pour le moment',
      empty: 'Les labs que vous commencez apparaîtront ici.',
      noMatchTitle: 'Aucun lab ne correspond',
      noMatch: 'Changez la recherche ou l\'état.',
      showMore: 'Voir plus ({n})',
      steps: '{done} étapes sur {total}',
      startedOn: 'commencé le {date}',
      duration: 'terminé en {duration}',
      earlier: '{n} tentative précédente | {n} tentatives précédentes',
      bestGrade: 'Meilleure note\u00A0: {grade}%',
      gradeWithheld: 'Résultats pas encore publiés',
      examLocked: 'Examen déjà rendu',
      resume: 'Reprendre',
      rebuild: 'Reconstruire',
      rebuildTitle: 'Reconstruire l\'environnement et reprendre',
      startOver: 'Recommencer',
      abandon: 'Abandonner',
      review: 'Revoir',
      abandonConfirm: 'Abandonner cette session de lab\u00A0? Cette action est irréversible.',
      abandonError: 'Impossible d\'abandonner la session.',
      loadError: 'Impossible de charger les sessions de labs.'
    }
  }
})
const { formatDateTime } = useFormatters()
const { showConfirm, showError } = useNotification()
const runLabel = useScenarioRunLabel()
const { rebuild, launch, startOver } = useScenarioRunRecovery()

const sessions = ref<MyScenarioSession[]>([])
const isLoading = ref(true)
const loadError = ref('')

async function loadSessions() {
  isLoading.value = true
  loadError.value = ''
  try {
    sessions.value = await scenarioSessionService.getMyScenarioSessions()
  } catch (err: any) {
    loadError.value = err.response?.data?.error_message || t('myScenarios.loadError')
  } finally {
    isLoading.value = false
  }
}
onMounted(loadSessions)

// --- What a run says ---

type RunState = 'active' | 'provisioning' | 'paused' | 'lost' | 'ended' | 'completed' | 'abandoned'
const STATE_LOOKS = {
  active: { tone: 'success' },
  provisioning: { tone: 'warning' },
  paused: { tone: 'muted' },
  lost: { tone: 'warning' },
  ended: { tone: 'muted', over: true },
  completed: { tone: 'success', over: true },
  abandoned: { tone: 'muted', over: true }
} as const

// Whether a run goes on is the backend's verdict (`resumable`): its `status`
// stays 'active' after its terminal is gone.
function runState(run: MyScenarioSession): RunState {
  if (isPausedRun(run)) return 'paused'
  if (isRebuildRun(run)) return 'lost'
  if (isEndedRun(run)) return 'ended'
  return run.status as RunState
}

const MINUTE_MS = 60_000

function durationOf(run: MyScenarioSession): string {
  if (!run.completed_at) return ''
  const minutes = Math.floor((new Date(run.completed_at).getTime() - new Date(run.started_at).getTime()) / MINUTE_MS)
  const duration = minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`
  return t('myScenarios.duration', { duration })
}

function detailsOf(run: MyScenarioSession): string {
  const date = formatDateTime(run.started_at, '', { dateStyle: 'medium', timeStyle: 'short' })
  // The state label already says that a run is over.
  const goesOnAt = run.resumable ? runLabel(run) : ''
  return [goesOnAt, t('myScenarios.startedOn', { date }), durationOf(run)].filter(Boolean).join(' · ')
}

const publishedGrade = (run: MyScenarioSession) => (run.grade_withheld ? null : run.grade ?? null)
const gradeOf = (run: MyScenarioSession) => {
  const grade = publishedGrade(run)
  return grade === null ? '' : `${Math.round(grade)}%`
}

function gradeBadge(grade: number): string {
  if (grade >= 80) return 'badge-soft-success'
  return grade >= 50 ? 'badge-soft-warning' : 'badge-soft-danger'
}

// --- The labs ---

interface Lab {
  run: MyScenarioSession
  earlier: MyScenarioSession[]
  bestGrade: number | null
}

// A run to go back to always has its own row: its actions are on it. A lab
// without one shows its last completed run, else its last run.
const labs = computed<Lab[]>(() => {
  const byLab = new Map<string, MyScenarioSession[]>()
  for (const run of sessions.value) byLab.set(run.scenario_id, [...(byLab.get(run.scenario_id) ?? []), run])
  return [...byLab.values()].flatMap(runs => {
    const grades = runs.map(publishedGrade).filter(grade => grade !== null)
    const bestGrade = grades.length ? Math.max(...grades) : null
    const toResume = runs.filter(run => run.resumable)
    const rows = toResume.length ? toResume : [runs.find(run => run.status === 'completed') ?? runs[0]]
    const earlier = runs.filter(run => !rows.includes(run))
    return rows.map((run, index) => ({ run, bestGrade, earlier: index === 0 ? earlier : [] }))
  })
})

type StateFilter = 'all' | 'resumable' | 'completed' | 'unfinished'
const search = ref('')
const state = ref('all')
const unfolded = ref('')
const shownCount = ref(PAGE_SIZE)
watch([search, state], () => { shownCount.value = PAGE_SIZE })

function filterOf({ run }: Lab): StateFilter {
  if (run.resumable) return 'resumable'
  return run.status === 'completed' ? 'completed' : 'unfinished'
}

const namedLabs = computed(() => {
  const searched = search.value.trim().toLowerCase()
  return labs.value.filter(({ run }) => run.scenario_title.toLowerCase().includes(searched))
})
const inState = (filter: string) => namedLabs.value.filter(lab => filter === 'all' || filterOf(lab) === filter)
const stateOptions = computed(() => ['all', 'resumable', 'completed', 'unfinished'].map(value => ({
  value, label: t(`myScenarios.${value}`), count: inState(value).length
})))
const foundLabs = computed(() => inState(state.value))
const shownLabs = computed(() => foundLabs.value.slice(0, shownCount.value))

// --- Going on with a run ---

// The run whose Rebuild or Start over is under way: its button spins, and
// every row's recovery buttons wait.
const recoveringRunId = ref('')

async function recover(session: MyScenarioSession, action: () => Promise<unknown>) {
  recoveringRunId.value = session.id
  try {
    await action()
  } finally {
    recoveringRunId.value = ''
  }
}

// Refused: the list shows what became of the run.
function handleRebuild(session: MyScenarioSession) {
  return recover(session, async () => {
    if (!await rebuild(session.id)) await loadSessions()
  })
}

// The fresh run starts in the run's own organization and language.
function handleStartOver(session: MyScenarioSession) {
  const options = { organization_id: session.organization_id, locale: session.locale }
  return recover(session, () => startOver(session.id, async () => {
    if (!await launch(session.scenario_id, options)) await loadSessions()
  }))
}

async function handleAbandon(session: MyScenarioSession) {
  if (!await showConfirm(t('myScenarios.abandonConfirm'))) return
  try {
    await scenarioSessionService.abandonSession(session.id)
    await loadSessions()
  } catch (err: any) {
    showError(isExamAlreadySubmitted(err) ? t('myScenarios.examLocked') : t('myScenarios.abandonError'))
  }
}
</script>

<style scoped>
.labinux-lab-history {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: var(--spacing-lg) var(--spacing-sm) var(--spacing-2xl);
}

.labinux-lab-history-search {
  max-width: none;
  min-height: 44px;
}

.labinux-lab-history-progress {
  display: grid;
  grid-template-columns: minmax(0, 220px) auto;
  justify-content: start;
  align-items: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-xs);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-lab-history-unfold {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  min-height: 32px;
  margin-top: var(--spacing-xs);
  padding: 0;
  border: 0;
  background: none;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-link);
  cursor: pointer;
}

.labinux-lab-history-unfold[aria-expanded="true"] svg {
  transform: rotate(90deg);
}

.labinux-lab-history-attempts {
  margin: 0;
  padding: 0 0 0 18px;
  list-style: none;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.labinux-lab-history-attempts li {
  padding: var(--spacing-xs) 0;
}

.labinux-lab-history-loading {
  margin: 0;
  color: var(--color-text-muted);
}

@media (max-width: 768px) {
  .labinux-lab-history {
    gap: 12px;
    padding: var(--spacing-md) 0;
  }
}
</style>
