<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * "Bilan": what the class did, lab by lab, under the same learning paths as the page
 * that prepares them; the grades to publish; and the two records kept of the
 * class, its participation and its commands.
 */
-->

<template>
  <div class="labinux-results">
    <div class="labinux-results-head">
      <h2>{{ hasPaths ? t('classResults.titleByPath') : t('classResults.title') }}</h2>
      <Button v-if="assignments.length" variant="outline-primary" data-testid="export-results" @click="exportCsv">{{ t('classResults.export') }}</Button>
    </div>

    <EmptyState v-if="error" :icon="TriangleAlert" :title="error" description="" :action-text="t('classResults.retry')" @action="load" />
    <div v-else-if="isLoading" class="labinux-results-skeleton" aria-busy="true"><span v-for="n in 3" :key="n"></span></div>
    <EmptyState v-else-if="!assignments.length" :icon="FlaskConical" :title="t('classResults.emptyTitle')" :description="t('classResults.empty')" />

    <FoldSection
      v-for="section in sections"
      v-else
      :key="section.key"
      :title="section.key ? section.title : t(hasPaths ? 'classResults.outsidePaths' : 'classResults.title')"
      :meta="sectionWords(section.labs)"
      :folded="isFolded(section.key)"
      :untitled="!hasPaths"
      data-testid="results-path"
      @toggle="toggleFold(section.key)"
    >
      <RowList>
        <ListRow v-for="lab in section.labs" :key="lab.id" class="labinux-results-lab" :title="titleOf(lab)" :details="labWords(lab)" data-testid="results-lab">
          <template #action>
            <Button v-if="gradesWait(lab)" variant="primary" :loading="publishingId === lab.id" data-testid="results-publish" @click="publish(lab)">{{ t('classResults.publish') }}</Button>
            <Button variant="outline-primary" data-testid="view-results" @click="opened = lab">{{ t('classResults.view') }}</Button>
          </template>
          <template v-if="lab.results_published_at" #menu>
            <button type="button" class="ocf-dropdown-item" :disabled="!!publishingId" data-testid="results-unpublish" @click="setPublished(lab, teacherService.unpublishResults)">{{ t('classResults.unpublish') }}</button>
          </template>
        </ListRow>
      </RowList>
    </FoldSection>

    <PathCompletion :group-id="groupId" :learners="liveLearners" />

    <section class="labinux-results-records" :aria-label="t('classResults.records')">
      <h2>{{ t('classResults.records') }}</h2>
      <RowList>
        <ListRow :title="t('classResults.participation')" :details="t('classResults.participationAbout')">
          <template #action><Button variant="outline-primary" :to="pathOf('participation')" data-testid="open-participation">{{ t('classResults.open') }}</Button></template>
        </ListRow>
        <ListRow :title="t('classResults.commands')" :details="t('classResults.commandsAbout')">
          <template #action><Button variant="outline-primary" :to="pathOf('commands')" data-testid="open-commands">{{ t('classResults.open') }}</Button></template>
        </ListRow>
      </RowList>
    </section>

    <LabResultsDialog :group-id="groupId" :assignment="opened" @close="closeResults" />
  </div>
</template>

<script setup lang="ts">
import { FlaskConical, TriangleAlert } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { isOnPath, useAssignmentPaths } from '../../composables/useAssignmentPaths'
import { useClassContext } from '../../composables/useClassContext'
import { useFoldedSections } from '../../composables/useFoldedSections'
import { useFormatters } from '../../composables/useFormatters'
import { useNotification } from '../../composables/useNotification'
import { useTranslations } from '../../composables/useTranslations'
import { teacherService } from '../../services/domain/scenario'
import type { LearnerLiveProgress } from '../../services/domain/scenario/teacherService'
import { useTeacherGroupsStore } from '../../stores/teacherGroups'
import type { AssignmentProgress, ScenarioAssignment } from '../../types/groupScenarios'
import { sanitizeCSVField } from '../../utils/csv'
import { downloadCsv } from '../../utils/download'
import { formatMinutes } from '../../utils/formatters'
import EmptyState from '../Common/EmptyState.vue'
import FoldSection from '../Common/FoldSection.vue'
import ListRow from '../Common/ListRow.vue'
import RowList from '../Common/RowList.vue'
import LabResultsDialog from '../Groups/LabResultsDialog.vue'
import PathCompletion from './PathCompletion.vue'
import Button from '../UI/Button.vue'

const { t } = useTranslations({
  en: {
    classResults: {
      title: 'The results',
      titleByPath: 'The results, by learning path',
      outsidePaths: 'Labs outside any learning path',
      removedFromPath: 'taken off the learning path',
      export: 'Export as CSV',
      loadError: 'The results could not be loaded.',
      retry: 'Retry',
      emptyTitle: 'No lab in this class yet',
      empty: 'The results of the labs you add to the class will be here.',
      labDeleted: 'Deleted lab',
      labs: '1 lab | {n} labs',
      finishedShare: '{share}% finished',
      average: 'average grade {grade}%',
      finishedBy: 'Nobody has finished it | Finished by {done} learner of {total} | Finished by {done} learners of {total}',
      startedOnly: '1 started it | {n} started it',
      started: '1 other started it | {n} others started it',
      notStarted: 'Nobody has started it',
      time: '{time} on average',
      published: 'grades published on {date}',
      withheld: 'grades not published',
      view: 'View the results',
      publish: 'Publish the grades',
      unpublish: 'Hide the grades',
      publishAsk: 'Learners will see their grade.',
      publishTitle: 'Publish the grades?',
      publishError: 'The grades could not be published or hidden.',
      records: 'Following the class',
      participation: 'The participation sheet',
      participationAbout: 'The days each learner worked, to print or export',
      commands: 'The commands typed',
      commandsAbout: 'To find out what happened in a machine',
      open: 'Open',
      csv: { path: 'Learning path', position: 'Place in the path', removed: 'Taken off the path', yes: 'yes', lab: 'Lab', learners: 'Learners', started: 'Started by', finished: 'Finished by', grade: 'Average grade', minutes: 'Average time (min)' }
    }
  },
  fr: {
    classResults: {
      title: 'Les résultats',
      titleByPath: 'Les résultats, par parcours',
      outsidePaths: 'Labs hors parcours',
      removedFromPath: 'retiré du parcours',
      export: 'Exporter en CSV',
      loadError: 'Impossible de charger les résultats.',
      retry: 'Réessayer',
      emptyTitle: 'Cette classe n\'a pas encore de lab',
      empty: 'Les résultats des labs que vous ajoutez à la classe apparaîtront ici.',
      labDeleted: 'Lab supprimé',
      labs: '1 lab | {n} labs',
      finishedShare: 'terminés à {share} %',
      average: 'note moyenne {grade} %',
      finishedBy: 'Aucun apprenant ne l\'a terminé | Terminé par {done} apprenant sur {total} | Terminé par {done} apprenants sur {total}',
      startedOnly: '1 l\'a commencé | {n} l\'ont commencé',
      started: '1 autre l\'a commencé | {n} autres l\'ont commencé',
      notStarted: 'Personne ne l\'a commencé',
      time: '{time} en moyenne',
      published: 'notes publiées le {date}',
      withheld: 'notes non publiées',
      view: 'Voir les résultats',
      publish: 'Publier les notes',
      unpublish: 'Masquer les notes',
      publishAsk: 'Les apprenants verront leur note.',
      publishTitle: 'Publier les notes\u00a0?',
      publishError: 'Impossible de publier ou de masquer les notes.',
      records: 'Le suivi de la classe',
      participation: 'La feuille de participation',
      participationAbout: 'Les jours où chaque apprenant a travaillé, à imprimer ou à exporter',
      commands: 'Les commandes tapées',
      commandsAbout: 'Pour comprendre ce qui s\'est passé dans une machine',
      open: 'Ouvrir',
      csv: { path: 'Parcours', position: 'Place dans le parcours', removed: 'Retiré du parcours', yes: 'oui', lab: 'Lab', learners: 'Apprenants', started: 'Commencé par', finished: 'Terminé par', grade: 'Note moyenne', minutes: 'Temps moyen (min)' }
    }
  }
})

const { groupId } = useClassContext()
const { locale } = useI18n()
const { formatDate } = useFormatters()
const { showConfirm, showError } = useNotification()
const teacherGroups = useTeacherGroupsStore()
const pathOf = (page: string) => `/classes/${groupId.value}/${page}`

// --- What the class did -----------------------------------------------------------------

const assignments = ref<ScenarioAssignment[]>([])
const progress = ref(new Map<string, AssignmentProgress>())
/** Average seconds to finish each lab; a lab nobody finished has none. */
const averageSeconds = ref(new Map<string, number>())
const isLoading = ref(true)
const error = ref('')

async function loadProgress() {
  progress.value = new Map((await teacherService.getAssignmentsProgress(groupId.value)).map(row => [row.scenario_id, row]))
}

// Who finished what on the class's paths; the page stands without it.
const liveLearners = ref<LearnerLiveProgress[]>([])
async function loadLiveLearners() {
  liveLearners.value = await teacherService.getGroupLiveProgress(groupId.value).catch(() => [])
}

async function load() {
  isLoading.value = true
  error.value = ''
  loadLiveLearners()
  try {
    const [labs] = await Promise.all([teacherService.getGroupAssignments(groupId.value), loadProgress()])
    assignments.value = labs
    isLoading.value = false
    await loadAverageTimes(labs)
  } catch (err: any) {
    error.value = err.response?.data?.error_message || t('classResults.loadError')
  } finally {
    isLoading.value = false
  }
}
onMounted(load)

// One request per lab, and only a detail of its line: a lab whose time cannot
// be read keeps everything else.
async function loadAverageTimes(labs: ScenarioAssignment[]) {
  const answers = await Promise.allSettled(labs.map(lab => teacherService.getScenarioAnalytics(groupId.value, lab.scenario_id)))
  averageSeconds.value = new Map(answers.flatMap((answer, i) =>
    answer.status === 'fulfilled' && answer.value.avg_completion_time_seconds ? [[labs[i].scenario_id, answer.value.avg_completion_time_seconds] as const] : []
  ))
}

const { sections, hasPaths } = useAssignmentPaths(assignments)
const { isFolded, toggleFold } = useFoldedSections(groupId.value)

const titleOf = (lab: ScenarioAssignment) => lab.scenario?.title ?? t('classResults.labDeleted')
const finishedBy = (lab: ScenarioAssignment) => progress.value.get(lab.scenario_id)?.completed_count ?? 0
const startedBy = (lab: ScenarioAssignment) => progress.value.get(lab.scenario_id)?.total_count ?? 0
/** The learners of the class, its staff aside; those who started, until it is known. */
const learnerCount = computed(() => teacherGroups.learnerCountOf(groupId.value) ?? Math.max(0, ...assignments.value.map(startedBy)))

// --- In words ---------------------------------------------------------------------------

/** An exam whose grades the learners do not see yet. */
const gradesWait = (lab: ScenarioAssignment) => !lab.results_published_at && progress.value.get(lab.scenario_id)?.has_exam_quiz === true

function labWords(lab: ScenarioAssignment): string {
  const done = finishedBy(lab)
  const others = startedBy(lab) - done
  const grade = progress.value.get(lab.scenario_id)?.avg_grade
  const seconds = averageSeconds.value.get(lab.scenario_id)
  const words = startedBy(lab) === 0
    ? [t('classResults.notStarted')]
    : [
        t('classResults.finishedBy', { done, total: learnerCount.value }, done),
        // "others" only beside a number that finished it: beside nobody, they are all who started.
        others > 0 ? t(done ? 'classResults.started' : 'classResults.startedOnly', { n: others }, others) : '',
        grade != null ? t('classResults.average', { grade: Math.round(grade) }) : '',
        seconds ? t('classResults.time', { time: formatMinutes(Math.max(1, seconds / 60), locale.value) }) : ''
      ]
  if (lab.removed_from_path) words.push(t('classResults.removedFromPath'))
  if (lab.results_published_at) words.push(t('classResults.published', { date: formatDate(lab.results_published_at) }))
  else if (gradesWait(lab)) words.push(t('classResults.withheld'))
  return words.filter(Boolean).join(' · ')
}

function sectionWords(shown: ScenarioAssignment[]): string {
  // A lab taken off its path keeps its line, but is not one of the path's labs.
  const labs = shown.filter(lab => !lab.learning_path_id || isOnPath(lab))
  const expected = labs.length * learnerCount.value
  const grades = labs.flatMap(lab => progress.value.get(lab.scenario_id)?.avg_grade ?? [])
  return [
    t('classResults.labs', { n: labs.length }, labs.length),
    expected ? t('classResults.finishedShare', { share: Math.round(100 * labs.reduce((sum, lab) => sum + finishedBy(lab), 0) / expected) }) : '',
    grades.length ? t('classResults.average', { grade: Math.round(grades.reduce((sum, grade) => sum + grade, 0) / grades.length) }) : ''
  ].filter(Boolean).join(' · ')
}

function exportCsv() {
  const columns = ['path', 'position', 'lab', 'removed', 'learners', 'started', 'finished', 'grade', 'minutes']
  const lines = sections.value.flatMap(section => section.labs.map(lab => {
    const grade = progress.value.get(lab.scenario_id)?.avg_grade
    const seconds = averageSeconds.value.get(lab.scenario_id)
    return [sanitizeCSVField(section.title), lab.path_position || '', sanitizeCSVField(titleOf(lab)), lab.removed_from_path ? sanitizeCSVField(t('classResults.csv.yes')) : '', learnerCount.value, startedBy(lab), finishedBy(lab), grade != null ? Math.round(grade) : '', seconds ? Math.round(seconds / 60) : '']
  }))
  downloadCsv([columns.map(column => sanitizeCSVField(t(`classResults.csv.${column}`))), ...lines].map(line => line.join(',')).join('\n'), `class-results-${groupId.value}.csv`)
}

// --- The results of one lab ----------------------------------------------------------------

const opened = ref<ScenarioAssignment | null>(null)
function closeResults() {
  opened.value = null
  loadProgress().catch(() => {})
}

const publishingId = ref('')
async function publish(lab: ScenarioAssignment) {
  if (await showConfirm(t('classResults.publishAsk'), t('classResults.publishTitle'))) await setPublished(lab, teacherService.publishResults)
}

async function setPublished(lab: ScenarioAssignment, request: (groupId: string, scenarioId: string) => Promise<string | null>) {
  publishingId.value = lab.id
  try {
    lab.results_published_at = await request(groupId.value, lab.scenario_id)
  } catch (err: any) {
    showError(err.response?.data?.error_message || t('classResults.publishError'))
  } finally {
    publishingId.value = ''
  }
}
</script>

<style scoped>
.labinux-results {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.labinux-results-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm) var(--spacing-md);
}

.labinux-results h2 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* Beside its button, the title takes the room left. */
.labinux-results-head h2 {
  flex: 1 1 240px;
}

.labinux-results-records {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: var(--spacing-sm);
}

.labinux-results-skeleton {
  display: grid;
  gap: 12px;
}

.labinux-results-skeleton span {
  height: 68px;
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-tertiary);
}

/* Two buttons do not fit beside each other on a phone. */
@media (max-width: 480px) {
  .labinux-results-lab :deep(.labinux-list-row-actions) {
    flex-wrap: wrap;
  }

  .labinux-results-lab :deep(.btn) {
    flex: 1 1 100%;
  }
}
</style>
