<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A lab of a class, in the list of its course: whether the learners see it, its
 * dates, how far the class has got, and what the trainer can do with it.
 */
-->

<template>
  <ListRow lead-on-top class="labinux-assignment-row" :title="title" :details="details" menu-testid="assignment-menu">
    <template #lead><StateLabel :tone="assignment.is_active ? 'success' : 'muted'" :over="!assignment.is_active" data-testid="assignment-visibility">{{ assignment.is_active ? t('assignmentRow.visible') : t('assignmentRow.hidden') }}</StateLabel></template>
    <template v-if="canEditGroup" #action>
      <Button variant="ghost" :disabled="togglingVisibility" :title="assignment.is_active ? t('assignmentRow.hideHint') : t('assignmentRow.showHint')" data-testid="toggle-visibility" @click="emit('toggle-visibility')">{{ assignment.is_active ? t('assignmentRow.hide') : t('assignmentRow.show') }}</Button>
      <Button variant="outline-primary" :loading="bulkStarting" data-testid="bulk-start" @click="emit('bulk-start')">{{ t('assignmentRow.start') }}</Button>
    </template>
    <template v-if="canEditGroup" #menu>
      <button type="button" class="ocf-dropdown-item" data-testid="view-results" @click="emit('view-results')">{{ t('assignmentRow.results') }}</button>
      <button v-if="published" type="button" class="ocf-dropdown-item" :disabled="publishingResults" data-testid="results-unpublish" @click="emit('unpublish-results')">{{ t('assignmentRow.unpublish') }}</button>
      <button v-else-if="withholdsGrades" type="button" class="ocf-dropdown-item" :disabled="publishingResults" data-testid="results-publish" @click="emit('publish-results')">{{ t('assignmentRow.publish') }}</button>
      <button type="button" class="ocf-dropdown-item" data-testid="prepare-lab" @click="emit('prepare-lab')">{{ t('assignmentRow.prepare') }}</button>
      <button type="button" class="ocf-dropdown-item" data-testid="change-course" @click="emit('change-course')">{{ t('assignmentRow.changeCourse') }}</button>
      <button type="button" class="ocf-dropdown-item" data-testid="reset" @click="emit('reset')">{{ t('assignmentRow.reset') }}</button>
      <button type="button" class="ocf-dropdown-item" data-testid="export-json" @click="emit('export-json')">{{ t('assignmentRow.exportJson') }}</button>
      <button type="button" class="ocf-dropdown-item" data-testid="export-archive" @click="emit('export-archive')">{{ t('assignmentRow.exportKillercoda') }}</button>
      <button type="button" class="ocf-dropdown-item ocf-dropdown-item--danger" data-testid="remove" @click="emit('remove')">{{ t('assignmentRow.remove') }}</button>
    </template>
  </ListRow>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import Button from '../UI/Button.vue'
import ListRow from '../Common/ListRow.vue'
import StateLabel from '../Common/StateLabel.vue'
import type { ScenarioAssignment, AssignmentProgress } from '../../types/groupScenarios'

const props = defineProps<{
  assignment: ScenarioAssignment
  progress: AssignmentProgress | null
  canEditGroup: boolean
  bulkStarting: boolean
  togglingVisibility?: boolean
  publishingResults?: boolean
}>()

const emit = defineEmits<{
  'view-results': []
  'bulk-start': []
  'prepare-lab': []
  'change-course': []
  reset: []
  remove: []
  'export-json': []
  'export-archive': []
  'toggle-visibility': []
  'publish-results': []
  'unpublish-results': []
}>()

const { t } = useTranslations({
  en: {
    assignmentRow: {
      labDeleted: 'Deleted lab',
      visible: 'Visible',
      hidden: 'Hidden',
      hide: 'Hide',
      show: 'Show',
      hideHint: 'Learners will no longer see or launch this lab. Their progress is kept.',
      showHint: 'Learners will see this lab again (within its start date and deadline).',
      start: 'Start for all',
      results: 'View the results',
      publish: 'Publish the grades',
      unpublish: 'Hide the grades',
      prepare: 'Prepare the machines',
      changeCourse: 'Change course',
      reset: 'Reset the sessions',
      exportJson: 'Export as JSON',
      exportKillercoda: 'Export for KillerCoda',
      remove: 'Remove from the class',
      opensOn: 'opens on {date}',
      dueOn: 'due on {date}',
      noDeadline: 'no deadline',
      done: 'finished by {done} of {total}',
      average: '{grade}% on average',
      notStarted: 'nobody has started it',
      published: 'grades published on {date}',
      withheld: 'grades not published'
    }
  },
  fr: {
    assignmentRow: {
      labDeleted: 'Lab supprimé',
      visible: 'Visible',
      hidden: 'Masqué',
      hide: 'Masquer',
      show: 'Montrer',
      hideHint: 'Les apprenants ne verront plus ce lab et ne pourront plus le lancer. Leur progression est conservée.',
      showHint: 'Les apprenants verront de nouveau ce lab (dans la limite de ses dates de début et de fin).',
      start: 'Démarrer pour tous',
      results: 'Voir les résultats',
      publish: 'Publier les notes',
      unpublish: 'Masquer les notes',
      prepare: 'Préparer les machines',
      changeCourse: 'Changer de cours',
      reset: 'Remettre à zéro',
      exportJson: 'Exporter en JSON',
      exportKillercoda: 'Exporter pour KillerCoda',
      remove: 'Retirer de la classe',
      opensOn: 'ouvre le {date}',
      dueOn: 'à rendre le {date}',
      noDeadline: 'sans date limite',
      done: 'terminé par {done} sur {total}',
      average: '{grade} % en moyenne',
      notStarted: 'personne ne l\'a commencé',
      published: 'notes publiées le {date}',
      withheld: 'notes non publiées'
    }
  }
})

const { formatDate } = useFormatters()

const title = computed(() => props.assignment.scenario?.title ?? t('assignmentRow.labDeleted'))
const published = computed(() => !!props.assignment.results_published_at)
/** An exam: its grades wait for the trainer to publish them. */
const withholdsGrades = computed(() => props.progress?.has_exam_quiz === true)

const details = computed(() => {
  const { start_date, deadline, results_published_at } = props.assignment
  const parts: string[] = []
  if (start_date && Date.parse(start_date) > Date.now()) parts.push(t('assignmentRow.opensOn', { date: formatDate(start_date) }))
  parts.push(deadline ? t('assignmentRow.dueOn', { date: formatDate(deadline) }) : t('assignmentRow.noDeadline'))
  if (!props.progress?.total_count) {
    parts.push(t('assignmentRow.notStarted'))
  } else {
    parts.push(t('assignmentRow.done', { done: props.progress.completed_count, total: props.progress.total_count }))
    if (props.progress.avg_grade != null) parts.push(t('assignmentRow.average', { grade: Math.round(props.progress.avg_grade) }))
  }
  if (results_published_at) parts.push(t('assignmentRow.published', { date: formatDate(results_published_at) }))
  else if (withholdsGrades.value) parts.push(t('assignmentRow.withheld'))
  const line = parts.join(' · ')
  return line.charAt(0).toUpperCase() + line.slice(1)
})
</script>

<style scoped>
.labinux-assignment-row .labinux-state {
  width: 104px;
}

/* "Masquer" and "Montrer" take the same room, so a click moves nothing. */
.labinux-assignment-row :deep(.btn-ghost) {
  flex: none;
  width: 92px;
}

/* No room for both buttons and the menu on a phone: this one goes under them. */
@media (max-width: 480px) {
  .labinux-assignment-row :deep(.labinux-list-row-actions) {
    flex-wrap: wrap;
  }

  .labinux-assignment-row :deep(.btn-ghost) {
    flex: 1 1 100%;
    order: 1;
  }
}
</style>
