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
  <div class="labinux-my-labs">
    <PageHeader :title="t('myLabs.title')">
      <!-- Whoever may author labs may bring one in. -->
      <ScenarioImportButton v-if="canAccessScenarioEditor && !learnsHere" @imported="handleImported" />
    </PageHeader>
    <ClassesElsewhereNotice />

    <div v-if="!labs.length && isLoading" class="labinux-my-labs-skeleton" aria-busy="true"><span v-for="n in 4" :key="n"></span></div>
    <EmptyState v-else-if="error" icon-class="fas fa-triangle-exclamation" :title="error" description="" :action-text="t('myLabs.retry')" @action="load" />
    <EmptyState v-else-if="!labs.length" icon-class="fas fa-flask" :title="t('myLabs.emptyTitle')" :description="t('myLabs.empty')" />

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
        <h2 v-if="startsGroup(index)" class="labinux-my-labs-group">{{ groupTitle(section) }}</h2>
        <FoldSection :title="titleOf(section)" :meta="metaOf(section)" :folded="isShut(section)" data-testid="lab-section" :data-section="section.kind" @toggle="toggleFold(section.key)">
          <template v-if="section.kind === 'admin'" #badge><AdminBadge icon-only /></template>
          <RowList>
            <LabRow
              v-for="{ lab, deadline } in section.labs"
              :key="lab.id"
              :lab="lab"
              :deadline="deadline"
              :describe="section.kind !== 'class'"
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
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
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
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { useFoldedCourses } from '../../composables/useFoldedCourses'
import { withThisBrowser } from '../../composables/useLabAvailability'
import { useLearnsHere } from '../../composables/useLearnsHere'
import { useLaunchPreparation } from '../../composables/useLabPreparation'
import { useMyLabs, type LabSection, type LabStanding, type MyLab } from '../../composables/useMyLabs'
import { useNotification } from '../../composables/useNotification'
import { useScenarioEditorAccess } from '../../composables/useScenarioEditorAccess'
import { useScenarioExport } from '../../composables/useScenarioExport'
import { isRebuildRun, resumeStep, useScenarioRunLabel } from '../../composables/useScenarioRunLabel'
import { isExamAlreadySubmitted, useScenarioRunRecovery } from '../../composables/useScenarioRunRecovery'
import { useTranslations } from '../../composables/useTranslations'
import { scenarioSessionService } from '../../services/domain/scenario'
import type { AvailableScenario, MyScenarioSession } from '../../services/domain/scenario'
import { describeRun } from '../../services/domain/terminal/runDescriptor'
import { useOrganizationsStore } from '../../stores/organizations'
import { launchParts } from '../../utils/labPreparation'

const { t } = useTranslations({
  en: {
    myLabs: {
      title: 'My labs',
      loadError: 'Your labs could not be loaded.',
      retry: 'Retry',
      emptyTitle: 'No lab yet',
      empty: 'Your labs appear here as soon as your trainer gives you one.',
      current: 'The lab you are on',
      resume: 'Resume',
      rebuild: 'Rebuild and resume',
      step: 'Step {n} of {total}',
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
      loadError: 'Impossible de charger vos labs.',
      retry: 'Réessayer',
      emptyTitle: 'Aucun lab pour le moment',
      empty: 'Vos labs apparaissent ici dès que votre formateur vous en donne un.',
      current: 'Le lab en cours',
      resume: 'Reprendre',
      rebuild: 'Reconstruire et reprendre',
      step: 'Étape {n} sur {total}',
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
const { shouldFilterAsStandardUser } = useAdminViewMode()
const organizationsStore = useOrganizationsStore()
const currentOrgId = computed(() => organizationsStore.currentOrganization?.id || '')

// --- The labs and the runs ------------------------------------------------------------

const scenarios = ref<AvailableScenario[]>([])
const runs = ref<MyScenarioSession[]>([])
const isLoading = ref(true)
const error = ref('')

// Opening the page and choosing an organization may both load: only the answer
// to the latest counts, or a slow earlier one would overwrite it.
let generation = 0

async function load() {
  const asked = ++generation
  isLoading.value = true
  error.value = ''
  try {
    const [offered, made] = await Promise.all([
      scenarioSessionService.listScenarios(currentOrgId.value || undefined),
      // The labs stand without the runs made of them.
      scenarioSessionService.getMyScenarioSessions().catch(() => [])
    ])
    if (asked !== generation) return
    scenarios.value = offered.map(withThisBrowser)
    runs.value = made
  } catch (err: any) {
    if (asked === generation) error.value = err.response?.data?.error_message || t('myLabs.loadError')
  } finally {
    if (asked === generation) isLoading.value = false
  }
}
onMounted(load)
// Another organization is another plan, and other classes.
watch(currentOrgId, load)

// In the user view, an administrator does not see the labs only the role shows.
const visibleScenarios = computed(() => shouldFilterAsStandardUser.value ? scenarios.value.filter(scenario => !scenario.admin_only) : scenarios.value)
const { labs, current, sections, severalClasses } = useMyLabs(visibleScenarios, runs)

// --- The lab they are on ----------------------------------------------------------------

const runLabel = useScenarioRunLabel()
const currentSteps = computed(() => current.value?.scenario?.step_count || current.value?.run?.total_steps || 0)
const currentCourse = computed(() => sections.value.find(section => section.course && section.labs.some(({ lab }) => lab.id === current.value?.id))?.course ?? '')
const currentWords = computed(() => {
  const run = current.value?.run
  if (!run) return ''
  const step = resumeStep(run)
  return runLabel(run) || (step !== null && currentSteps.value ? t('myLabs.step', { n: Math.min(step, currentSteps.value), total: currentSteps.value }) : '')
})

// --- What is shown ----------------------------------------------------------------------

const search = ref('')
const standing = ref('all')
const STANDINGS: LabStanding[] = ['todo', 'going', 'done']

const searched = computed(() => search.value.trim().toLowerCase())
const isFound = (lab: MyLab) => [lab.title, lab.scenario?.description ?? ''].some(words => words.toLowerCase().includes(searched.value))
const found = computed(() => labs.value.filter(isFound))
const standings = computed(() => [
  { value: 'all', label: t('myLabs.all'), count: found.value.length },
  ...STANDINGS.map(value => ({ value, label: t(`myLabs.${value}`), count: found.value.filter(lab => lab.standing === value).length }))
])
const shown = computed(() => sections.value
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
  if (!severalClasses.value) return false
  return index === 0 || groupOf(shown.value[index]) !== groupOf(shown.value[index - 1])
}
function groupTitle(section: LabSection): string {
  if (section.kind !== 'class') return t('myLabs.otherLabs')
  return section.className || t('myLabs.organization')
}

// --- Playing a lab ----------------------------------------------------------------------

const { rebuild, launch, cancelLaunch, launchAskedAt, isAskingLaunch, startOver } = useScenarioRunRecovery()

/** The lab being launched or recovered: from the first click, every other launch waits. */
const busyLabId = ref('')
async function whileBusy(lab: MyLab, action: () => Promise<unknown>) {
  busyLabId.value = lab.id
  try {
    await action()
  } finally {
    busyLabId.value = ''
  }
}

// What the launch being asked prepares, from its lab: the run page goes on from
// it. None from an older ocf-core, which leaves the phases.
const launched = shallowRef<{ scenario: AvailableScenario, title: string } | null>(null)
const launchPreparation = useLaunchPreparation(computed(() => {
  const asked = launched.value
  if (launchAskedAt.value === null || !asked?.scenario.preparation) return null
  const inPage = describeRun(null, { runtime: asked.scenario.machine }).console.kind !== 'proxied'
  return {
    labTitle: asked.title,
    estimateSeconds: asked.scenario.preparation.usual_seconds ?? null,
    parts: launchParts(asked.scenario.preparation, inPage),
    startedAt: launchAskedAt.value
  }
}))

async function start(lab: MyLab, locale: string, title: string) {
  const { scenario, run } = lab
  launched.value = scenario && { scenario, title }
  const options = scenario
    ? { organization_id: currentOrgId.value || undefined, locale: locale || undefined, local_machine_unavailable: scenario.local_machine_unavailable }
    // Not offered here: it starts again where, and in the language, it was played.
    : { organization_id: run?.organization_id, locale: run?.locale }
  // Refused: the list may predate a run it did not show, or the run changed.
  if (!await launch(lab.id, options)) await load()
}

const handleLaunch = (lab: MyLab, locale: string, title: string) => whileBusy(lab, () => start(lab, locale, title))

const handleRebuild = (lab: MyLab) => whileBusy(lab, async () => {
  if (!await rebuild(lab.run!.id)) await load()
})

const handleStartOver = (lab: MyLab, locale: string, title: string) =>
  whileBusy(lab, () => startOver(lab.run!.id, () => start(lab, locale, title)))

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
.labinux-my-labs {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--spacing-lg);
}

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
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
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

@media (max-width: 768px) {
  .labinux-my-labs {
    padding: var(--spacing-md);
  }
}
</style>
