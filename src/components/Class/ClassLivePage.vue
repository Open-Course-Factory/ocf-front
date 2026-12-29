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
/**
 * "En direct": the class while it works. The learners, those to help first,
 * and beside them the one the trainer is looking at, with their screen.
 *
 * `?view=wall` opens on the screens (the classes list and old links use it);
 * `?focus=<terminal>` opens on the learner of that terminal.
 */
import { TriangleAlert, Users } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, toRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTranslations } from '../../composables/useTranslations'
import { useClassContext } from '../../composables/useClassContext'
import { useClassLive, ALL_LABS, type LearnerState, type LiveRow } from '../../composables/useClassLive'
import { useClassLiveViewPreference, type ClassLiveViewMode } from '../../composables/useClassLiveViewPreference'
import { useNotification } from '../../composables/useNotification'
import { useParticipantControls } from '../../composables/useParticipantControls'
import { useVisiblePolling } from '../../composables/useVisiblePolling'
import { useCurrentUserStore } from '../../stores/currentUser'
import { teacherService, type LearnerLiveProgress } from '../../services/domain/scenario'
import type { ScenarioResultItem } from '../../services/domain/scenario/teacherService'
import { supervisionService, type LiveSession } from '../../services/domain/terminal/supervisionService'
import { extractErrorMessage } from '../../utils/formatters'
import type { ParticipantActionsViewer } from '../Groups/ParticipantActionsMenu.vue'
import SessionDetailModal from '../Groups/SessionDetailModal.vue'
import EmptyState from '../Common/EmptyState.vue'
import FilterChips from '../Common/FilterChips.vue'
import RowList from '../Common/RowList.vue'
import Button from '../UI/Button.vue'
import SegmentedControl from '../UI/SegmentedControl.vue'
import LabPace from './Live/LabPace.vue'
import LearnerPanel from './Live/LearnerPanel.vue'
import LearnerRow from './Live/LearnerRow.vue'
import LearnerScreens from './Live/LearnerScreens.vue'

const { groupId, group, canManageClass, isPlatformAdmin, isOwner, isManager, isOrgManager } = useClassContext()
const currentUser = useCurrentUserStore()
const route = useRoute()
const router = useRouter()
const { showError } = useNotification()

const { t } = useTranslations({
  en: {
    classLive: {
      loadError: 'The class could not be loaded.',
      refused: 'You do not have the right to follow this class.',
      stale: 'The last refresh failed: this is the state from {time}.',
      retry: 'Retry',
      emptyTitle: 'No learner in this class yet',
      emptyText: 'Add learners: they appear here as soon as they open a lab.',
      filter: 'Filter the learners',
      all: 'All',
      help: 'To help',
      waiting: 'Waiting',
      working: 'Working',
      done: 'Finished',
      elsewhere: 'Elsewhere',
      away: 'Absent',
      display: 'Display',
      list: 'List',
      screens: 'Screens',
      nobody: 'Nobody in this state.',
      absent: 'Absent: {names}.',
      missing: 'Have not opened this lab: {names}.',
      back: 'Back to the class',
      noScreens: 'The organisation\'s plan does not include seeing the screens.',
      gateError: 'The steps could not be changed.'
    }
  },
  fr: {
    classLive: {
      loadError: 'Impossible de charger la classe.',
      refused: 'Vous n\'avez pas le droit de suivre cette classe.',
      stale: 'La dernière actualisation a échoué : voici l\'état de {time}.',
      retry: 'Réessayer',
      emptyTitle: 'Cette classe n\'a pas encore d\'apprenant',
      emptyText: 'Ajoutez des apprenants : ils apparaissent ici dès qu\'ils ouvrent un lab.',
      filter: 'Filtrer les apprenants',
      all: 'Tous',
      help: 'À aider',
      waiting: 'En attente',
      working: 'Avancent',
      done: 'Terminé',
      elsewhere: 'Ailleurs',
      away: 'Absents',
      display: 'Affichage',
      list: 'Liste',
      screens: 'Écrans',
      nobody: 'Personne dans cet état.',
      absent: 'Absents : {names}.',
      missing: 'N\'ont pas ouvert ce lab : {names}.',
      back: 'Retour à la classe',
      noScreens: 'Le forfait de l\'organisation ne permet pas de voir les écrans.',
      gateError: 'Impossible de changer les étapes ouvertes.'
    }
  }
})

const viewer = computed<ParticipantActionsViewer>(() => ({
  userId: currentUser.userId,
  isPlatformAdmin: isPlatformAdmin.value,
  managesClass: isOwner.value || isManager.value || isOrgManager.value,
  managesOrg: isOrgManager.value
}))

// --- The class, read every 30 seconds while the page is in sight -----------------

const learners = ref<LearnerLiveProgress[]>([])
const sessions = ref<LiveSession[]>([])
const screensRefused = ref(false)
/** When the rows were read; 0 until then. */
const readAt = ref(0)
const error = ref('')
const controls = useParticipantControls(() => groupId.value)

async function loadLearners() {
  try {
    learners.value = await teacherService.getGroupLiveProgress(groupId.value)
    readAt.value = Date.now()
    error.value = ''
  } catch (err: any) {
    error.value = err?.response?.status === 403 ? t('classLive.refused') : extractErrorMessage(err, t('classLive.loadError'))
  }
}

// The page stands without the screens: a plan may not include them.
async function loadSessions() {
  try {
    sessions.value = await supervisionService.getGroupLiveSessions(groupId.value)
    screensRefused.value = false
  } catch (err: any) {
    sessions.value = []
    screensRefused.value = err?.response?.status === 403
  }
}

async function load() {
  await Promise.all([loadLearners(), loadSessions(), controls.load()])
}
useVisiblePolling(load, 30000)

const readAtTime = computed(() => new Date(readAt.value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))

// --- What is shown ----------------------------------------------------------------

const labId = ref(ALL_LABS)
const filter = ref('all')
watch(labId, () => { filter.value = 'all' })

const { labs, chosenLab, rows, missing, counts, tracks } = useClassLive(learners, labId)
const atWork = computed(() => learners.value.filter(learner => learner.assignments.some(lab => lab.present)).length)

const FILTER_ORDER: LearnerState[] = ['help', 'waiting', 'working', 'done', 'elsewhere', 'away']
const filters = computed(() => [
  { value: 'all', label: t('classLive.all'), count: rows.value.length },
  ...FILTER_ORDER.map(state => ({ value: state, label: t(`classLive.${state}`), count: counts.value[state] }))
])

// While the mouse is on the list, a refresh does not move the rows under it.
const heldOrder = ref<string[] | null>(null)
const shown = computed<LiveRow[]>(() => {
  const kept = rows.value.filter(row => filter.value === 'all' || row.state === filter.value)
  const held = heldOrder.value
  if (!held) return kept
  const place = (row: LiveRow) => held.includes(row.userId) ? held.indexOf(row.userId) : held.length
  return [...kept].sort((a, b) => place(a) - place(b))
})

const outside = computed(() => {
  if (chosenLab.value) return missing.value.length ? t('classLive.missing', { names: missing.value.join(', ') }) : ''
  const absent = rows.value.filter(row => row.state === 'away').map(row => row.name)
  return absent.length ? t('classLive.absent', { names: absent.join(', ') }) : ''
})

// --- List or screens --------------------------------------------------------------

const { readStoredView, storeView } = useClassLiveViewPreference(toRef(() => groupId.value))
const isView = (value: unknown): value is ClassLiveViewMode => value === 'progress' || value === 'wall'
const view = ref<string>(isView(route.query.view) ? route.query.view : readStoredView() ?? 'progress')
const views = computed(() => [
  { value: 'progress', label: t('classLive.list'), text: t('classLive.list') },
  { value: 'wall', label: t('classLive.screens'), text: t('classLive.screens') }
])
watch(view, chosen => {
  storeView(chosen as ClassLiveViewMode)
  if (route.query.view !== chosen) router.replace({ path: route.path, query: { ...route.query, view: chosen } })
})
watch(() => route.query.view, asked => { if (isView(asked)) view.value = asked })

// --- The chosen learner -------------------------------------------------------------

// Where the panel has no room beside the list, the page shows one, then the
// other. It then opens on nobody: opening a learner connects to their screen,
// and they are told they are watched.
const NARROW = '(max-width: 1200px)'
const narrow = window.matchMedia?.(NARROW)
const oneAtATime = ref(narrow?.matches ?? false)
const followWidth = (event: MediaQueryListEvent) => { oneAtATime.value = event.matches }
onMounted(() => narrow?.addEventListener('change', followWidth))
onUnmounted(() => narrow?.removeEventListener('change', followWidth))

const pickedId = ref<string | null>(null)
/** Somebody with something to see, before an absent learner. */
const firstToShow = computed(() => shown.value.find(row => row.state !== 'away') ?? shown.value[0] ?? null)
const selected = computed<LiveRow | null>(() =>
  rows.value.find(row => row.userId === pickedId.value) ?? (oneAtATime.value ? null : firstToShow.value)
)
// Whoever is on screen stays there: a refresh that changes the order must not
// swap the learner the trainer is reading, or typing with.
watch(selected, row => { if (row && !oneAtATime.value) pickedId.value = row.userId })

function showNext() {
  const at = shown.value.findIndex(row => row.userId === selected.value?.userId)
  pickedId.value = (shown.value[at + 1] ?? shown.value[0] ?? selected.value)?.userId ?? null
}

function focusFromUrl() {
  const asked = route.query.focus
  if (typeof asked !== 'string') return
  pickedId.value = sessions.value.find(session => session.session_id === asked)?.user_id
    ?? rows.value.find(row => row.terminalId === asked)?.userId
    ?? null
}

onMounted(async () => {
  await load()
  focusFromUrl()
})

// --- Actions --------------------------------------------------------------------------

const gateBusy = ref(false)

// ocf-core decides who waits: the page reads the class again.
async function setGate(step: number | null) {
  if (!chosenLab.value) return
  gateBusy.value = true
  try {
    await teacherService.setStepGate(groupId.value, chosenLab.value.scenarioId, step)
    await loadLearners()
  } catch (err: any) {
    showError(extractErrorMessage(err, t('classLive.gateError')))
  } finally {
    gateBusy.value = false
  }
}

/** The run whose steps are open in the dialog. */
const openRun = ref<ScenarioResultItem | null>(null)

function openSteps(row: LiveRow) {
  const lab = row.lab!
  openRun.value = {
    session_id: lab.session_id!,
    user_id: row.userId,
    user_name: row.name,
    status: lab.session_status ?? lab.status,
    grade: lab.grade,
    current_step: lab.current_step,
    total_steps: lab.total_steps,
    completed_steps: Math.max(0, lab.current_step_number - 1),
    total_hints_used: lab.hints_used,
    started_at: lab.started_at ?? '',
    completed_at: lab.completed_at
  }
}

function closeSteps() {
  openRun.value = null
  loadLearners()
}
</script>

<template>
  <div class="labinux-class-live">
    <EmptyState
      v-if="error && !readAt"
      :icon="TriangleAlert"
      :title="error"
      description=""
      :action-text="t('classLive.retry')"
      @action="load"
    />
    <div v-else-if="!readAt" class="labinux-class-live-skeleton" aria-busy="true"><span v-for="n in 5" :key="n"></span></div>
    <EmptyState v-else-if="!learners.length" :icon="Users" :title="t('classLive.emptyTitle')" :description="t('classLive.emptyText')" />

    <template v-else>
      <p v-if="error" class="labinux-class-live-stale" role="alert">{{ t('classLive.stale', { time: readAtTime }) }}</p>

      <div v-show="!oneAtATime || !selected" class="labinux-class-live-list">
        <LabPace
          v-model:lab="labId"
          :group-id="groupId"
          :labs="labs"
          :chosen-lab="chosenLab"
          :tracks="tracks"
          :learner-count="learners.length"
          :opened-count="rows.length"
          :at-work="atWork"
          :now="readAt"
          :busy="gateBusy"
          @set-gate="setGate"
        />
        <div class="labinux-class-live-tools">
          <FilterChips v-model="filter" :options="filters" :label="t('classLive.filter')" />
          <SegmentedControl v-model="view" :options="views" :label="t('classLive.display')" />
        </div>
      </div>

      <div class="labinux-class-live-columns">
        <div v-show="!oneAtATime || !selected" class="labinux-class-live-learners">
          <p v-if="!shown.length" class="labinux-class-live-nobody">{{ t('classLive.nobody') }}</p>
          <template v-else-if="view === 'wall'">
            <p v-if="screensRefused" class="labinux-class-live-nobody" data-testid="no-screens">{{ t('classLive.noScreens') }}</p>
            <LearnerScreens v-else :group-id="groupId" :rows="shown" :selected-id="selected?.userId ?? null" @pick="pickedId = $event" />
          </template>
          <RowList
            v-else
            class="labinux-class-live-rows"
            @pointerenter="$event.pointerType === 'mouse' && (heldOrder = shown.map(row => row.userId))"
            @pointerleave="heldOrder = null"
          >
            <LearnerRow
              v-for="row in shown"
              :key="row.userId"
              :row="row"
              :selected="row.userId === selected?.userId"
              :now="readAt"
              :names-lab="!chosenLab"
              :participant="controls.participantFor(row.userId)"
              @click="pickedId = row.userId"
            />
          </RowList>
          <p v-if="outside" class="labinux-class-live-outside">{{ outside }}</p>
        </div>

        <div v-if="selected" class="labinux-class-live-panel">
          <Button v-if="oneAtATime" variant="ghost" data-testid="back-to-class" @click="pickedId = null">{{ t('classLive.back') }}</Button>
          <!-- One panel per learner: nothing picked or answered for one shows for the next. -->
          <LearnerPanel
            :key="selected.userId"
            :group-id="groupId"
            :organization-id="group?.organization_id"
            :viewer="viewer"
            :row="selected"
            :now="readAt"
            :sessions="sessions"
            :screens-refused="screensRefused || !canManageClass"
            :controls="controls"
            @next="showNext"
            @open-steps="openSteps(selected)"
            @changed="load"
          />
        </div>
      </div>
    </template>

    <SessionDetailModal :visible="!!openRun" :result="openRun" :group-id="groupId" @close="closeSteps" />
  </div>
</template>

<style scoped>
.labinux-class-live,
.labinux-class-live-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.labinux-class-live-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
}

.labinux-class-live-columns {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 20px;
}

.labinux-class-live-learners {
  flex: 3 1 440px;
  min-width: 0;
}

.labinux-class-live-panel {
  flex: 2 1 400px;
  min-width: 0;
}

.labinux-class-live-rows {
  overflow: hidden;
}

.labinux-class-live-nobody {
  margin: 0;
  padding: 24px 16px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.labinux-class-live-outside {
  margin: 10px 2px 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-class-live-stale {
  margin: 0;
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-md);
  background: var(--color-warning-bg);
  color: var(--color-warning-text);
  font-size: var(--font-size-sm);
}

.labinux-class-live-skeleton {
  display: grid;
  gap: 8px;
}

.labinux-class-live-skeleton span {
  height: 66px;
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-tertiary);
}

/* NARROW */
@media (max-width: 1200px) {
  .labinux-class-live-learners,
  .labinux-class-live-panel {
    flex-basis: 100%;
  }
}

@media (max-width: 768px) {
  .labinux-class-live-rows {
    gap: 0;
    background: var(--color-bg-primary);
    border: var(--border-width-thin) solid var(--color-border-light);
  }
}
</style>
