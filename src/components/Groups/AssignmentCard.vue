<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */
-->

<template>
  <div class="card assignment-card" :class="{ 'assignment-card--hidden': !assignment.is_active }">
    <div class="assignment-card-body">
    <div class="assignment-info">
      <div class="assignment-title">
        <template v-if="assignment.scenario">{{ assignment.scenario.title }}</template>
        <span v-else class="text-muted" data-testid="assignment-lab-deleted">{{ t('groupScenarios.labDeleted') }}</span>
        <span v-if="isOrgScenario" class="source-badge org-badge">
          <i class="fas fa-building"></i> {{ t('groupScenarios.orgScenario') }}
        </span>
      </div>
      <div class="assignment-meta">
        <span
          v-if="assignment.scenario?.difficulty"
          class="badge"
          :class="difficultyVariant"
        >
          {{ translateDifficulty(assignment.scenario.difficulty) }}
        </span>
        <span class="start-date-text">
          <i class="fas fa-calendar-plus"></i>
          {{ assignment.start_date ? formatDate(assignment.start_date) : t('groupScenarios.noStartDate') }}
        </span>
        <span class="deadline-text">
          <i class="fas fa-calendar"></i>
          {{ assignment.deadline ? formatDate(assignment.deadline) : t('groupScenarios.noDeadline') }}
        </span>
        <span
          class="badge visibility-badge"
          :class="assignment.is_active ? 'badge-success' : 'badge-secondary'"
          data-test="visibility-badge"
        >
          <i :class="assignment.is_active ? 'fas fa-eye' : 'fas fa-eye-slash'"></i>
          {{ assignment.is_active ? t('groupScenarios.visible') : t('groupScenarios.hidden') }}
        </span>
        <span
          class="badge"
          :class="[isPublished ? 'badge-success' : 'badge-secondary', { 'ocf-slot-reserved': !showsPublication }]"
          data-testid="results-published-badge"
        >
          <i :class="isPublished ? 'fas fa-bullhorn' : 'fas fa-lock'"></i>
          {{ isPublished
            ? t('groupScenarios.resultsPublishedOn', { date: formatDate(assignment.results_published_at!) })
            : t('groupScenarios.resultsNotPublished') }}
        </span>
      </div>

      <!-- Progress -->
      <div class="assignment-progress">
        <template v-if="hasProgress">
          <ProgressBar :value="progress!.completed_count" :max="progress!.total_count" />
          <span class="assignment-progress-text">
            <strong class="assignment-progress-count">{{ progress!.completed_count }}/{{ progress!.total_count }}</strong>
            <span class="assignment-progress-done">{{ t('groupScenarios.progressDone') }}</span>
          </span>
          <span v-if="progress!.avg_grade != null" class="assignment-progress-avg">
            {{ t('groupScenarios.progressAvg') }}
            <span class="assignment-progress-avg-value">{{ Math.round(progress!.avg_grade) }}%</span>
          </span>
        </template>
        <span v-else class="text-muted">{{ t('groupScenarios.noAttempts') }}</span>
      </div>
    </div>

    <div v-if="canEditGroup" class="assignment-actions">
      <button
        class="btn btn-secondary btn-sm btn-toggle-visibility"
        data-test="action-toggle-visibility"
        :aria-pressed="!assignment.is_active"
        :disabled="togglingVisibility"
        :title="assignment.is_active ? t('groupScenarios.hideHint') : t('groupScenarios.showHint')"
        @click="$emit('toggle-visibility')"
      >
        <i
          :class="togglingVisibility
            ? 'fas fa-spinner fa-spin'
            : (assignment.is_active ? 'fas fa-eye-slash' : 'fas fa-eye')"
        ></i>
        {{ assignment.is_active ? t('groupScenarios.hideFromLearners') : t('groupScenarios.showToLearners') }}
      </button>

      <!-- One button whose label flips, so publishing moves nothing. Hidden,
           not removed, where grades are never withheld: progress (which says
           so) arrives after the card, and the row must not jump then. -->
      <button
        v-if="isPublished"
        class="btn btn-secondary btn-sm"
        data-testid="results-unpublish"
        :class="{ 'ocf-slot-reserved': !showsPublication }"
        :disabled="publishingResults"
        @click="$emit('unpublish-results')"
      >
        <i :class="publishingResults ? 'fas fa-spinner fa-spin' : 'fas fa-eye-slash'"></i>
        {{ t('groupScenarios.unpublishResults') }}
      </button>
      <button
        v-else
        class="btn btn-secondary btn-sm"
        data-testid="results-publish"
        :class="{ 'ocf-slot-reserved': !showsPublication }"
        :disabled="publishingResults"
        @click="$emit('publish-results')"
      >
        <i :class="publishingResults ? 'fas fa-spinner fa-spin' : 'fas fa-bullhorn'"></i>
        {{ t('groupScenarios.publishResults') }}
      </button>

      <button class="btn btn-primary btn-sm btn-view-results" @click="$emit('view-results')">
        <i class="fas fa-chart-bar"></i>
        {{ t('groupScenarios.viewResults') }}
        <i class="fas fa-arrow-right"></i>
      </button>

      <DropdownMenu>
        <button
          class="ocf-dropdown-item"
          data-test="action-bulk-start"
          :disabled="bulkStarting"
          @click="$emit('bulk-start')"
        >
          <i :class="bulkStarting ? 'fas fa-spinner fa-spin' : 'fas fa-play'"></i>
          <span>{{ bulkStarting ? t('groupScenarios.starting') : t('groupScenarios.bulkStart') }}</span>
        </button>
        <button
          class="ocf-dropdown-item"
          data-test="action-prepare-lab"
          @click="$emit('prepare-lab')"
        >
          <i class="fas fa-server"></i>
          <span>{{ t('groupScenarios.prepareLab') }}</span>
        </button>
        <button
          class="ocf-dropdown-item"
          data-test="action-reset"
          @click="$emit('reset')"
        >
          <i class="fas fa-undo"></i>
          <span>{{ t('groupScenarios.resetSessions') }}</span>
        </button>
        <button
          class="ocf-dropdown-item"
          data-test="action-export-json"
          @click="$emit('export-json')"
        >
          <i class="fas fa-file-download"></i>
          <span>{{ t('groupScenarios.exportJson') }}</span>
        </button>
        <button
          class="ocf-dropdown-item"
          data-test="action-export-archive"
          @click="$emit('export-archive')"
        >
          <i class="fas fa-file-archive"></i>
          <span>{{ t('groupScenarios.exportKillercoda') }}</span>
        </button>
        <button
          class="ocf-dropdown-item ocf-dropdown-item--danger"
          data-test="action-remove"
          @click="$emit('remove')"
        >
          <i class="fas fa-trash"></i>
          <span>{{ t('groupScenarios.removeAssignment') }}</span>
        </button>
      </DropdownMenu>
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { formatDate } from '../../utils/scenarioDisplay'
import ProgressBar from '../Common/ProgressBar.vue'
import DropdownMenu from '../Common/DropdownMenu.vue'
import type { ScenarioAssignment, AssignmentProgress } from '../../types/groupScenarios'

const props = defineProps<{
  assignment: ScenarioAssignment
  progress: AssignmentProgress | null
  canEditGroup: boolean
  bulkStarting: boolean
  togglingVisibility?: boolean
  publishingResults?: boolean
}>()

defineEmits<{
  'view-results': []
  'bulk-start': []
  'prepare-lab': []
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
    groupScenarios: {
      viewResults: 'View results',
      labDeleted: 'Deleted lab',
      bulkStart: 'Start for All',
      starting: 'Starting sessions...',
      prepareLab: 'Prepare the class\'s machines',
      resetSessions: 'Reset Sessions',
      removeAssignment: 'Remove',
      exportJson: 'Export JSON',
      exportKillercoda: 'Export KillerCoda',
      visible: 'Visible',
      hidden: 'Hidden',
      hideFromLearners: 'Hide from learners',
      showToLearners: 'Show to learners',
      hideHint: 'Learners will no longer see or launch this lab. Their progress is kept.',
      showHint: 'Learners will see this lab again (within its start date and deadline).',
      noStartDate: 'No start date',
      noDeadline: 'No deadline',
      orgScenario: 'Org',
      difficultyBeginner: 'Beginner',
      difficultyIntermediate: 'Intermediate',
      difficultyAdvanced: 'Advanced',
      progressDone: 'done',
      progressAvg: 'avg',
      noAttempts: 'No attempts yet',
      publishResults: 'Publish results',
      unpublishResults: 'Hide results',
      resultsPublishedOn: 'Results published {date}',
      resultsNotPublished: 'Results not published'
    }
  },
  fr: {
    groupScenarios: {
      viewResults: 'Voir les résultats',
      labDeleted: 'Lab supprimé',
      bulkStart: 'Démarrer pour tous',
      starting: 'Démarrage des sessions...',
      prepareLab: 'Préparer les machines de la classe',
      resetSessions: 'Réinitialiser',
      removeAssignment: 'Supprimer',
      exportJson: 'Exporter JSON',
      exportKillercoda: 'Exporter KillerCoda',
      visible: 'Visible',
      hidden: 'Masqué',
      hideFromLearners: 'Masquer aux apprenants',
      showToLearners: 'Rendre visible',
      hideHint: 'Les apprenants ne verront plus ce lab et ne pourront plus le lancer. Leur progression est conservée.',
      showHint: 'Les apprenants verront de nouveau ce lab (dans la limite de ses dates de début et de fin).',
      noStartDate: 'Pas de date de début',
      noDeadline: 'Pas de date limite',
      orgScenario: 'Org',
      difficultyBeginner: 'Débutant',
      difficultyIntermediate: 'Intermédiaire',
      difficultyAdvanced: 'Avancé',
      progressDone: 'terminés',
      progressAvg: 'moy.',
      noAttempts: 'Aucune tentative',
      publishResults: 'Publier les résultats',
      unpublishResults: 'Masquer les résultats',
      resultsPublishedOn: 'Résultats publiés le {date}',
      resultsNotPublished: 'Résultats non publiés'
    }
  }
})

const isPublished = computed(() => !!props.assignment.results_published_at)
// Publication only matters for a scenario with an exam quiz; a published one
// stays shown so the teacher can still hide its results.
const showsPublication = computed(() => isPublished.value || props.progress?.has_exam_quiz === true)
const isOrgScenario = computed(() => props.assignment.scenario?.organization_id != null)
const hasProgress = computed(() => !!props.progress && props.progress.total_count > 0)

// Difficulty → a DS badge variant. Kept distinct from the status badge's
// success/secondary variants so the two badges never collide visually.
const difficultyVariant = computed(() => {
  switch (props.assignment.scenario?.difficulty) {
    case 'beginner': return 'badge-primary'
    case 'intermediate': return 'badge-warning'
    case 'advanced': return 'badge-danger'
    default: return 'badge-secondary'
  }
})

function translateDifficulty(difficulty: string): string {
  const difficultyMap: Record<string, string> = {
    beginner: t('groupScenarios.difficultyBeginner'),
    intermediate: t('groupScenarios.difficultyIntermediate'),
    advanced: t('groupScenarios.difficultyAdvanced')
  }
  return difficultyMap[difficulty] || difficulty
}
</script>

<style scoped>
/* The DS `.card` supplies chrome (border/radius/shadow/bg/hover) but NO padding
   (that normally comes from `.card-body`, which we don't use here) — so add the
   internal inset here. `container-type: inline-size` makes the card a query
   container so the inner layout reacts to the CARD's own width, not the
   viewport (the group-detail content area is a sub-768px container even when
   the window is wide — a viewport `@media` query would never fire there). */
.assignment-card {
  padding: var(--spacing-md) var(--spacing-lg);
  box-sizing: border-box;
  container-type: inline-size;
  /* The DS `.card` sets `overflow: hidden` (corner-clipping). This card has no
     content that needs clipping, but the overflow menu (DropdownMenu) drops
     below the trigger and would be CLIPPED by it — so let it escape the card. */
  overflow: visible;
}

/* The actual layout: info on the left, actions on the right. */
.assignment-card-body {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  gap: var(--spacing-md);
}

.assignment-info {
  flex: 1;
  min-width: 0;
}

.assignment-title {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  font-size: var(--font-size-md);
  margin-bottom: var(--spacing-xs);
}

.assignment-meta {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  flex-wrap: wrap;
}

.source-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.7rem;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.org-badge {
  background: var(--color-info-bg);
  color: var(--color-info);
}

.start-date-text,
.deadline-text {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

/* Progress row layout (bar comes from <ProgressBar>) */
.assignment-progress {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-sm);
  font-size: var(--font-size-sm);
  flex-wrap: wrap;
}

.assignment-progress :deep(.progress) {
  flex: 0 0 140px;
}

.assignment-progress-text {
  display: inline-flex;
  align-items: baseline;
  gap: var(--spacing-xs);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.assignment-progress-count {
  color: var(--color-text-primary);
  font-variant-numeric: tabular-nums;
}

.assignment-progress-done {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.assignment-progress-avg {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: 2px 8px;
  border-radius: var(--border-radius-sm);
  background-color: var(--color-info-bg);
  color: var(--color-info);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
}

.assignment-progress-avg-value {
  font-variant-numeric: tabular-nums;
}

/* Actions row */
.assignment-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  flex-shrink: 0;
}

.btn-view-results,
.btn-toggle-visibility {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  white-space: nowrap;
}

.visibility-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* Hidden from learners: dim the info block so the teacher spots it at a
   glance; the actions stay at full strength (the teacher can still act). */
.assignment-card--hidden .assignment-info {
  opacity: 0.6;
}

/* Narrow CARD width (e.g. the sub-768px group-detail content area): stack the
   info block above the actions, with the actions full-width and right-aligned.
   Uses a container query so it reacts to the card's width, not the viewport. */
@container (max-width: 560px) {
  .assignment-card-body {
    flex-direction: column;
    align-items: stretch;
    gap: var(--spacing-md);
  }

  .assignment-meta {
    flex-wrap: wrap;
  }

  .assignment-actions {
    width: 100%;
    justify-content: flex-end;
  }
}
.ocf-slot-reserved {
  visibility: hidden;
}
</style>
