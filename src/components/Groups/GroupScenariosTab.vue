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
import { FlaskConical, Loader2 } from 'lucide-vue-next'
import { computed, ref, onMounted } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { isOnPath, useAssignmentPaths, type PathSection } from '../../composables/useAssignmentPaths'
import { useFoldedSections } from '../../composables/useFoldedSections'
import { useNotification } from '../../composables/useNotification'
import { teacherService } from '../../services/domain/scenario'
import { userService } from '../../services/domain/user/userService'
import { refusalOf } from '../../utils/refusalReason'
import { nameOfUser } from '../../utils/userName'
import { downloadJSON, downloadBlob } from '../../utils/download'
import { useTerminalBackendsStore } from '../../stores/terminalBackends'
import { useLearningPathsStore } from '../../stores/learningPaths'
import { useTeacherGroupsStore } from '../../stores/teacherGroups'
import ScenarioImportModal from '../Modals/ScenarioImportModal.vue'
import RemoveAssignmentConfirmModal from './modals/RemoveAssignmentConfirmModal.vue'
import ResetAssignmentModal from './modals/ResetAssignmentModal.vue'
import ScenarioAssignmentResultModal from './modals/ScenarioAssignmentResultModal.vue'
import AssignScenarioModal from './modals/AssignScenarioModal.vue'
import ClassPathModal, { type ClassPathDates } from './modals/ClassPathModal.vue'
import BulkStartScenarioModal from './modals/BulkStartScenarioModal.vue'
import PrepareClassLabModal from './modals/PrepareClassLabModal.vue'
import AssignmentRow from './AssignmentRow.vue'
import DropdownMenu from '../Common/DropdownMenu.vue'
import EmptyState from '../Common/EmptyState.vue'
import FoldSection from '../Common/FoldSection.vue'
import RowList from '../Common/RowList.vue'
import Button from '../UI/Button.vue'
import type { ScenarioAssignment, Scenario, NoKeyUser, AssignmentResultError, AssignmentProgress } from '../../types/groupScenarios'

const props = defineProps<{
  groupId: string
  canEditGroup: boolean
  organizationId?: string
}>()

const { t } = useTranslations({
  en: {
    groupScenarios: {
      labs: 'The labs',
      labsByPath: 'The labs, by learning path',
      addLab: 'Add a lab',
      addPath: 'Add a learning path',
      pathDates: 'Path dates',
      pathDetach: 'Take off the class',
      detachConfirm: 'Take the learning path "{title}" off the class? Its labs stay in the class, outside any learning path.',
      labInOtherPath: 'The lab "{lab}" is already in the learning path "{path}" of this class.',
      pathError: 'The learning path could not be saved for the class.',
      importLab: 'Import a lab',
      noLabTitle: 'No lab in this class yet',
      noLabText: 'Add a lab: the learners find it in their list at once.',
      outsidePaths: 'Labs outside any learning path',
      sectionLabs: '1 lab | {n} labs',
      removedLabs: '1 taken off the learning path | {n} taken off the learning path',
      sectionVisible: 'none visible to the learners | 1 visible to the learners | {n} visible to the learners',
      hideAll: 'Hide all',
      showAll: 'Show all',
      bulkStartResult: 'Started {started} sessions, skipped {skipped}',
      bulkStartLocal: '{n} learners start this lab themselves: it runs in their browser, which must be open.',
      loadError: 'Failed to load lab assignments',
      assignError: 'Failed to assign lab',
      removeError: 'Failed to remove assignment',
      bulkStartError: 'Failed to start sessions',
      bulkStartLabRun: 'Each learner launches this lab themselves: a lab of several machines cannot be started for the whole class.',
      resetSuccess: '{count} sessions reset',
      resetError: 'Failed to reset sessions',
      nowVisible: 'Lab visible to learners',
      nowHidden: 'Lab hidden from learners',
      visibilityError: 'Failed to change the lab visibility',
      importKillercoda: 'KillerCoda archive',
      importJson: 'JSON file',
      exportError: 'Failed to export lab'
    }
  },
  fr: {
    groupScenarios: {
      labs: 'Les labs',
      labsByPath: 'Les labs, par parcours',
      addLab: 'Ajouter un lab',
      addPath: 'Ajouter un parcours',
      pathDates: 'Dates du parcours',
      pathDetach: 'Retirer de la classe',
      detachConfirm: 'Retirer le parcours "{title}" de la classe\u00a0? Ses labs restent dans la classe, hors parcours.',
      labInOtherPath: 'Le lab "{lab}" est déjà dans le parcours "{path}" de cette classe.',
      pathError: 'Impossible d\'enregistrer le parcours pour la classe.',
      importLab: 'Importer un lab',
      noLabTitle: 'Cette classe n\'a pas encore de lab',
      noLabText: 'Ajoutez un lab\u00a0: les apprenants le trouvent aussitôt dans leur liste.',
      outsidePaths: 'Labs hors parcours',
      sectionLabs: '1 lab | {n} labs',
      removedLabs: '1 retiré du parcours | {n} retirés du parcours',
      sectionVisible: 'aucun visible par les apprenants | 1 visible par les apprenants | {n} visibles par les apprenants',
      hideAll: 'Tout masquer',
      showAll: 'Tout montrer',
      bulkStartResult: '{started} sessions démarrées, {skipped} ignorées',
      bulkStartLocal: '{n} apprenants lancent ce lab eux-mêmes : il s\'exécute dans leur navigateur, qui doit être ouvert.',
      loadError: 'Échec du chargement des assignations',
      assignError: 'Échec de l\'assignation du lab',
      removeError: 'Échec de la suppression de l\'assignation',
      bulkStartError: 'Échec du démarrage des sessions',
      bulkStartLabRun: 'Chaque apprenant lance ce lab lui-même : un lab de plusieurs machines ne peut pas être démarré pour toute la classe.',
      resetSuccess: '{count} sessions réinitialisées',
      resetError: 'Échec de la réinitialisation',
      nowVisible: 'Lab visible par les apprenants',
      nowHidden: 'Lab masqué aux apprenants',
      visibilityError: 'Échec du changement de visibilité du lab',
      importKillercoda: 'Archive KillerCoda',
      importJson: 'Fichier JSON',
      exportError: 'Échec de l\'export du lab'
    }
  }
})

const { showError: notifyError, showSuccess: notifySuccess, showConfirm } = useNotification()
const backendsStore = useTerminalBackendsStore()

// ScenarioResultItem, SessionStepDetail and SessionDetailResponse are imported

// State
const assignments = ref<ScenarioAssignment[]>([])
const availableScenarios = ref<Scenario[]>([])
const isLoading = ref(true)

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
/** For the lab being started for the class: the learners its path still holds. */
const lockedLearners = ref<{ id: string, name: string, previous: string }[]>([])
const lockCheckFailed = ref(false)
// How many learners the class has, its staff aside, for "3 sur 28".
const teacherGroups = useTeacherGroupsStore()
const assignmentToPrepare = ref<ScenarioAssignment | null>(null)

// Import modal state
const importFormat = ref<'json' | 'archive' | null>(null)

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

// The learners a locked path still holds on this lab, named in one request:
// the trainer's start ignores the order, and says so first.
/** The learners the path holds on this lab; null when the check failed and nobody knows. */
async function heldLearners(assignment: ScenarioAssignment): Promise<{ id: string, name: string, previous: string }[] | null> {
  if (!assignment.learning_path_id) return []
  try {
    const checks = await teacherService.getClassLaunchCheck(props.groupId, assignment.scenario_id)
    const held = checks.filter(check => check.path_lock)
    const users = held.length ? await userService.getUsersByIds(held.map(check => check.user_id)) : []
    const names = new Map(users.map(user => [user.id, nameOfUser(user)]))
    return held.map(check => ({ id: check.user_id, name: names.get(check.user_id) ?? check.user_id, previous: check.path_lock!.previous_scenario_title }))
  } catch {
    // Without the check the start still goes; the dialog says the order is unknown.
    return null
  }
}

// Each click asks again; only the latest click's answer opens the dialog.
let bulkStartAsked = 0

// Open the bulk start confirmation; the backend choice is the only input
async function handleBulkStart(assignment: ScenarioAssignment) {
  const ask = ++bulkStartAsked
  bulkStartingId.value = assignment.id
  const held = heldLearners(assignment)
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
  const locked = await held
  if (ask !== bulkStartAsked) return
  bulkStartingId.value = null
  lockedLearners.value = locked ?? []
  lockCheckFailed.value = locked === null
  assignmentToBulkStart.value = assignment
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

// --- The learning paths: the labs a path brought, in its order ---------------------

const { sections: pathSectionsOf, hasPaths } = useAssignmentPaths(assignments)
const sections = computed(() => pathSectionsOf.value.map(section => ({ ...section, visible: section.labs.filter(lab => lab.is_active).length })))

const sectionTitle = (section: PathSection) => section.key ? section.title : t(hasPaths.value ? 'groupScenarios.outsidePaths' : 'groupScenarios.labs')
function sectionMeta(section: PathSection & { visible: number }): string {
  // A lab taken off the path stays listed, but is not one of its labs: it is counted apart.
  const removed = section.key ? section.labs.filter(lab => !isOnPath(lab)).length : 0
  const n = section.labs.length - removed
  return [
    t('groupScenarios.sectionLabs', { n }, n),
    removed ? t('groupScenarios.removedLabs', { n: removed }, removed) : '',
    t('groupScenarios.sectionVisible', { n: section.visible }, section.visible)
  ].filter(Boolean).join(', ')
}

const { isFolded, toggleFold } = useFoldedSections(props.groupId)

const sectionBusy = ref(false)

/** One request per lab; whatever was refused, the list then shows what was saved. */
async function setSectionVisible(labs: ScenarioAssignment[], visible: boolean) {
  sectionBusy.value = true
  // A lab taken off its path stays hidden: only its results are kept.
  const results = await Promise.allSettled(labs.filter(lab => !lab.removed_from_path && lab.is_active !== visible).map(async lab => {
    await teacherService.setAssignmentActive(lab.id, visible)
    lab.is_active = visible
  }))
  if (results.some(result => result.status === 'rejected')) notifyError(t('groupScenarios.visibilityError'))
  sectionBusy.value = false
}

// --- Giving the class a path, its dates, taking it off -----------------------------

const pathsStore = useLearningPathsStore()
/** The path whose dates change; null to give one; undefined while closed. */
const pathInForm = ref<{ id: string, title: string, start_date?: string, deadline?: string } | null | undefined>(undefined)
// The class's organization's paths and the platform's, as ocf-core takes them
// (pathBelongsWithClass, classLearningPathController.go), not already in the class.
const offeredPaths = computed(() => {
  const inClass = new Set(sections.value.map(section => section.key))
  return pathsStore.orderedPaths.filter(path =>
    !inClass.has(path.id) && (!path.organization_id || path.organization_id === props.organizationId))
})

async function openAddPath() {
  await pathsStore.loadPaths().catch(() => {})
  pathInForm.value = null
}

// A path's labs share its dates: its first lab tells them.
function openPathDates(section: PathSection) {
  const { start_date, deadline } = section.labs[0]
  pathInForm.value = { id: section.key, title: section.title, start_date, deadline }
}

// ocf-core refuses a path whose lab another path of the class holds, naming both.
function pathRefusal(err: any): string {
  const { reason, details } = refusalOf(err)
  if (reason === 'lab_in_other_path') return t('groupScenarios.labInOtherPath', { lab: details.scenario_title, path: details.learning_path_title })
  return err.response?.data?.error_message || t('groupScenarios.pathError')
}

async function savePath(pathId: string, dates: ClassPathDates) {
  const editing = pathInForm.value
  try {
    if (editing) {
      await teacherService.setClassPathDates(props.groupId, pathId, dates)
    } else {
      await teacherService.assignPathToGroup(props.groupId, {
        learning_path_id: pathId,
        ...(dates.start_date && { start_date: dates.start_date }),
        ...(dates.deadline && { deadline: dates.deadline })
      })
    }
    pathInForm.value = undefined
    await loadAssignments()
    loadProgress()
  } catch (err: any) {
    notifyError(pathRefusal(err))
  }
}

async function detachPath(section: PathSection) {
  if (!await showConfirm(t('groupScenarios.detachConfirm', { title: section.title }))) return
  try {
    await teacherService.detachPathFromGroup(props.groupId, section.key)
    await loadAssignments()
  } catch (err: any) {
    notifyError(pathRefusal(err))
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
  <div class="labinux-class-labs">
    <div class="labinux-class-labs-head">
      <h2>{{ hasPaths ? t('groupScenarios.labsByPath') : t('groupScenarios.labs') }}</h2>
      <template v-if="canEditGroup">
        <DropdownMenu data-testid="import-lab">
          <template #trigger><Button variant="ghost" aria-haspopup="menu">{{ t('groupScenarios.importLab') }}</Button></template>
          <button type="button" class="ocf-dropdown-item" data-testid="import-archive" @click="importFormat = 'archive'">{{ t('groupScenarios.importKillercoda') }}</button>
          <button type="button" class="ocf-dropdown-item" data-testid="import-json" @click="importFormat = 'json'">{{ t('groupScenarios.importJson') }}</button>
        </DropdownMenu>
        <Button variant="outline-primary" data-testid="add-path" @click="openAddPath">{{ t('groupScenarios.addPath') }}</Button>
        <Button variant="primary" data-testid="add-lab" @click="openAssignModal">{{ t('groupScenarios.addLab') }}</Button>
      </template>
    </div>

    <div v-if="isLoading" class="loading-state" role="status">
      <Loader2 :size="16" class="ocf-spin" aria-hidden="true" />
    </div>

    <EmptyState v-else-if="assignments.length === 0" :icon="FlaskConical" :title="t('groupScenarios.noLabTitle')" :description="t('groupScenarios.noLabText')" />

    <FoldSection
      v-for="section in sections"
      v-else
      :key="section.key"
      :title="sectionTitle(section)"
      :meta="sectionMeta(section)"
      :folded="isFolded(section.key)"
      :untitled="!hasPaths"
      data-testid="lab-section"
      @toggle="toggleFold(section.key)"
    >
      <template v-if="canEditGroup" #actions>
        <Button variant="ghost" :disabled="sectionBusy" data-testid="toggle-section" @click="setSectionVisible(section.labs, section.visible === 0)">{{ section.visible ? t('groupScenarios.hideAll') : t('groupScenarios.showAll') }}</Button>
        <template v-if="section.key">
          <Button variant="ghost" data-testid="path-dates" @click="openPathDates(section)">{{ t('groupScenarios.pathDates') }}</Button>
          <Button variant="ghost" data-testid="path-detach" @click="detachPath(section)">{{ t('groupScenarios.pathDetach') }}</Button>
        </template>
      </template>
      <RowList>
        <AssignmentRow
          v-for="assignment in section.labs"
          :key="assignment.id"
          :assignment="assignment"
          :position="section.key ? assignment.path_position : undefined"
          :on-path="!!section.key"
          :progress="progressByScenario.get(assignment.scenario_id) ?? null"
          :can-edit-group="canEditGroup"
          :bulk-starting="bulkStartingId === assignment.id"
          :toggling-visibility="sectionBusy || togglingVisibilityId === assignment.id"
          @toggle-visibility="handleToggleVisibility(assignment)"
          @bulk-start="handleBulkStart(assignment)"
          @prepare-lab="assignmentToPrepare = assignment"
          @reset="handleReset(assignment)"
          @remove="handleRemove(assignment)"
          @export-json="handleExportJSON(assignment)"
          @export-archive="handleExportArchive(assignment)"
        />
      </RowList>
    </FoldSection>

    <ClassPathModal
      :visible="pathInForm !== undefined"
      :path="pathInForm"
      :paths="offeredPaths"
      @save="savePath"
      @close="pathInForm = undefined"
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
      :locked-learners="lockedLearners"
      :lock-check-failed="lockCheckFailed"
      :learner-count="teacherGroups.learnerCountOf(groupId)"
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
.labinux-class-labs {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.labinux-class-labs-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-xs) var(--spacing-md);
}

.labinux-class-labs-head h2 {
  flex: 1 1 240px;
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: var(--spacing-xl);
  color: var(--color-primary);
  font-size: var(--font-size-xl);
}
</style>
