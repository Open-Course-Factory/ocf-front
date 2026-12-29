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
    <PageHeader :title="t('myLabs.title')">
      <!-- Whoever may author labs may bring one in. -->
      <ScenarioImportButton v-if="canAccessScenarioEditor && !learnsHere" @imported="handleImported" />
      <router-link v-if="focusedClass" to="/labs" data-testid="all-my-labs">{{ t('myLabs.allMyLabs') }}</router-link>
    </PageHeader>
    <ClassesElsewhereNotice />

    <div v-if="!labs.length && isLoading" class="labinux-row-skeleton" aria-busy="true"><span v-for="n in 4" :key="n"></span></div>
    <EmptyState v-else-if="error" :icon="TriangleAlert" :title="error" description="" :action-text="t('myLabs.retry')" @action="load" />
    <EmptyState v-else-if="!labs.length" :icon="FlaskConical" :title="t('myLabs.emptyTitle')" :description="t('myLabs.empty')" />

    <template v-else>
      <CurrentLabBillboard
        v-if="current"
        :lab="current"
        :path="currentPath"
        :busy="!!busyLabId"
        :rebuilding="busyLabId === current.id"
        :aria-label="t('myLabs.current')"
        data-testid="current-lab"
        @rebuild="handleRebuild(current)"
      />

      <div class="labinux-my-labs-tools">
        <FilterChips v-model="standing" :options="standings" :label="t('myLabs.filter')" />
        <input v-model="search" type="search" class="form-control" :aria-label="t('myLabs.search')" :placeholder="t('myLabs.search')" />
      </div>

      <p v-if="!shown.length" class="labinux-my-labs-none">{{ t('myLabs.none') }}</p>
      <template v-for="(section, index) in shown" :key="section.key">
        <h2 v-if="startsGroup(index)" class="labinux-section-title labinux-my-labs-group">{{ groupTitle(section) }}</h2>
        <FoldSection :title="titleOf(section)" :meta="metaOf(section)" :folded="isShut(section)" data-testid="lab-section" :data-section="section.kind" @toggle="toggleFold(section.key)">
          <template v-if="section.kind === 'admin'" #badge><AdminBadge icon-only /></template>
          <p v-if="section.kind === 'class' && section.path" class="labinux-my-labs-intro" data-testid="lab-section-intro">{{ pathIntro(section.all) }}</p>
          <RowList>
            <LabRow
              v-for="{ lab, deadline, position } in section.labs"
              :key="lab.id"
              :lab="lab"
              :deadline="deadline"
              :position="position"
              :locked-behind="lab.scenario?.path_lock?.previous_scenario_title"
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
import RowList from '../Common/RowList.vue'
import CurrentLabBillboard from '../Labs/CurrentLabBillboard.vue'
import LabRow from '../Labs/LabRow.vue'
import ScenarioImportButton from '../ScenarioEditor/ScenarioImportButton.vue'
import ScenarioProvisioningOverlay from '../Terminal/ScenarioProvisioningOverlay.vue'
import { useFoldedSections } from '../../composables/useFoldedSections'
import { useLabLaunch } from '../../composables/useLabLaunch'
import { useLearnsHere } from '../../composables/useLearnsHere'
import { useMyLabs, type LabSection, type LabStanding, type MyLab } from '../../composables/useMyLabs'
import { useLoadedLabs } from '../../composables/useLoadedLabs'
import { useNotification } from '../../composables/useNotification'
import { useScenarioEditorAccess } from '../../composables/useScenarioEditorAccess'
import { useScenarioExport } from '../../composables/useScenarioExport'
import { isExamAlreadySubmitted } from '../../composables/useScenarioRunRecovery'
import { useTranslations } from '../../composables/useTranslations'
import { scenarioSessionService } from '../../services/domain/scenario'

const { t } = useTranslations({
  en: {
    myLabs: {
      title: 'My labs',
      allMyLabs: 'All my labs',
      retry: 'Retry',
      emptyTitle: 'No lab yet',
      empty: 'Your labs appear here as soon as your trainer gives you one.',
      current: 'The lab you are on',
      filter: 'Filter the labs',
      all: 'All',
      todo: 'To do',
      going: 'In progress',
      done: 'Finished',
      locked: 'Locked',
      search: 'Search for a lab',
      none: 'No lab matches.',
      labs: '1 lab | {n} labs',
      finished: 'none finished | 1 finished | {n} finished',
      outsidePaths: 'Other labs of the class',
      classPath: 'Your class\'s learning path.',
      lockedClassPath: 'Your class\'s learning path: play the labs in order.',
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
      allMyLabs: 'Tous mes labs',
      retry: 'Réessayer',
      emptyTitle: 'Aucun lab pour le moment',
      empty: 'Vos labs apparaissent ici dès que votre formateur vous en donne un.',
      current: 'Le lab en cours',
      filter: 'Filtrer les labs',
      all: 'Tous',
      todo: 'À faire',
      going: 'En cours',
      done: 'Terminés',
      locked: 'Verrouillés',
      search: 'Rechercher un lab',
      none: 'Aucun lab ne correspond.',
      labs: '1 lab | {n} labs',
      finished: 'aucun terminé | 1 terminé | {n} terminés',
      outsidePaths: 'Autres labs de la classe',
      classPath: 'Parcours de votre classe.',
      lockedClassPath: 'Parcours de votre classe\u00a0: faites les labs dans l\'ordre.',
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
const { labs, current, currentPath, sections, severalClasses } = useMyLabs(scenarios, runs)

// --- What is shown ----------------------------------------------------------------------

const search = ref('')
const standing = ref('all')
const STANDINGS: LabStanding[] = ['todo', 'going', 'done']
// A lab a path keeps closed is not one to do yet: it has its own chip.
const filterStanding = (lab: MyLab) => lab.standing === 'todo' && lab.scenario?.path_lock ? 'locked' : lab.standing
const lockedCount = computed(() => found.value.filter(lab => filterStanding(lab) === 'locked').length)

const searched = computed(() => search.value.trim().toLowerCase())
const isFound = (lab: MyLab) => [lab.title, lab.scenario?.description ?? ''].some(words => words.toLowerCase().includes(searched.value))
const standings = computed(() => [
  { value: 'all', label: t('myLabs.all'), count: found.value.length },
  ...STANDINGS.map(value => ({ value, label: t(`myLabs.${value}`), count: found.value.filter(lab => filterStanding(lab) === value).length })),
  // Only once a path holds one: otherwise the chip would always say 0.
  ...(lockedCount.value ? [{ value: 'locked', label: t('myLabs.locked'), count: lockedCount.value }] : [])
])
// ?class=<id>: the welcome page's class card opens that class's labs alone.
const focusedClass = computed(() => (route.query.class as string) || '')
const inFocus = (section: LabSection) => !focusedClass.value || (section.kind === 'class' && section.classId === focusedClass.value)
const focusedLabIds = computed(() => new Set(sections.value.filter(inFocus).flatMap(section => section.labs.map(({ lab }) => lab.id))))
// The counts of the filter chips count the labs shown: one class's alone when it is asked for.
const found = computed(() => labs.value.filter(lab => isFound(lab) && (!focusedClass.value || focusedLabIds.value.has(lab.id))))
const shown = computed(() => sections.value
  .filter(inFocus)
  .map(section => ({ ...section, all: section.labs, labs: section.labs.filter(({ lab }) => isFound(lab) && (standing.value === 'all' || filterStanding(lab) === standing.value)) }))
  .filter(section => section.labs.length > 0)
)

// ?scenario=<id>: the editor's Play, for a lab it may not preview, brings the
// author to it here: launching stays this page's own flow.
// Its chip gone once nothing is held, the filter goes back to all.
watch(lockedCount, n => { if (!n && standing.value === 'locked') standing.value = 'all' })

const focusedId = computed(() => (route.query.scenario as string) || '')
watch(scenarios, async () => {
  if (!focusedId.value) return
  await nextTick()
  document.querySelector(`[data-scenario-id="${CSS.escape(focusedId.value)}"]`)?.scrollIntoView?.({ block: 'center' })
})

const { isFolded, toggleFold } = useFoldedSections('mine')
const hasClassLabs = computed(() => sections.value[0]?.kind === 'class')
/** Beside a class's labs, the others wait folded. */
const startsFolded = (section: LabSection) => section.kind !== 'class' && (section.kind !== 'open' || hasClassLabs.value)
function isShut(section: LabSection): boolean {
  const narrowed = searched.value !== '' || standing.value !== 'all'
  if (narrowed || section.labs.some(({ lab }) => lab.id === focusedId.value)) return false
  return isFolded(section.key) !== startsFolded(section)
}

// --- Its headings -----------------------------------------------------------------------

const hasPath = (section: LabSection) => sections.value.some(other => other.kind === 'class' && other.classId === section.classId && other.path)

// ocf-core says a lab is held on each lab: a path holding one keeps its order.
// Read on all the path's labs, not only those a filter shows.
const pathIntro = (labs: LabSection['labs']) =>
  t(labs.some(({ lab }) => lab.scenario?.path_lock) ? 'myLabs.lockedClassPath' : 'myLabs.classPath')

function titleOf(section: LabSection): string {
  if (section.kind !== 'class') return t(`myLabs.${section.kind}`)
  if (section.path) return section.path
  if (!section.classId) return t('myLabs.organizationLabs')
  return t(hasPath(section) ? 'myLabs.outsidePaths' : 'myLabs.classLabs')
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

.labinux-my-labs-intro {
  margin: 0;
  padding: 0 var(--spacing-md) var(--spacing-sm);
  color: var(--color-text-secondary);
}

.labinux-my-labs-none {
  margin: 0;
  padding: var(--spacing-md);
  color: var(--color-text-muted);
}
</style>
