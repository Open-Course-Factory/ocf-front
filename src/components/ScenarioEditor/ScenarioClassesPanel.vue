<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Where a scenario is assigned, among the classes the user manages, and the way
 * to assign it to one more. Reads the teacher-groups cache (GET /teacher/groups)
 * the class console uses, so the two never disagree about an assignment.
 */
-->

<template>
  <section v-if="teacherGroups.groups.length" class="ocf-rail-section" data-testid="rail-classes">
    <h3 class="ocf-rail-heading"><Users :size="16" aria-hidden="true" /> {{ t('scenarioEditor.railClasses') }}</h3>
    <ul v-if="assignedClasses.length" class="ocf-rail-classes">
      <li v-for="group in assignedClasses" :key="group.group_id">
        <span class="ocf-rail-class-name">{{ group.display_name || group.name }}</span>
        <span class="ocf-rail-class-meta">
          {{ t('scenarioEditor.classLearners', { count: String(classLearnerCount(group)) }) }}
          · {{ t('scenarioEditor.classStarted', { count: String(startedCount(group)) }) }}
        </span>
      </li>
    </ul>
    <p v-else class="ocf-rail-empty">{{ t('scenarioEditor.notAssigned') }}</p>
    <button
      v-if="assignableClasses.length"
      type="button"
      class="ocf-rail-btn"
      data-testid="rail-assign"
      @click="openAssign"
    >
      <UserPlus :size="16" aria-hidden="true" /> {{ t('scenarioEditor.assignToClass') }}
    </button>

    <AssignScenarioModal
      :visible="showAssign"
      :scenarios="[{ id: scenario.id, name: scenario.name, title: scenario.title, difficulty: scenario.difficulty, source: 'org' } as any]"
      :groups="assignableClasses"
      :backends="backends"
      @close="showAssign = false"
      @assign="assign"
    />
  </section>
</template>

<script setup lang="ts">
import { UserPlus, Users } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import AssignScenarioModal from '../Groups/modals/AssignScenarioModal.vue'
import { useTeacherGroupsStore } from '../../stores/teacherGroups'
import { classLearnerCount, isInactiveClass, teacherService, type TeacherGroupSummary } from '../../services/domain/scenario/teacherService'
import { useScenarioEditorI18n } from '../../composables/useScenarioEditorI18n'
import { useNotification } from '../../composables/useNotification'
import { terminalService } from '../../services/domain/terminal'
import type { Backend } from '../../types/entities'

const props = defineProps<{
  scenario: any
}>()

const { t } = useScenarioEditorI18n()
const notification = useNotification()
const teacherGroups = useTeacherGroupsStore()

onMounted(() => teacherGroups.ensureLoaded())

const assignmentOf = (group: TeacherGroupSummary) =>
  group.assignments.find(a => a.scenario_id === props.scenario.id)

const assignedClasses = computed(() => teacherGroups.groups.filter(group => assignmentOf(group)))

const startedCount = (group: TeacherGroupSummary) => assignmentOf(group)?.started_count ?? 0

const assignableClasses = computed(() =>
  teacherGroups.groups
    .filter(group => !isInactiveClass(group) && !assignmentOf(group))
    .map(group => ({ id: group.group_id, name: group.display_name || group.name }))
)

const showAssign = ref(false)

// An organization's scenario runs on that organization's servers; the server
// choice is offered from them. A platform scenario uses automatic placement.
const backends = ref<Backend[]>([])

// Loaded before the dialog opens, so the server choice does not appear later
// and push its buttons down.
async function openAssign() {
  const orgId = props.scenario.organization_id
  backends.value = orgId ? await terminalService.getBackends(orgId).catch(() => []) : []
  showAssign.value = true
}

async function assign(payload: { scenarioId: string; startDate: string; deadline: string; groupId?: string; backend: string }) {
  if (!payload.groupId) return
  try {
    await teacherService.assignScenarioToGroup(payload.groupId, payload.scenarioId, {
      start_date: payload.startDate || undefined,
      deadline: payload.deadline || undefined,
      backend: payload.backend
    })
    showAssign.value = false
    notification.showSuccess(t('scenarioEditor.assignSuccess'))
    teacherGroups.markStale()
    await teacherGroups.ensureLoaded()
  } catch (err: any) {
    notification.showError(err.response?.data?.error_message || t('scenarioEditor.assignError'))
  }
}
</script>
