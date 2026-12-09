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

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useNotification } from '../../composables/useNotification'
import { teacherService } from '../../services/domain/scenario'
import { downloadCsv, downloadJSON, downloadBlob } from '../../utils/download'
import { buildSessionDetailCsv } from '../../utils/scenarioResultsCsv'
import { useTerminalBackendsStore } from '../../stores/terminalBackends'
import ScenarioImportModal from '../Modals/ScenarioImportModal.vue'
import BaseModal from '../Modals/BaseModal.vue'
import RemoveAssignmentConfirmModal from './modals/RemoveAssignmentConfirmModal.vue'
import ResetAssignmentModal from './modals/ResetAssignmentModal.vue'
import ScenarioAssignmentResultModal from './modals/ScenarioAssignmentResultModal.vue'
import AssignScenarioModal from './modals/AssignScenarioModal.vue'
import BulkStartScenarioModal from './modals/BulkStartScenarioModal.vue'
import PrepareClassLabModal from './modals/PrepareClassLabModal.vue'
import AssignmentResultsView from './AssignmentResultsView.vue'
import SessionDetailModal from './SessionDetailModal.vue'
import AssignmentCard from './AssignmentCard.vue'
import { useAssignmentResults } from '../../composables/useAssignmentResults'
import type { ScenarioAssignment, Scenario, NoKeyUser, AssignmentResultError, ScenarioResultItem, AssignmentProgress } from '../../types/groupScenarios'

const props = defineProps<{
  groupId: string
  canEditGroup: boolean
  organizationId?: string
}>()

const { t } = useTranslations({
  en: {
    groupScenarios: {
      assignedScenarios: 'Assigned Labs',
      assignScenario: 'Assign Lab',
      noAssignments: 'No labs assigned to this group yet.',
      bulkStartResult: 'Started {started} sessions, skipped {skipped}',
      bulkStartLocal: '{n} learners start this lab themselves: it runs in their browser, which must be open.',
      loadError: 'Failed to load lab assignments',
      publishResultsTitle: 'Publish the results?',
      publishResultsBody: 'Learners will see their grade.',
      publishResultsConfirm: 'Publish',
      publishResultsError: 'Failed to update the results publication',
      cancel: 'Cancel',
      allowRetakeTitle: 'Allow another attempt?',
      allowRetakeBody: 'The learner will be able to take the exam again. Their current attempt stays in the history.',
      allowRetakeConfirm: 'Allow',
      allowRetakeError: 'Failed to allow another attempt',
      assignError: 'Failed to assign lab',
      removeError: 'Failed to remove assignment',
      bulkStartError: 'Failed to start sessions',
      bulkStartLabRun: 'Each learner launches this lab themselves: a lab of several machines cannot be started for the whole class.',
      resetSuccess: '{count} sessions reset',
      resetError: 'Failed to reset sessions',
      nowVisible: 'Lab visible to learners',
      nowHidden: 'Lab hidden from learners',
      visibilityError: 'Failed to change the lab visibility',
      completedAt: 'Completed',
      stepOrder: 'Step',
      stepTitle: 'Title',
      stepStatus: 'Status',
      attempts: 'Attempts',
      csvStepType: 'Step type',
      csvQuizScore: 'Quiz score',
      csvQuestionOrder: 'Question',
      csvQuestionText: 'Question text',
      csvQuestionType: 'Question type',
      csvStudentAnswer: 'Learner answer',
      csvCorrectAnswer: 'Correct answer',
      csvIsCorrect: 'Correct?',
      csvYes: 'Yes',
      csvNo: 'No',
      hintsUsed: 'Hints',
      timeSpent: 'Time',
      importKillercoda: 'Import KillerCoda',
      importJson: 'Import JSON',
      exportError: 'Failed to export lab',
      export: {
        name: 'Name',
        email: 'Email',
        status: 'Status',
        grade: 'Grade'
      }
    }
  },
  fr: {
    groupScenarios: {
      assignedScenarios: 'Labs assignés',
      assignScenario: 'Assigner un lab',
      noAssignments: 'Aucun lab assigné à ce groupe.',
      bulkStartResult: '{started} sessions démarrées, {skipped} ignorées',
      bulkStartLocal: '{n} apprenants lancent ce lab eux-mêmes : il s\'exécute dans leur navigateur, qui doit être ouvert.',
      loadError: 'Échec du chargement des assignations',
      publishResultsTitle: 'Publier les résultats ?',
      publishResultsBody: 'Les apprenants verront leur note.',
      publishResultsConfirm: 'Publier',
      publishResultsError: 'Échec de la mise à jour de la publication des résultats',
      cancel: 'Annuler',
      allowRetakeTitle: 'Autoriser une nouvelle tentative ?',
      allowRetakeBody: "L'apprenant pourra repasser l'examen. Sa tentative actuelle reste dans l'historique.",
      allowRetakeConfirm: 'Autoriser',
      allowRetakeError: "Échec de l'autorisation d'une nouvelle tentative",
      assignError: 'Échec de l\'assignation du lab',
      removeError: 'Échec de la suppression de l\'assignation',
      bulkStartError: 'Échec du démarrage des sessions',
      bulkStartLabRun: 'Chaque apprenant lance ce lab lui-même : un lab de plusieurs machines ne peut pas être démarré pour toute la classe.',
      resetSuccess: '{count} sessions réinitialisées',
      resetError: 'Échec de la réinitialisation',
      nowVisible: 'Lab visible par les apprenants',
      nowHidden: 'Lab masqué aux apprenants',
      visibilityError: 'Échec du changement de visibilité du lab',
      completedAt: 'Fin',
      stepOrder: 'Étape',
      stepTitle: 'Titre',
      stepStatus: 'Statut',
      attempts: 'Tentatives',
      csvStepType: 'Type d\'étape',
      csvQuizScore: 'Score quiz',
      csvQuestionOrder: 'Question',
      csvQuestionText: 'Énoncé',
      csvQuestionType: 'Type de question',
      csvStudentAnswer: 'Réponse de l\'apprenant',
      csvCorrectAnswer: 'Bonne réponse',
      csvIsCorrect: 'Correcte ?',
      csvYes: 'Oui',
      csvNo: 'Non',
      hintsUsed: 'Indices',
      timeSpent: 'Temps',
      importKillercoda: 'Importer KillerCoda',
      importJson: 'Importer JSON',
      exportError: 'Échec de l\'export du lab',
      export: {
        name: 'Nom',
        email: 'Email',
        status: 'Statut',
        grade: 'Note'
      }
    }
  }
})

const { showError: notifyError, showSuccess: notifySuccess } = useNotification()
const backendsStore = useTerminalBackendsStore()

// ScenarioResultItem, SessionStepDetail and SessionDetailResponse are imported

// State
const assignments = ref<ScenarioAssignment[]>([])
const availableScenarios = ref<Scenario[]>([])
const isLoading = ref(false)

// Per-assignment progress (keyed by scenario_id). Nice-to-have — silent-fail.
const progressByScenario = ref<Map<string, AssignmentProgress>>(new Map())
const showAssignModal = ref(false)
const bulkStartingId = ref<string | null>(null)
const togglingVisibilityId = ref<string | null>(null)
const showResultModal = ref(false)
const resultMessage = ref('')
const resultNoKeyUsers = ref<NoKeyUser[]>([])
const resultErrors = ref<AssignmentResultError[]>([])
const showConfirmRemoveModal = ref(false)
const assignmentToRemove = ref<ScenarioAssignment | null>(null)
const showResetModal = ref(false)
const assignmentToReset = ref<ScenarioAssignment | null>(null)
const showBulkStartModal = ref(false)
const assignmentToBulkStart = ref<ScenarioAssignment | null>(null)
const assignmentToPrepare = ref<ScenarioAssignment | null>(null)

// Import modal state
const importFormat = ref<'json' | 'archive' | null>(null)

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
} = useAssignmentResults(() => props.groupId, () => notifyError(t('groupScenarios.loadError')))

// Session detail modal state (the modal owns its own data engine + commands logic)
const showDetailModal = ref(false)
const selectedDetailResult = ref<ScenarioResultItem | null>(null)

// Load assignments
async function loadAssignments() {
  isLoading.value = true
  try {
    assignments.value = await teacherService.getGroupAssignments(props.groupId)
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('groupScenarios.loadError'))
  } finally {
    isLoading.value = false
  }
}

// Load per-assignment progress in one call. Silent-fail: progress is a
// nice-to-have — on error leave the map empty so cards show "no attempts".
async function loadProgress() {
  try {
    const rows = await teacherService.getAssignmentsProgress(props.groupId)
    const map = new Map<string, AssignmentProgress>()
    for (const row of rows) {
      map.set(row.scenario_id, row)
    }
    progressByScenario.value = map
  } catch {
    // Ignore — leave whatever we had (cards fall back to "no attempts").
  }
}

// Load available scenarios for the assign modal
async function loadScenarios() {
  try {
    availableScenarios.value = await teacherService.listGroupAvailableScenarios(props.groupId)
  } catch (err: any) {
    console.error('Failed to load scenarios:', err)
  }
}

// Assign scenario
async function handleAssign(payload: { scenarioId: string; startDate: string; deadline: string; backend: string }) {
  if (!payload.scenarioId) return
  try {
    await teacherService.assignScenarioToGroup(
      props.groupId,
      payload.scenarioId,
      {
        start_date: payload.startDate || undefined,
        deadline: payload.deadline || undefined,
        backend: payload.backend
      }
    )
    showAssignModal.value = false
    await loadAssignments()
    loadProgress()
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('groupScenarios.assignError'))
  }
}

// Open the bulk start confirmation; the backend choice is the only input
async function handleBulkStart(assignment: ScenarioAssignment) {
  assignmentToBulkStart.value = assignment
  // The server choice lists the organization's servers. A class outside any
  // organization has no list to choose from (the unscoped one is admin-only),
  // and a failed load must not keep the dialog shut: the start still works.
  if (props.organizationId) {
    await backendsStore.fetchBackends(props.organizationId).catch(() => {})
  } else {
    backendsStore.backends = []
  }
  // Start where the assignment says; "" is automatic. Sending nothing would
  // land there too, but the teacher sees which server it is.
  backendsStore.selectBackend(assignment.backend ?? '')
  showBulkStartModal.value = true
}

async function confirmBulkStart() {
  if (!assignmentToBulkStart.value) return
  const assignment = assignmentToBulkStart.value
  showBulkStartModal.value = false
  bulkStartingId.value = assignment.id
  try {
    const data = await teacherService.bulkStartScenario(
      props.groupId,
      assignment.scenario_id,
      backendsStore.selectedBackendId ? { backend: backendsStore.selectedBackendId } : {}
    )
    const started = data?.created || data?.started || 0
    const skipped = data?.skipped || 0
    resultMessage.value = t('groupScenarios.bulkStartResult', { started, skipped })
    // ocf-core's LocalMachineReason: nothing can be built ahead in a browser.
    const local = (data?.skipped_users || []).filter((u: { reason: string }) => u.reason === 'local_machine').length
    if (local > 0) resultMessage.value += ' ' + t('groupScenarios.bulkStartLocal', { n: local })
    resultNoKeyUsers.value = data?.no_key_users || []
    resultErrors.value = data?.errors || []
    showResultModal.value = true
    loadProgress()
  } catch (err: any) {
    // ocf-core starts no lab of several machines for a class: each learner
    // launches theirs, as one lab run.
    if (err.response?.data?.reason === 'lab_run_bulk_start') notifyError(t('groupScenarios.bulkStartLabRun'))
    else notifyError(err.response?.data?.error || err.response?.data?.error_message || t('groupScenarios.bulkStartError'))
  } finally {
    bulkStartingId.value = null
    assignmentToBulkStart.value = null
  }
}

// Remove assignment
function handleRemove(assignment: ScenarioAssignment) {
  assignmentToRemove.value = assignment
  showConfirmRemoveModal.value = true
}

async function confirmRemove() {
  if (!assignmentToRemove.value) return
  try {
    await teacherService.removeAssignment(assignmentToRemove.value.id)
    showConfirmRemoveModal.value = false
    assignmentToRemove.value = null
    await loadAssignments()
    loadProgress()
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('groupScenarios.removeError'))
  }
}

// Show / hide an assigned scenario for learners (no confirmation: it is
// instantly reversible and keeps every session and result).
async function handleToggleVisibility(assignment: ScenarioAssignment) {
  const nextActive = !assignment.is_active
  togglingVisibilityId.value = assignment.id
  try {
    await teacherService.setAssignmentActive(assignment.id, nextActive)
    assignment.is_active = nextActive
    notifySuccess(nextActive ? t('groupScenarios.nowVisible') : t('groupScenarios.nowHidden'))
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('groupScenarios.visibilityError'))
  } finally {
    togglingVisibilityId.value = null
  }
}

// Publishing asks first (learners then see their grade); hiding the results
// again is instant, like the visibility toggle.
const assignmentToPublish = ref<ScenarioAssignment | null>(null)
const publishingResultsId = ref<string | null>(null)

function publishResults(assignment: ScenarioAssignment) {
  assignmentToPublish.value = null
  return updateResultsPublication(assignment, teacherService.publishResults)
}

function hideResults(assignment: ScenarioAssignment) {
  return updateResultsPublication(assignment, teacherService.unpublishResults)
}

async function updateResultsPublication(
  assignment: ScenarioAssignment,
  request: (groupId: string, scenarioId: string) => Promise<string | null>
) {
  publishingResultsId.value = assignment.id
  try {
    assignment.results_published_at = await request(props.groupId, assignment.scenario_id)
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('groupScenarios.publishResultsError'))
  } finally {
    publishingResultsId.value = null
  }
}

const resultToRetake = ref<ScenarioResultItem | null>(null)

async function allowRetake(result: ScenarioResultItem) {
  resultToRetake.value = null
  try {
    result.retake_allowed_at = await teacherService.allowRetake(props.groupId, result.session_id)
    result.exam_locked = false
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('groupScenarios.allowRetakeError'))
  }
}

// Reset sessions
function handleReset(assignment: ScenarioAssignment) {
  assignmentToReset.value = assignment
  showResetModal.value = true
}

async function confirmReset() {
  if (!assignmentToReset.value) return
  try {
    const data = await teacherService.resetGroupScenarioSessions(
      props.groupId,
      assignmentToReset.value.scenario_id
    )
    const count = data?.abandoned || 0
    showResetModal.value = false
    assignmentToReset.value = null
    resultMessage.value = t('groupScenarios.resetSuccess', { count })
    resultNoKeyUsers.value = []
    showResultModal.value = true
    loadProgress()
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('groupScenarios.resetError'))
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
    name: t('groupScenarios.export.name'),
    email: t('groupScenarios.export.email'),
    status: t('groupScenarios.export.status'),
    grade: t('groupScenarios.export.grade'),
    stepOrder: t('groupScenarios.stepOrder'),
    stepTitle: t('groupScenarios.stepTitle'),
    stepType: t('groupScenarios.csvStepType'),
    stepStatus: t('groupScenarios.stepStatus'),
    attempts: t('groupScenarios.attempts'),
    quizScore: t('groupScenarios.csvQuizScore'),
    hintsUsed: t('groupScenarios.hintsUsed'),
    timeSpent: t('groupScenarios.timeSpent'),
    completedAt: t('groupScenarios.completedAt'),
    questionOrder: t('groupScenarios.csvQuestionOrder'),
    questionText: t('groupScenarios.csvQuestionText'),
    questionType: t('groupScenarios.csvQuestionType'),
    studentAnswer: t('groupScenarios.csvStudentAnswer'),
    correctAnswer: t('groupScenarios.csvCorrectAnswer'),
    isCorrect: t('groupScenarios.csvIsCorrect'),
    yes: t('groupScenarios.csvYes'),
    no: t('groupScenarios.csvNo')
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
    notifyError(err.response?.data?.error || t('groupScenarios.exportError'))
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
    notifyError(err.response?.data?.error || t('groupScenarios.exportError'))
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
    notifyError(err.response?.data?.error || t('groupScenarios.exportError'))
  }
}

// Export handlers
async function handleExportJSON(assignment: ScenarioAssignment) {
  try {
    const data = await teacherService.groupExportScenarioJSON(props.groupId, assignment.scenario_id)
    const name = assignment.scenario?.title || assignment.scenario?.name || assignment.scenario_id
    downloadJSON(data, `${name}.json`)
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('groupScenarios.exportError'))
  }
}

async function handleExportArchive(assignment: ScenarioAssignment) {
  try {
    const blob = await teacherService.groupExportScenarioArchive(props.groupId, assignment.scenario_id)
    const name = assignment.scenario?.title || assignment.scenario?.name || assignment.scenario_id
    downloadBlob(blob, `${name}.zip`)
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('groupScenarios.exportError'))
  }
}

// Import handlers
function handleImported() {
  importFormat.value = null
  loadAssignments()
}

async function openAssignModal() {
  loadScenarios()
  // The server choice needs the organization's servers; without an
  // organization the class uses automatic placement. Loaded before the dialog
  // opens, so the choice does not appear later and push its buttons down.
  if (props.organizationId) {
    await backendsStore.fetchBackends(props.organizationId).catch(() => {})
  }
  showAssignModal.value = true
}

onMounted(() => {
  loadAssignments()
  loadProgress()
})
</script>

<template>
  <div class="scenarios-tab">
    <div class="tab-header">
      <h3>{{ t('groupScenarios.assignedScenarios') }}</h3>
      <div v-if="canEditGroup" class="tab-header-actions">
        <button @click="openAssignModal" class="btn btn-sm btn-primary">
          <i class="fas fa-plus"></i>
          {{ t('groupScenarios.assignScenario') }}
        </button>
        <button @click="importFormat = 'archive'" class="btn btn-sm btn-primary">
          <i class="fas fa-file-import"></i>
          {{ t('groupScenarios.importKillercoda') }}
        </button>
        <button @click="importFormat = 'json'" class="btn btn-sm btn-primary">
          <i class="fas fa-file-code"></i>
          {{ t('groupScenarios.importJson') }}
        </button>
      </div>
    </div>

    <div v-if="isLoading" class="loading-state" role="status">
      <i class="fas fa-spinner fa-spin"></i>
    </div>

    <div v-else-if="assignments.length === 0" class="empty-state">
      <i class="fas fa-clipboard-list"></i>
      <p>{{ t('groupScenarios.noAssignments') }}</p>
    </div>

    <div v-else class="assignments-list">
      <AssignmentCard
        v-for="assignment in assignments"
        :key="assignment.id"
        :assignment="assignment"
        :progress="progressByScenario.get(assignment.scenario_id) ?? null"
        :can-edit-group="canEditGroup"
        :bulk-starting="bulkStartingId === assignment.id"
        :toggling-visibility="togglingVisibilityId === assignment.id"
        :publishing-results="publishingResultsId === assignment.id"
        @publish-results="assignmentToPublish = assignment"
        @unpublish-results="hideResults(assignment)"
        @view-results="handleViewResults(assignment)"
        @toggle-visibility="handleToggleVisibility(assignment)"
        @bulk-start="handleBulkStart(assignment)"
        @prepare-lab="assignmentToPrepare = assignment"
        @reset="handleReset(assignment)"
        @remove="handleRemove(assignment)"
        @export-json="handleExportJSON(assignment)"
        @export-archive="handleExportArchive(assignment)"
      />
    </div>

    <!-- Student Results Modal (focused) -->
    <BaseModal
      :visible="!!showResultsForAssignment"
      size="xlarge"
      :show-close="false"
      no-padding
      @close="closeResults"
    >
      <AssignmentResultsView
        v-if="showResultsForAssignment"
        :assignment="showResultsForAssignment"
        :results="scenarioResults"
        :loading="loadingResults"
        :selected-results="selectedResults"
        @close="closeResults"
        @view-detail="handleViewDetail"
        @allow-retake="resultToRetake = $event"
        @export-all="exportResultsCsv"
        @export-single="exportSingleResult"
        @export-selected="exportSelectedResults"
        @toggle-result="toggleResult"
        @toggle-select-all="toggleSelectAll"
      />
    </BaseModal>

    <!-- Confirm Publish Results Modal -->
    <BaseModal
      :visible="!!assignmentToPublish"
      :title="t('groupScenarios.publishResultsTitle')"
      size="small"
      show-default-footer
      :confirm-text="t('groupScenarios.publishResultsConfirm')"
      :cancel-text="t('groupScenarios.cancel')"
      @confirm="publishResults(assignmentToPublish!)"
      @close="assignmentToPublish = null"
    >
      <p data-testid="results-publish-confirm">{{ t('groupScenarios.publishResultsBody') }}</p>
    </BaseModal>

    <!-- Confirm Allow Retake Modal (above the results modal) -->
    <BaseModal
      :visible="!!resultToRetake"
      :title="t('groupScenarios.allowRetakeTitle')"
      size="small"
      show-default-footer
      :confirm-text="t('groupScenarios.allowRetakeConfirm')"
      :cancel-text="t('groupScenarios.cancel')"
      @confirm="allowRetake(resultToRetake!)"
      @close="resultToRetake = null"
    >
      <p data-testid="retake-confirm">{{ t('groupScenarios.allowRetakeBody') }}</p>
    </BaseModal>

    <!-- Session Detail Modal -->
    <SessionDetailModal
      :visible="showDetailModal"
      :result="selectedDetailResult"
      :group-id="groupId"
      @close="showDetailModal = false"
    />

    <!-- Assign Scenario Modal -->
    <AssignScenarioModal
      :visible="showAssignModal"
      :scenarios="availableScenarios"
      :backends="organizationId ? backendsStore.backends : undefined"
      @assign="handleAssign"
      @close="showAssignModal = false"
    />

    <!-- Bulk Start Modal -->
    <BulkStartScenarioModal
      :visible="showBulkStartModal"
      :assignment="assignmentToBulkStart"
      @confirm="confirmBulkStart"
      @close="showBulkStartModal = false"
    />

    <PrepareClassLabModal
      :visible="assignmentToPrepare !== null"
      :group-id="groupId"
      :scenario-id="assignmentToPrepare?.scenario_id ?? ''"
      @close="assignmentToPrepare = null; loadProgress()"
    />

    <!-- Bulk Start Result Modal -->
    <ScenarioAssignmentResultModal
      :visible="showResultModal"
      :message="resultMessage"
      :no-key-users="resultNoKeyUsers"
      :errors="resultErrors"
      @close="showResultModal = false"
    />

    <!-- Confirm Remove Modal -->
    <RemoveAssignmentConfirmModal
      :visible="showConfirmRemoveModal"
      :assignment="assignmentToRemove"
      @confirm="confirmRemove"
      @close="showConfirmRemoveModal = false"
    />

    <!-- Confirm Reset Modal -->
    <ResetAssignmentModal
      :visible="showResetModal"
      :assignment="assignmentToReset"
      @confirm="confirmReset"
      @close="showResetModal = false"
    />

    <ScenarioImportModal
      :visible="importFormat !== null"
      :format="importFormat ?? 'json'"
      :group-id="groupId"
      @close="importFormat = null"
      @imported="handleImported"
    />
  </div>
</template>

<style scoped>
.scenarios-tab {
  padding: 0;
}

.tab-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-lg);
}

.tab-header h3 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
}

.tab-header-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: var(--spacing-xl);
  color: var(--color-primary);
  font-size: var(--font-size-xl);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--spacing-2xl);
  color: var(--color-text-muted);
}

.empty-state i {
  font-size: var(--font-size-3xl);
  margin-bottom: var(--spacing-md);
}

.assignments-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}


</style>
