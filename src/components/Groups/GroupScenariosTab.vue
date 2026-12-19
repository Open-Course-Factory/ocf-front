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
import { courseOf, useAssignmentCourses } from '../../composables/useAssignmentCourses'
import { useFoldedCourses } from '../../composables/useFoldedCourses'
import { useNotification } from '../../composables/useNotification'
import { teacherService } from '../../services/domain/scenario'
import { downloadJSON, downloadBlob } from '../../utils/download'
import { useTerminalBackendsStore } from '../../stores/terminalBackends'
import ScenarioImportModal from '../Modals/ScenarioImportModal.vue'
import RemoveAssignmentConfirmModal from './modals/RemoveAssignmentConfirmModal.vue'
import ResetAssignmentModal from './modals/ResetAssignmentModal.vue'
import ScenarioAssignmentResultModal from './modals/ScenarioAssignmentResultModal.vue'
import AssignScenarioModal from './modals/AssignScenarioModal.vue'
import BulkStartScenarioModal from './modals/BulkStartScenarioModal.vue'
import PrepareClassLabModal from './modals/PrepareClassLabModal.vue'
import AssignmentRow from './AssignmentRow.vue'
import CourseModal from './modals/CourseModal.vue'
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
      labsByCourse: 'The labs, by course',
      addLab: 'Add a lab',
      newCourse: 'New course',
      importLab: 'Import a lab',
      noLabTitle: 'No lab in this class yet',
      noLabText: 'Add a lab: the learners find it in their list at once.',
      noCourse: 'No course',
      labDeleted: 'Deleted lab',
      courseLabs: '1 lab | {n} labs',
      courseVisible: 'none visible to the learners | 1 visible to the learners | {n} visible to the learners',
      hideAll: 'Hide all',
      showAll: 'Show all',
      renameCourse: 'Rename',
      renameCourseTitle: 'Rename the course "{course}"',
      courseOfLab: 'Course of "{lab}"',
      courseError: 'The course could not be saved for every lab',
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
      labsByCourse: 'Les labs, par cours',
      addLab: 'Ajouter un lab',
      newCourse: 'Nouveau cours',
      importLab: 'Importer un lab',
      noLabTitle: 'Cette classe n\'a pas encore de lab',
      noLabText: 'Ajoutez un lab\u00a0: les apprenants le trouvent aussitôt dans leur liste.',
      noCourse: 'Sans cours',
      labDeleted: 'Lab supprimé',
      courseLabs: '1 lab | {n} labs',
      courseVisible: 'aucun visible par les apprenants | 1 visible par les apprenants | {n} visibles par les apprenants',
      hideAll: 'Tout masquer',
      showAll: 'Tout montrer',
      renameCourse: 'Renommer',
      renameCourseTitle: 'Renommer le cours «\u00a0{course}\u00a0»',
      courseOfLab: 'Cours de «\u00a0{lab}\u00a0»',
      courseError: 'Le cours n\'a pas pu être enregistré pour tous les labs',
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

const { showError: notifyError, showSuccess: notifySuccess } = useNotification()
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
async function handleAssign(payload: { scenarioId: string; startDate: string; deadline: string; backend: string; courseName: string }) {
  if (!payload.scenarioId) return
  try {
    await teacherService.assignScenarioToGroup(
      props.groupId,
      payload.scenarioId,
      {
        start_date: payload.startDate || undefined,
        deadline: payload.deadline || undefined,
        backend: payload.backend,
        course_name: payload.courseName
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

// --- The courses: the labs sharing a name -----------------------------------------

const titleOf = (assignment: ScenarioAssignment) => assignment.scenario?.title ?? t('groupScenarios.labDeleted')
const { courseNames, courses: labsByCourse } = useAssignmentCourses(assignments)
const courses = computed(() => labsByCourse.value.map(course => ({ ...course, visible: course.labs.filter(lab => lab.is_active).length })))
const courseLabChoices = computed(() =>
  assignments.value.map(assignment => ({ id: assignment.id, title: titleOf(assignment), course: courseOf(assignment) }))
)

const { isFolded, toggleFold } = useFoldedCourses(props.groupId)

/** The course being named, and its labs; a new one has none yet: they are picked. */
const namedCourse = ref<{ title: string, current: string, labs: ScenarioAssignment[], optional?: boolean } | null>(null)
const courseBusy = ref(false)

/** One request per lab; whatever was refused, the list then shows what was saved. */
async function changeLabs(labs: ScenarioAssignment[], change: (lab: ScenarioAssignment) => Promise<void>, failure: string) {
  courseBusy.value = true
  const results = await Promise.allSettled(labs.map(change))
  if (results.some(result => result.status === 'rejected')) notifyError(failure)
  courseBusy.value = false
}

async function saveCourse(name: string, pickedIds: string[]) {
  const { labs } = namedCourse.value!
  namedCourse.value = null
  await changeLabs(
    labs.length ? labs : assignments.value.filter(assignment => pickedIds.includes(assignment.id)),
    async lab => {
      await teacherService.setAssignmentCourse(lab.id, name)
      lab.course_name = name
    },
    t('groupScenarios.courseError')
  )
}

function setCourseVisible(labs: ScenarioAssignment[], visible: boolean) {
  return changeLabs(
    labs.filter(lab => lab.is_active !== visible),
    async lab => {
      await teacherService.setAssignmentActive(lab.id, visible)
      lab.is_active = visible
    },
    t('groupScenarios.visibilityError')
  )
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
      <h2>{{ courseNames.length ? t('groupScenarios.labsByCourse') : t('groupScenarios.labs') }}</h2>
      <template v-if="canEditGroup">
        <Button v-if="assignments.length" variant="ghost" :disabled="courseBusy" data-testid="new-course" @click="namedCourse = { title: t('groupScenarios.newCourse'), current: '', labs: [] }">{{ t('groupScenarios.newCourse') }}</Button>
        <DropdownMenu data-testid="import-lab">
          <template #trigger><Button variant="ghost" aria-haspopup="menu">{{ t('groupScenarios.importLab') }}</Button></template>
          <button type="button" class="ocf-dropdown-item" data-testid="import-archive" @click="importFormat = 'archive'">{{ t('groupScenarios.importKillercoda') }}</button>
          <button type="button" class="ocf-dropdown-item" data-testid="import-json" @click="importFormat = 'json'">{{ t('groupScenarios.importJson') }}</button>
        </DropdownMenu>
        <Button variant="primary" data-testid="add-lab" @click="openAssignModal">{{ t('groupScenarios.addLab') }}</Button>
      </template>
    </div>

    <div v-if="isLoading" class="loading-state" role="status">
      <Loader2 :size="16" class="ocf-spin" aria-hidden="true" />
    </div>

    <EmptyState v-else-if="assignments.length === 0" :icon="FlaskConical" :title="t('groupScenarios.noLabTitle')" :description="t('groupScenarios.noLabText')" />

    <FoldSection
      v-for="course in courses"
      v-else
      :key="course.name"
      :title="course.name || t(courseNames.length ? 'groupScenarios.noCourse' : 'groupScenarios.labs')"
      :meta="`${t('groupScenarios.courseLabs', { n: course.labs.length }, course.labs.length)}, ${t('groupScenarios.courseVisible', { n: course.visible }, course.visible)}`"
      :folded="isFolded(course.name)"
      :untitled="!courseNames.length"
      data-testid="course"
      @toggle="toggleFold(course.name)"
    >
      <template v-if="canEditGroup" #actions>
        <Button variant="ghost" :disabled="courseBusy" data-testid="toggle-course" @click="setCourseVisible(course.labs, course.visible === 0)">{{ course.visible ? t('groupScenarios.hideAll') : t('groupScenarios.showAll') }}</Button>
        <Button v-if="course.name" variant="ghost" :disabled="courseBusy" data-testid="rename-course" @click="namedCourse = { title: t('groupScenarios.renameCourseTitle', { course: course.name }), current: course.name, labs: course.labs }">{{ t('groupScenarios.renameCourse') }}</Button>
      </template>
      <RowList>
        <AssignmentRow
          v-for="assignment in course.labs"
          :key="assignment.id"
          :assignment="assignment"
          :progress="progressByScenario.get(assignment.scenario_id) ?? null"
          :can-edit-group="canEditGroup"
          :bulk-starting="bulkStartingId === assignment.id"
          :toggling-visibility="courseBusy || togglingVisibilityId === assignment.id"
          @toggle-visibility="handleToggleVisibility(assignment)"
          @bulk-start="handleBulkStart(assignment)"
          @prepare-lab="assignmentToPrepare = assignment"
          @change-course="namedCourse = { title: t('groupScenarios.courseOfLab', { lab: titleOf(assignment) }), current: courseOf(assignment), labs: [assignment], optional: true }"
          @reset="handleReset(assignment)"
          @remove="handleRemove(assignment)"
          @export-json="handleExportJSON(assignment)"
          @export-archive="handleExportArchive(assignment)"
        />
      </RowList>
    </FoldSection>

    <CourseModal
      :visible="!!namedCourse"
      :title="namedCourse?.title ?? ''"
      :current="namedCourse?.current ?? ''"
      :courses="courseNames"
      :optional="namedCourse?.optional"
      :labs="namedCourse && !namedCourse.labs.length ? courseLabChoices : undefined"
      @save="saveCourse"
      @close="namedCourse = null"
    />

    <!-- Assign Scenario Modal -->
    <AssignScenarioModal
      :visible="showAssignModal"
      :scenarios="availableScenarios"
      :backends="organizationId ? backendsStore.backends : undefined"
      :courses="courseNames"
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
