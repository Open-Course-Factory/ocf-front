<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The results of a class on one lab: a line per learner, the detail of each
 * attempt, the CSV exports, and another attempt at an exam.
 */
-->

<template>
    <!-- Student Results Modal (focused) -->
    <BaseModal
      :visible="!!showResultsForAssignment"
      size="xlarge"
      :show-close="false"
      no-padding
      @close="emit('close')"
    >
      <AssignmentResultsView
        v-if="showResultsForAssignment"
        :assignment="showResultsForAssignment"
        :results="scenarioResults"
        :loading="loadingResults"
        :selected-results="selectedResults"
        @close="emit('close')"
        @view-detail="handleViewDetail"
        @allow-retake="resultToRetake = $event"
        @export-all="exportResultsCsv"
        @export-single="exportSingleResult"
        @export-selected="exportSelectedResults"
        @toggle-result="toggleResult"
        @toggle-select-all="toggleSelectAll"
      />
    </BaseModal>

    <!-- Confirm Allow Retake Modal (above the results modal) -->
    <BaseModal
      :visible="!!resultToRetake"
      :title="t('labResults.allowRetakeTitle')"
      size="small"
      show-default-footer
      :confirm-text="t('labResults.allowRetakeConfirm')"
      :cancel-text="t('labResults.cancel')"
      @confirm="allowRetake(resultToRetake!)"
      @close="resultToRetake = null"
    >
      <p data-testid="retake-confirm">{{ t('labResults.allowRetakeBody') }}</p>
    </BaseModal>

    <!-- Session Detail Modal -->
    <SessionDetailModal
      :visible="showDetailModal"
      :result="selectedDetailResult"
      :group-id="groupId"
      @close="showDetailModal = false"
    />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useNotification } from '../../composables/useNotification'
import { useAssignmentResults } from '../../composables/useAssignmentResults'
import { teacherService } from '../../services/domain/scenario'
import { downloadCsv } from '../../utils/download'
import { buildSessionDetailCsv } from '../../utils/scenarioResultsCsv'
import BaseModal from '../Modals/BaseModal.vue'
import AssignmentResultsView from './AssignmentResultsView.vue'
import SessionDetailModal from './SessionDetailModal.vue'
import type { ScenarioAssignment, ScenarioResultItem } from '../../types/groupScenarios'

const props = defineProps<{
  groupId: string
  /** The lab whose results are open; null closes the dialog. */
  assignment: ScenarioAssignment | null
}>()
const emit = defineEmits<{ close: [] }>()

const { t } = useTranslations({
  en: {
    labResults: {
      allowRetakeBody: 'The learner will be able to take the exam again. Their current attempt stays in the history.',
      allowRetakeConfirm: 'Allow',
      allowRetakeError: 'Failed to allow another attempt',
      allowRetakeTitle: 'Allow another attempt?',
      attempts: 'Attempts',
      cancel: 'Cancel',
      completedAt: 'Completed',
      csvCorrectAnswer: 'Correct answer',
      csvIsCorrect: 'Correct?',
      csvNo: 'No',
      csvQuestionOrder: 'Question',
      csvQuestionText: 'Question text',
      csvQuestionType: 'Question type',
      csvQuizScore: 'Quiz score',
      csvStepType: 'Step type',
      csvStudentAnswer: 'Learner answer',
      csvYes: 'Yes',
      exportError: 'Failed to export lab',
      hintsUsed: 'Hints',
      stepOrder: 'Step',
      stepStatus: 'Status',
      stepTitle: 'Title',
      timeSpent: 'Time',
      loadError: 'The results could not be loaded',
      export: {
        name: 'Name',
        email: 'Email',
        status: 'Status',
        grade: 'Grade'
      }
    }
  },
  fr: {
    labResults: {
      allowRetakeBody: "L'apprenant pourra repasser l'examen. Sa tentative actuelle reste dans l'historique.",
      allowRetakeConfirm: 'Autoriser',
      allowRetakeError: "Échec de l'autorisation d'une nouvelle tentative",
      allowRetakeTitle: 'Autoriser une nouvelle tentative ?',
      attempts: 'Tentatives',
      cancel: 'Annuler',
      completedAt: 'Fin',
      csvCorrectAnswer: 'Bonne réponse',
      csvIsCorrect: 'Correcte ?',
      csvNo: 'Non',
      csvQuestionOrder: 'Question',
      csvQuestionText: 'Énoncé',
      csvQuestionType: 'Type de question',
      csvQuizScore: 'Score quiz',
      csvStepType: 'Type d\'étape',
      csvStudentAnswer: 'Réponse de l\'apprenant',
      csvYes: 'Oui',
      exportError: 'Échec de l\'export du lab',
      hintsUsed: 'Indices',
      stepOrder: 'Étape',
      stepStatus: 'Statut',
      stepTitle: 'Titre',
      timeSpent: 'Temps',
      loadError: 'Impossible de charger les résultats',
      export: {
        name: 'Nom',
        email: 'Email',
        status: 'Statut',
        grade: 'Note'
      }
    }
  }
})

const { showError: notifyError } = useNotification()

// Results view state + 30s polling + multi-select (composable-owned)
const {
  showResultsForAssignment,
  scenarioResults,
  loadingResults,
  selectedResults,
  handleViewResults,
  closeResults,
  toggleResult,
  toggleSelectAll
} = useAssignmentResults(() => props.groupId, () => notifyError(t('labResults.loadError')))

// Session detail modal state (the modal owns its own data engine + commands logic)
const showDetailModal = ref(false)
const selectedDetailResult = ref<ScenarioResultItem | null>(null)

watch(() => props.assignment, assignment => { assignment ? handleViewResults(assignment) : closeResults() }, { immediate: true })

const resultToRetake = ref<ScenarioResultItem | null>(null)

async function allowRetake(result: ScenarioResultItem) {
  resultToRetake.value = null
  try {
    result.retake_allowed_at = await teacherService.allowRetake(props.groupId, result.session_id)
    result.exam_locked = false
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('labResults.allowRetakeError'))
  }
}

// Open the session-detail modal; the modal owns its own data + commands logic.
function handleViewDetail(result: ScenarioResultItem) {
  selectedDetailResult.value = result
  showDetailModal.value = true
}

// Resolve the t()-backed labels for the session-detail CSV header + yes/no cells.
function detailCsvLabels() {
  return {
    name: t('labResults.export.name'),
    email: t('labResults.export.email'),
    status: t('labResults.export.status'),
    grade: t('labResults.export.grade'),
    stepOrder: t('labResults.stepOrder'),
    stepTitle: t('labResults.stepTitle'),
    stepType: t('labResults.csvStepType'),
    stepStatus: t('labResults.stepStatus'),
    attempts: t('labResults.attempts'),
    quizScore: t('labResults.csvQuizScore'),
    hintsUsed: t('labResults.hintsUsed'),
    timeSpent: t('labResults.timeSpent'),
    completedAt: t('labResults.completedAt'),
    questionOrder: t('labResults.csvQuestionOrder'),
    questionText: t('labResults.csvQuestionText'),
    questionType: t('labResults.csvQuestionType'),
    studentAnswer: t('labResults.csvStudentAnswer'),
    correctAnswer: t('labResults.csvCorrectAnswer'),
    isCorrect: t('labResults.csvIsCorrect'),
    yes: t('labResults.csvYes'),
    no: t('labResults.csvNo')
  }
}

async function exportResultsCsv() {
  if (scenarioResults.value.length === 0) return
  try {
    const ids = scenarioResults.value.map(r => r.session_id)
    const detailList = await teacherService.getSessionDetailsBulk(props.groupId, ids)
    // Zip by index — backend preserves input order per !227 contract.
    const details = scenarioResults.value.map((result, i) => ({
      result,
      detail: detailList[i]
    }))
    const csv = buildSessionDetailCsv(details, detailCsvLabels())
    const scenarioTitle = showResultsForAssignment.value?.scenario?.title || 'export'
    downloadCsv(csv, `scenario-results-${scenarioTitle}.csv`)
  } catch (err: any) {
    notifyError(err.response?.data?.error || t('labResults.exportError'))
  }
}

async function exportSingleResult(result: ScenarioResultItem) {
  try {
    const detail = await teacherService.getSessionDetail(props.groupId, result.session_id)
    const csv = buildSessionDetailCsv([{ result, detail }], detailCsvLabels())
    const studentName = (result.user_name || result.user_id).replace(/[^a-zA-Z0-9-_]/g, '_')
    const scenarioTitle = showResultsForAssignment.value?.scenario?.title || 'scenario'
    downloadCsv(csv, `${scenarioTitle}-${studentName}.csv`)
  } catch (err: any) {
    notifyError(err.response?.data?.error || t('labResults.exportError'))
  }
}

async function exportSelectedResults() {
  const selected = scenarioResults.value.filter(r => selectedResults.value.has(r.session_id))
  if (selected.length === 0) return
  try {
    const ids = selected.map(r => r.session_id)
    const detailList = await teacherService.getSessionDetailsBulk(props.groupId, ids)
    const details = selected.map((result, i) => ({
      result,
      detail: detailList[i]
    }))
    const csv = buildSessionDetailCsv(details, detailCsvLabels())
    const scenarioTitle = showResultsForAssignment.value?.scenario?.title || 'scenario'
    downloadCsv(csv, `${scenarioTitle}-${selected.length}-students.csv`)
  } catch (err: any) {
    notifyError(err.response?.data?.error || t('labResults.exportError'))
  }
}
</script>
