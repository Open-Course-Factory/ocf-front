<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * "Mes labs": everything a person can play, learner and trainer alike. The lab
 * they are on first, then their classes' labs by course, then the labs open to
 * all. The runs they made are told on each lab, so this is their history too.
 */
-->

<template>
  <PageFrame class="labinux-my-labs">
    <PageHeader :title="t('myLabs.title')" :promise="t('myLabs.promise')" :accent="t('myLabs.promiseAccent')">
      <!-- Whoever may author labs may bring one in. -->
      <ScenarioImportButton v-if="canAccessScenarioEditor && !learnsHere" @imported="handleImported" />
      <router-link v-if="focusedClass" to="/labs" data-testid="all-my-labs">{{ t('myLabs.allMyLabs') }}</router-link>
    </PageHeader>
    <ClassesElsewhereNotice />

    <div v-if="!labs.length && isLoading" class="labinux-my-labs-skeleton" aria-busy="true"><span v-for="n in 4" :key="n"></span></div>
    <EmptyState v-else-if="error" :icon="TriangleAlert" :title="error" description="" :action-text="t('myLabs.retry')" @action="load" />
    <EmptyState v-else-if="!labs.length" :icon="FlaskConical" :title="t('myLabs.emptyTitle')" :description="t('myLabs.empty')" />

    <template v-else>
      <section v-if="current" class="labinux-my-labs-current" :aria-label="t('myLabs.current')" data-testid="current-lab">
        <div>
          <small v-if="currentCourse">{{ currentCourse }}</small>
          <h2>{{ current.title }}</h2>
          <p>{{ currentWords }}</p>
          <ProgressBar v-if="currentSteps" :value="current.run?.completed_steps || 0" :max="currentSteps" />
        </div>
        <Button v-if="current.run && isRebuildRun(current.run)" variant="primary" :loading="busyLabId === current.id" :disabled="!!busyLabId" @click="handleRebuild(current)">{{ t('myLabs.rebuild') }}</Button>
        <Button v-else-if="current.run?.terminal_session_id" variant="primary" :to="`/terminal-session/${current.run.terminal_session_id}`">{{ t('myLabs.resume') }}</Button>
      </section>

      <div class="labinux-my-labs-tools">
        <FilterChips v-model="standing" :options="standings" :label="t('myLabs.filter')" />
        <input v-model="search" type="search" class="form-control" :aria-label="t('myLabs.search')" :placeholder="t('myLabs.search')" />
      </div>

      <p v-if="!shown.length" class="labinux-my-labs-none">{{ t('myLabs.none') }}</p>
      <template v-for="(section, index) in shown" :key="section.key">
        <h2 v-if="startsGroup(index)" class="labinux-section-title labinux-my-labs-group">{{ groupTitle(section) }}</h2>
        <FoldSection :title="titleOf(section)" :meta="metaOf(section)" :folded="isShut(section)" data-testid="lab-section" :data-section="section.kind" @toggle="toggleFold(section.key)">
          <template v-if="section.kind === 'admin'" #badge><AdminBadge icon-only /></template>
          <RowList>
            <LabRow
              v-for="{ lab, deadline } in section.labs"
              :key="lab.id"
              :lab="lab"
              :deadline="deadline"
              :describe="section.kind !== 'class'"
              :mark-public="inOrganization && section.kind === 'open'"
              :focused="lab.id === focusedId"
              :busy="!!busyLabId"
              :launching="busyLabId === lab.id"
              @launch="(locale, title) => handleLaunch(lab, locale, title)"
              @rebuild="handleRebuild(lab)"
              @start-over="(locale, title) => handleStartOver(lab, locale, title)"
              @abandon="handleAbandon(lab)"
              @export="format => lab.scenario && exportScenario(lab.scenario, format)"
            />
          </RowList>
        </FoldSection>
      </template>
    </template>

    <!-- While the launch is asked; the run page shows the rest. -->
    <ScenarioProvisioningOverlay
      v-if="isAskingLaunch"
      phase="terminal_creation"
      :preparation="launchPreparation ?? undefined"
      cancellable
      fullscreen
      @cancel="cancelLaunch"
    />
  </PageFrame>
</template>

<script setup lang="ts">
import { FlaskConical, TriangleAlert } from 'lucide-vue-next'
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageFrame from '../Common/PageFrame.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import ClassesElsewhereNotice from '../Common/ClassesElsewhereNotice.vue'
import EmptyState from '../Common/EmptyState.vue'
import FilterChips from '../Common/FilterChips.vue'
import FoldSection from '../Common/FoldSection.vue'
import PageHeader from '../Common/PageHeader.vue'
import ProgressBar from '../Common/ProgressBar.vue'
import RowList from '../Common/RowList.vue'
import LabRow from '../Labs/LabRow.vue'
import ScenarioImportButton from '../ScenarioEditor/ScenarioImportButton.vue'
import ScenarioProvisioningOverlay from '../Terminal/ScenarioProvisioningOverlay.vue'
import Button from '../UI/Button.vue'
import { useFoldedCourses } from '../../composables/useFoldedCourses'
import { useLabLaunch } from '../../composables/useLabLaunch'
import { useLearnsHere } from '../../composables/useLearnsHere'
import { useMyLabs, type LabSection, type LabStanding, type MyLab } from '../../composables/useMyLabs'
import { useLoadedLabs } from '../../composables/useLoadedLabs'
import { useNotification } from '../../composables/useNotification'
import { useScenarioEditorAccess } from '../../composables/useScenarioEditorAccess'
import { useScenarioExport } from '../../composables/useScenarioExport'
import { isRebuildRun, useRunStanding } from '../../composables/useScenarioRunLabel'
import { isExamAlreadySubmitted } from '../../composables/useScenarioRunRecovery'
import { useTranslations } from '../../composables/useTranslations'
import { scenarioSessionService } from '../../services/domain/scenario'

const { t } = useTranslations({
  en: {
    myLabs: {
      title: 'My labs',
      promise: 'All your labs,',
      promiseAccent: 'in one place.',
      allMyLabs: 'All my labs',
      retry: 'Retry',
      emptyTitle: 'No lab yet',
      empty: 'Your labs appear here as soon as your trainer gives you one.',
      current: 'The lab you are on',
      resume: 'Resume',
      rebuild: 'Rebuild and resume',
      filter: 'Filter the labs',
      all: 'All',
      todo: 'To do',
      going: 'In progress',
      done: 'Finished',
      search: 'Search for a lab',
      none: 'No lab matches.',
      labs: '1 lab | {n} labs',
      finished: 'none finished | 1 finished | {n} finished',
      noCourse: 'Other labs of the class',
      classLabs: 'Labs of the class',
      organizationLabs: 'Labs of your organization',
      organization: 'Your organization',
      otherLabs: 'Other labs',
      open: 'Labs open to all',
      admin: 'Labs only administrators see here',
      past: 'Labs you have played elsewhere or before',
      imported: 'Lab imported',
      examLocked: 'Exam already submitted',
      abandonConfirm: 'Give up this attempt? This cannot be undone.',
      abandonError: 'The attempt could not be given up.'
    }
  },
  fr: {
    myLabs: {
      title: 'Mes labs',
      promise: 'Tous vos labs,',
      promiseAccent: 'au même endroit.',
      allMyLabs: 'Tous mes labs',
      retry: 'Réessayer',
      emptyTitle: 'Aucun lab pour le moment',
      empty: 'Vos labs apparaissent ici dès que votre formateur vous en donne un.',
      current: 'Le lab en cours',
      resume: 'Reprendre',
      rebuild: 'Reconstruire et reprendre',
      filter: 'Filtrer les labs',
      all: 'Tous',
      todo: 'À faire',
      going: 'En cours',
      done: 'Terminés',
      search: 'Rechercher un lab',
      none: 'Aucun lab ne correspond.',
      labs: '1 lab | {n} labs',
      finished: 'aucun terminé | 1 terminé | {n} terminés',
      noCourse: 'Autres labs de la classe',
      classLabs: 'Labs de la classe',
      organizationLabs: 'Labs de votre organisation',
      organization: 'Votre organisation',
      otherLabs: 'Autres labs',
      open: 'Labs ouverts à tous',
      admin: 'Labs visibles ici par les administrateurs seulement',
      past: 'Labs que vous avez faits ailleurs ou auparavant',
      imported: 'Lab importé',
      examLocked: 'Examen déjà rendu',
      abandonConfirm: 'Abandonner cet essai\u00a0? Cette action est irréversible.',
      abandonError: 'Impossible d\'abandonner cet essai.'
    }
  }
})

const route = useRoute()
const { showConfirm, showError, showSuccess } = useNotification()
const { canAccessScenarioEditor } = useScenarioEditorAccess()
const { learnsHere } = useLearnsHere()
const { exportScenario } = useScenarioExport()

// --- The labs and the runs ------------------------------------------------------------

const { scenarios, runs, isLoading, error, load, currentOrgId, inOrganization } = useLoadedLabs()
const { labs, current, currentCourse, sections, severalClasses } = useMyLabs(scenarios, runs)

// --- The lab they are on ----------------------------------------------------------------

const runStanding = useRunStanding()
const currentSteps = computed(() => current.value?.scenario?.step_count || current.value?.run?.total_steps || 0)
const currentWords = computed(() => current.value?.run ? runStanding(current.value.run, currentSteps.value) : '')

// --- What is shown ----------------------------------------------------------------------

const search = ref('')
const standing = ref('all')
const STANDINGS: LabStanding[] = ['todo', 'going', 'done']

const searched = computed(() => search.value.trim().toLowerCase())
const isFound = (lab: MyLab) => [lab.title, lab.scenario?.description ?? ''].some(words => words.toLowerCase().includes(searched.value))
const standings = computed(() => [
  { value: 'all', label: t('myLabs.all'), count: found.value.length },
  ...STANDINGS.map(value => ({ value, label: t(`myLabs.${value}`), count: found.value.filter(lab => lab.standing === value).length }))
])
// ?class=<id>: the welcome page's class card opens that class's labs alone.
const focusedClass = computed(() => (route.query.class as string) || '')
const inFocus = (section: LabSection) => !focusedClass.value || (section.kind === 'class' && section.classId === focusedClass.value)
const focusedLabIds = computed(() => new Set(sections.value.filter(inFocus).flatMap(section => section.labs.map(({ lab }) => lab.id))))
// The counts of the filter chips count the labs shown: one class's alone when it is asked for.
const found = computed(() => labs.value.filter(lab => isFound(lab) && (!focusedClass.value || focusedLabIds.value.has(lab.id))))
const shown = computed(() => sections.value
  .filter(inFocus)
  .map(section => ({ ...section, all: section.labs, labs: section.labs.filter(({ lab }) => isFound(lab) && (standing.value === 'all' || lab.standing === standing.value)) }))
  .filter(section => section.labs.length > 0)
)

// ?scenario=<id>: the editor's Play, for a lab it may not preview, brings the
// author to it here: launching stays this page's own flow.
const focusedId = computed(() => (route.query.scenario as string) || '')
watch(scenarios, async () => {
  if (!focusedId.value) return
  await nextTick()
  document.querySelector(`[data-scenario-id="${CSS.escape(focusedId.value)}"]`)?.scrollIntoView?.({ block: 'center' })
})

const { isFolded, toggleFold } = useFoldedCourses('mine')
const hasClassLabs = computed(() => sections.value[0]?.kind === 'class')
/** Beside a class's labs, the others wait folded. */
const startsFolded = (section: LabSection) => section.kind !== 'class' && (section.kind !== 'open' || hasClassLabs.value)
function isShut(section: LabSection): boolean {
  const narrowed = searched.value !== '' || standing.value !== 'all'
  if (narrowed || section.labs.some(({ lab }) => lab.id === focusedId.value)) return false
  return isFolded(section.key) !== startsFolded(section)
}

// --- Its headings -----------------------------------------------------------------------

const hasNamedCourse = (section: LabSection) => sections.value.some(other => other.kind === 'class' && other.classId === section.classId && other.course)

function titleOf(section: LabSection): string {
  if (section.kind !== 'class') return t(`myLabs.${section.kind}`)
  if (section.course) return section.course
  if (!section.classId) return t('myLabs.organizationLabs')
  return t(hasNamedCourse(section) ? 'myLabs.noCourse' : 'myLabs.classLabs')
}

function metaOf(section: LabSection & { all: LabSection['labs'] }): string {
  const finished = section.all.filter(({ lab }) => lab.standing === 'done').length
  const total = t('myLabs.labs', { n: section.all.length }, section.all.length)
  return section.kind === 'class' || finished ? `${total}, ${t('myLabs.finished', { n: finished }, finished)}` : total
}

const groupOf = (section: LabSection) => section.kind === 'class' ? section.classId : 'rest'
/** The classes are named when there are several: a trainer's, mostly. */
function startsGroup(index: number): boolean {
  if (focusedClass.value) return index === 0
  if (!severalClasses.value) return false
  return index === 0 || groupOf(shown.value[index]) !== groupOf(shown.value[index - 1])
}
function groupTitle(section: LabSection): string {
  if (section.kind !== 'class') return t('myLabs.otherLabs')
  return section.className || t('myLabs.organization')
}

// --- Playing a lab ----------------------------------------------------------------------

const { busyLabId, handleLaunch, handleRebuild, handleStartOver, isAskingLaunch, cancelLaunch, launchPreparation } = useLabLaunch(currentOrgId, load)

async function handleAbandon(lab: MyLab) {
  if (!await showConfirm(t('myLabs.abandonConfirm'))) return
  try {
    await scenarioSessionService.abandonSession(lab.run!.id)
    await load()
  } catch (err: any) {
    showError(isExamAlreadySubmitted(err) ? t('myLabs.examLocked') : t('myLabs.abandonError'))
  }
}

function handleImported() {
  showSuccess(t('myLabs.imported'))
  load()
}
</script>

<style scoped>
.labinux-my-labs-current {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px var(--spacing-lg);
  padding: 18px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-primary);
}

.labinux-my-labs-current > div {
  flex: 1 1 300px;
  min-width: 0;
}

.labinux-my-labs-current small {
  color: var(--color-text-muted);
}

.labinux-my-labs-current h2 {
  margin: 0 0 4px;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-my-labs-current p {
  margin: 0 0 10px;
  font-size: var(--font-size-control);
  color: var(--color-text-secondary);
}

.labinux-my-labs-current .btn {
  min-width: 150px;
  min-height: 44px;
}

.labinux-my-labs-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm) var(--spacing-md);
}

.labinux-my-labs-tools input {
  flex: 1 1 260px;
  min-width: 0;
  max-width: none;
  min-height: 44px;
}

.labinux-my-labs-group {
  margin: var(--spacing-sm) 0 0;
}

.labinux-my-labs-none {
  margin: 0;
  padding: var(--spacing-md);
  color: var(--color-text-muted);
}

.labinux-my-labs-skeleton {
  display: grid;
  gap: 12px;
}

.labinux-my-labs-skeleton span {
  height: 68px;
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-tertiary);
}
</style>
