<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A lab of a class, in its learning path or on its own: whether the learners see it, its
 * dates, how far the class has got, and what the trainer can do with it.
 */
-->

<template>
  <ListRow lead-on-top class="labinux-assignment-row" :title="title" :details="details" menu-testid="assignment-menu">
    <template #lead><span v-if="position" class="badge badge-soft-neutral labinux-badge-rank labinux-assignment-position"><span aria-hidden="true" data-testid="assignment-position">{{ position }}</span><span class="ocf-sr-only">{{ t('assignmentRow.position', { n: position }) }}</span></span><span v-else-if="onPath" class="badge labinux-badge-rank labinux-assignment-position is-empty" aria-hidden="true"></span><StateLabel :tone="assignment.is_active ? 'success' : 'muted'" :over="!assignment.is_active" data-testid="assignment-visibility">{{ assignment.is_active ? t('assignmentRow.visible') : t('assignmentRow.hidden') }}</StateLabel></template>
    <!-- Taken off its path, a lab is kept for its results only: nothing to show or start. -->
    <template v-if="canEditGroup && !assignment.removed_from_path" #action>
      <Button variant="ghost" :disabled="togglingVisibility" :title="assignment.is_active ? t('assignmentRow.hideHint') : t('assignmentRow.showHint')" data-testid="toggle-visibility" @click="emit('toggle-visibility')">{{ assignment.is_active ? t('assignmentRow.hide') : t('assignmentRow.show') }}</Button>
      <Button variant="outline-primary" :loading="bulkStarting" data-testid="bulk-start" @click="emit('bulk-start')">{{ t('assignmentRow.start') }}</Button>
    </template>
    <template v-if="canEditGroup" #menu>
      <button type="button" class="ocf-dropdown-item" data-testid="prepare-lab" @click="emit('prepare-lab')">{{ t('assignmentRow.prepare') }}</button>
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
  /** Its place on the class's learning path, from 1; none for a lab on its own. */
  position?: number
  /** In a path's list: a lab with no place keeps the place's room, so the titles line up. */
  onPath?: boolean
}>()

const emit = defineEmits<{
  'bulk-start': []
  'prepare-lab': []
  reset: []
  remove: []
  'export-json': []
  'export-archive': []
  'toggle-visibility': []
}>()

const { t } = useTranslations({
  en: {
    assignmentRow: {
      labDeleted: 'Deleted lab',
      position: 'Lab {n} of the learning path',
      removedFromPath: 'taken off the learning path',
      visible: 'Visible',
      hidden: 'Hidden',
      hide: 'Hide',
      show: 'Show',
      hideHint: 'Learners will no longer see or launch this lab. Their progress is kept.',
      showHint: 'Learners will see this lab again (within its start date and deadline).',
      start: 'Start for all',
      prepare: 'Prepare the machines',
      reset: 'Reset the sessions',
      exportJson: 'Export as JSON',
      exportKillercoda: 'Export for KillerCoda',
      remove: 'Remove from the class',
      opensOn: 'opens on {date}',
      dueOn: 'due on {date}',
      noDeadline: 'no deadline',
      done: 'finished by {done} of {total}',
      average: '{grade}% on average',
      notStarted: 'nobody has started it'
    }
  },
  fr: {
    assignmentRow: {
      labDeleted: 'Lab supprimé',
      position: 'Lab {n} du parcours',
      removedFromPath: 'retiré du parcours',
      visible: 'Visible',
      hidden: 'Masqué',
      hide: 'Masquer',
      show: 'Montrer',
      hideHint: 'Les apprenants ne verront plus ce lab et ne pourront plus le lancer. Leur progression est conservée.',
      showHint: 'Les apprenants verront de nouveau ce lab (dans la limite de ses dates de début et de fin).',
      start: 'Démarrer pour tous',
      prepare: 'Préparer les machines',
      reset: 'Remettre à zéro',
      exportJson: 'Exporter en JSON',
      exportKillercoda: 'Exporter pour KillerCoda',
      remove: 'Retirer de la classe',
      opensOn: 'ouvre le {date}',
      dueOn: 'à rendre le {date}',
      noDeadline: 'sans date limite',
      done: 'terminé par {done} sur {total}',
      average: '{grade} % en moyenne',
      notStarted: 'personne ne l\'a commencé'
    }
  }
})

const { formatDate } = useFormatters()

const title = computed(() => props.assignment.scenario?.title ?? t('assignmentRow.labDeleted'))

const details = computed(() => {
  const { start_date, deadline } = props.assignment
  const parts: string[] = []
  if (start_date && Date.parse(start_date) > Date.now()) parts.push(t('assignmentRow.opensOn', { date: formatDate(start_date) }))
  parts.push(deadline ? t('assignmentRow.dueOn', { date: formatDate(deadline) }) : t('assignmentRow.noDeadline'))
  if (!props.progress?.total_count) {
    parts.push(t('assignmentRow.notStarted'))
  } else {
    parts.push(t('assignmentRow.done', { done: props.progress.completed_count, total: props.progress.total_count }))
    if (props.progress.avg_grade != null) parts.push(t('assignmentRow.average', { grade: Math.round(props.progress.avg_grade) }))
  }
  // Taken off its path, it stays hidden here with its results (ocf-core never deletes it).
  if (props.assignment.removed_from_path) {
    parts.push(t('assignmentRow.removedFromPath'))
  }
  const line = parts.join(' · ')
  return line.charAt(0).toUpperCase() + line.slice(1)
})
</script>

<style scoped>
.labinux-assignment-position {
  margin-right: var(--spacing-sm);
}

.labinux-assignment-position.is-empty {
  visibility: hidden;
}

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
