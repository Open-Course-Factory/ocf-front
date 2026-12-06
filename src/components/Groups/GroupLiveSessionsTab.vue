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
  <div class="live-sessions-tab">
    <!-- Focused viewer: one learner session, full-size, with the take-hand button -->
    <div v-if="focusedSession" class="live-sessions-focused">
      <div class="live-sessions-focused-actions">
        <button class="ocf-btn ocf-btn-secondary" @click="focusedSessionId = null">
          <i class="fas fa-arrow-left"></i>
          {{ t('liveSessions.backToWall') }}
        </button>
        <router-link
          :to="{ path: `/terminal-session/${focusedSession.session_id}`, query: { group: groupId } }"
          class="ocf-btn ocf-btn-secondary"
          data-testid="open-session-page"
        >
          <i class="fas fa-external-link-alt"></i>
          {{ t('liveSessions.openSessionPage') }}
        </router-link>
        <template v-if="viewer">
          <ParticipantStatusChips :participant="participantControls.participantFor(focusedSession.user_id)" />
          <ParticipantActionsMenu
            v-if="participantControls.participantFor(focusedSession.user_id)"
            v-bind="menuProps(focusedSession.user_id)"
            context="focused"
            v-on="menuListeners"
          />
        </template>
      </div>
      <div v-if="focusedLabRun" class="live-sessions-focused-lab">
        <h4 class="live-sessions-focused-title">
          <i class="fas fa-network-wired" aria-hidden="true"></i>
          {{ terminalTitle(focusedLabRun) }}
        </h4>
        <TabStrip
          :model-value="focusedSession.session_id"
          :tabs="machineTabs(focusedLabRun.lab_terminals!)"
          :aria-label="t('liveSessions.labMachines')"
          @update:model-value="showMachine(focusedLabRun, $event)"
        />
      </div>
      <SupervisionViewer
        :key="focusedSession.session_id"
        :session-id="focusedSession.session_id"
        :learner-name="learnerLabel(focusedSession)"
        class="live-sessions-focused-viewer"
      />
    </div>

    <!-- Wall of read-only tiles -->
    <template v-else>
      <div class="live-sessions-header">
        <div>
          <h3 class="live-sessions-title">{{ t('liveSessions.title') }}</h3>
          <p class="live-sessions-subtitle">{{ t('liveSessions.subtitle') }}</p>
          <p v-if="learners.length > 1" class="live-sessions-subtitle">{{ t('liveSessions.reorderSubtitle') }}</p>
        </div>
        <button class="ocf-btn ocf-btn-secondary ocf-btn-sm" :disabled="isLoading" @click="loadSessions">
          <i :class="isLoading ? 'fas fa-spinner fa-spin' : 'fas fa-sync'"></i>
          {{ t('liveSessions.refresh') }}
        </button>
      </div>

      <!-- Loading -->
      <div v-if="isLoading && sessions.length === 0" class="live-sessions-state">
        <i class="fas fa-spinner fa-spin"></i>
        <p>{{ t('liveSessions.loading') }}</p>
      </div>

      <!-- Error (includes backend 403 when the plan/role does not allow supervision) -->
      <div v-else-if="error" class="live-sessions-state live-sessions-error">
        <i class="fas fa-exclamation-triangle"></i>
        <p>{{ error }}</p>
        <button class="ocf-btn ocf-btn-primary ocf-btn-sm" @click="loadSessions">
          {{ t('liveSessions.retry') }}
        </button>
      </div>

      <!-- Empty -->
      <div v-else-if="sessions.length === 0" class="live-sessions-state">
        <i class="fas fa-desktop"></i>
        <p>{{ t('liveSessions.empty') }}</p>
      </div>

      <!--
        Wall grid: one tile per learner, holding each of their terminals. Tiles
        are draggable to arrange the wall (order persisted per group). Each tile
        is also focusable and moves with Ctrl + Left/Right, so arranging the
        wall never requires a pointer.
      -->
      <div v-else class="live-sessions-grid">
        <div
          v-for="(learner, index) in orderedLearners"
          :key="learner.user_id"
          class="card live-sessions-tile"
          :data-session-id="learner.session_id"
          :class="{
            'live-sessions-tile-dragging': draggingId === learner.session_id,
            'live-sessions-tile--wide': learner.entries.length > 1
          }"
          :title="t('liveSessions.reorderHint')"
          role="group"
          tabindex="0"
          :aria-label="t('liveSessions.tileLabel', {
            name: learner.name,
            position: index + 1,
            total: orderedLearners.length
          })"
          draggable="true"
          @keydown="onTileKeydown(learner.session_id, $event)"
          @dragstart="onDragStart(learner.session_id, $event)"
          @dragover.prevent
          @drop.prevent="onDrop(learner.session_id, $event)"
          @dragend="draggingId = null"
        >
          <div class="card-header live-sessions-learner">
            <i class="fas fa-user-graduate" aria-hidden="true"></i>
            <span class="live-sessions-learner-name">{{ learner.name }}</span>
            <ParticipantStatusChips v-if="viewer" icon-only :participant="participantControls.participantFor(learner.user_id)" />
            <div
              v-if="viewer && participantControls.participantFor(learner.user_id)"
              class="live-sessions-tile-actions"
              data-testid="tile-participant-actions"
            >
              <ParticipantActionsMenu
                v-bind="menuProps(learner.user_id)"
                context="wall"
                v-on="menuListeners"
              />
            </div>
          </div>
          <div class="live-sessions-entries">
            <div
              v-for="entry in learner.entries"
              :key="entry.session_id"
              class="live-sessions-entry"
              :class="{ 'live-sessions-tile-active': activeTiles.has(entry.session_id) }"
            >
              <TabStrip
                v-if="entry.lab_terminals"
                :model-value="shownTerminal(entry).session_id"
                :tabs="machineTabs(entry.lab_terminals)"
                :aria-label="t('liveSessions.labMachines')"
                @update:model-value="sessionId => shownMachine.set(entry.lab_run_id!, sessionId)"
              />
              <SupervisionViewer
                :key="shownTerminal(entry).session_id"
                compact
                :session-id="shownTerminal(entry).session_id"
                :learner-name="terminalTitle(entry) || learner.name"
                @expand="focusedSessionId = shownTerminal(entry).session_id"
                @activity="markActivity(entry.session_id)"
              />
            </div>
          </div>
          <!-- An overlay on the tile's corner, so nothing shifts. -->
          <span
            v-if="waitingUserIds.has(learner.user_id)"
            class="badge ocf-wall-waiting"
            :title="t('liveSessions.waitingHint')"
          >
            <i class="fas fa-lock" aria-hidden="true"></i>
            {{ t('liveSessions.waiting') }}
          </span>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, watch, toRef } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useVisiblePolling } from '../../composables/useVisiblePolling'
import { supervisionService, type LiveSession } from '../../services/domain/terminal/supervisionService'
import { teacherService } from '../../services/domain/scenario'
import { useWallOrder } from '../../composables/useWallOrder'
import { useActivityHighlight } from '../../composables/useActivityHighlight'
import { useParticipantControls } from '../../composables/useParticipantControls'
import type { BlockChange } from '../../services/domain/terminal/participantControlsService'
import SupervisionViewer from '../Terminal/SupervisionViewer.vue'
import TabStrip from '../Common/TabStrip.vue'
import { groupLabRunTerminals, terminalTitle } from '../../utils/labRun'
import ParticipantActionsMenu, { type ParticipantActionsViewer } from './ParticipantActionsMenu.vue'
import ParticipantStatusChips from './ParticipantStatusChips.vue'

const props = defineProps<{
  groupId: string
  canSupervise: boolean
  /**
   * Open straight onto one learner's tile instead of the wall. Set by the
   * progression table's "watch this terminal" action (ClassLiveView), which
   * mounts this component fresh each time — hence an initial value rather than
   * a two-way binding.
   */
  initialFocusSessionId?: string
  /** The class's organisation, for the organisation block. */
  organizationId?: string
  /**
   * Who is looking, for the participant actions (#384). Without it the wall
   * shows no actions and makes no participant read.
   */
  viewer?: ParticipantActionsViewer
}>()

const { t } = useTranslations({
  en: {
    liveSessions: {
      waiting: 'Waiting',
      waitingHint: 'Waiting for you to open the next step',
      title: 'Live sessions',
      subtitle: 'Watch your learners’ terminals in real time. Click a tile to focus and, if needed, type in it alongside the learner.',
      loading: 'Loading live sessions…',
      empty: 'No active sessions',
      refresh: 'Refresh',
      retry: 'Retry',
      backToWall: 'Back to the wall',
      openSessionPage: 'Open session page',
      unknownLearner: 'Learner',
      labMachines: 'Machines of the lab',
      reorderHint: 'Drag, or press Ctrl + Left / Right, to rearrange the wall',
      tileLabel: '{name} — tile {position} of {total}. Ctrl + Left or Right moves it.',
      reorderSubtitle: 'Drag a tile to rearrange the wall, or focus one and press Ctrl + Left / Right.',
      loadError: 'Failed to load live sessions',
      permissionError: 'You do not have permission to supervise sessions in this group. Supervision may require a higher plan.'
    }
  },
  fr: {
    liveSessions: {
      waiting: 'En attente',
      waitingHint: 'Attend que vous ouvriez l’étape suivante',
      title: 'Sessions en direct',
      subtitle: 'Observez les terminaux de vos apprenants en temps réel. Cliquez sur une vignette pour l’agrandir et, si besoin, y écrire aux côtés de l’apprenant.',
      loading: 'Chargement des sessions en direct…',
      empty: 'Aucune session active',
      refresh: 'Actualiser',
      retry: 'Réessayer',
      backToWall: 'Retour au mur',
      openSessionPage: 'Ouvrir la page de la session',
      unknownLearner: 'Apprenant',
      labMachines: 'Machines du lab',
      reorderHint: 'Glisser, ou appuyer sur Ctrl + Gauche / Droite, pour réorganiser le mur',
      tileLabel: '{name} — vignette {position} sur {total}. Ctrl + Gauche ou Droite la déplace.',
      reorderSubtitle: 'Glissez une vignette pour réorganiser le mur, ou sélectionnez-en une et appuyez sur Ctrl + Gauche / Droite.',
      loadError: 'Échec du chargement des sessions en direct',
      permissionError: 'Vous n’avez pas la permission de superviser les sessions de ce groupe. La supervision peut nécessiter un forfait supérieur.'
    }
  }
})

const sessions = ref<LiveSession[]>([])
const isLoading = ref(false)
const error = ref('')
const focusedSessionId = ref<string | null>(props.initialFocusSessionId ?? null)

// Per-group tile ordering (drag & drop + persisted envelope) and the transient
// "just produced output" highlight live in dedicated composables.
/**
 * A learner's terminals in one tile. The wall orders a learner by their first
 * session's id, so an order stored when every tile was one session still holds.
 */
const learners = computed(() => {
  const byUser = new Map<string, { session_id: string, user_id: string, name: string, sessions: LiveSession[] }>()
  for (const session of sessions.value) {
    const learner = byUser.get(session.user_id)
    if (learner) {
      learner.sessions.push(session)
    } else {
      byUser.set(session.user_id, {
        session_id: session.session_id,
        user_id: session.user_id,
        name: learnerLabel(session),
        sessions: [session]
      })
    }
  }
  return [...byUser.values()].map(learner => ({ ...learner, entries: groupLabRunTerminals(learner.sessions) }))
})

type WallEntry = ReturnType<typeof groupLabRunTerminals<LiveSession>>[number]

/** The machine each lab run shows, by run: its first machine until the teacher picks another. */
const shownMachine = reactive(new Map<string, string>())

function shownTerminal(entry: WallEntry): LiveSession {
  if (!entry.lab_terminals) return entry
  const picked = shownMachine.get(entry.lab_run_id!)
  return entry.lab_terminals.find(terminal => terminal.session_id === picked) ?? entry.lab_terminals[0]
}

/** The lab run the focused terminal is a machine of, if any. */
const focusedLabRun = computed(() =>
  learners.value.flatMap(learner => learner.entries)
    .find(entry => entry.lab_terminals?.some(terminal => terminal.session_id === focusedSessionId.value)) ?? null
)

// Switching in the focused viewer also switches the wall's tab, so going back shows the same machine.
function showMachine(run: WallEntry, sessionId: string) {
  shownMachine.set(run.lab_run_id!, sessionId)
  focusedSessionId.value = sessionId
}

// Keyed by session id: unique on the page, where two learners' machines share names.
function machineTabs(terminals: LiveSession[]) {
  return terminals.map(terminal => ({ key: terminal.session_id, label: terminal.lab_machine ?? '' }))
}

const { orderedSessions: orderedLearners, draggingId, loadStoredOrder, moveBy, onDragStart, onDrop } =
  useWallOrder(toRef(props, 'groupId'), learners)
const { activeTiles, markActivity, stop: stopActivityHighlight } = useActivityHighlight()

const focusedSession = computed(() =>
  sessions.value.find(s => s.session_id === focusedSessionId.value) || null
)

function learnerLabel(session: LiveSession): string {
  return session.user_name || session.user_id || t('liveSessions.unknownLearner')
}

// Keyboard equivalent of dragging a tile. Ctrl-modified so a plain arrow still
// scrolls the wall, and so it does not collide with Alt + Arrow (browser history).
// Focus rides along with the tile: `v-for` is keyed by session, so Vue moves the
// existing element instead of rebuilding it.
function onTileKeydown(sessionId: string, event: KeyboardEvent) {
  if (!event.ctrlKey && !event.metaKey) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  moveBy(sessionId, event.key === 'ArrowRight' ? 1 : -1)
}

// The participants' terminals and blocks: one read per poll, whatever the
// number of tiles.
const participantControls = useParticipantControls(() => props.groupId)

function menuProps(userId: string) {
  const participant = participantControls.participantFor(userId)
  return {
    groupId: props.groupId,
    organizationId: props.organizationId,
    participant,
    participantRole: participant?.role ?? 'member',
    viewer: props.viewer!,
    busy: participantControls.pendingUserId.value === userId
  }
}

const menuListeners = {
  'stop-sessions': (userId: string) => participantControls.stopSessions(userId),
  'set-network': (userId: string, enabled: boolean) => participantControls.setNetwork(userId, enabled),
  'set-class-block': (userId: string, change: BlockChange) => participantControls.setClassBlock(userId, change),
  'set-org-block': (userId: string, change: BlockChange) => {
    if (props.organizationId) participantControls.setOrgBlock(props.organizationId, userId, change)
  },
  'watch-screen': (sessionId: string) => { focusedSessionId.value = sessionId }
}

// Learners held at the teacher's step gate, by user id. The backend decides who
// waits (waiting_at_gate); the wall only marks them, and stands without it.
const waitingUserIds = ref(new Set<string>())

async function loadWaitingLearners() {
  try {
    const learners = await teacherService.getGroupLiveProgress(props.groupId)
    waitingUserIds.value = new Set(
      learners.filter(l => l.assignments.some(a => a.waiting_at_gate)).map(l => l.user_id)
    )
  } catch {
    waitingUserIds.value = new Set()
  }
}

async function loadSessions() {
  if (!props.canSupervise) {
    error.value = t('liveSessions.permissionError')
    return
  }
  if (props.viewer) participantControls.load()
  loadWaitingLearners()
  isLoading.value = true
  error.value = ''
  try {
    sessions.value = await supervisionService.getGroupLiveSessions(props.groupId)
  } catch (err: any) {
    if (err?.response?.status === 403) {
      error.value = err.response?.data?.error_message || t('liveSessions.permissionError')
    } else {
      error.value = err?.response?.data?.error_message || t('liveSessions.loadError')
    }
  } finally {
    isLoading.value = false
  }
}

// `canSupervise` resolves from the parent's async members-load and can flip either
// way mid-view (late grant, or a demotion / lapsed plan). Re-run on grant so the
// learner is not stuck on the stale banner until the next poll; on revocation clear
// the roster so the error branch renders and the live tile WebSockets tear down
// immediately instead of streaming until the poll catches up.
watch(() => props.canSupervise, (canSupervise) => {
  if (canSupervise) {
    loadSessions()
  } else {
    sessions.value = []
    error.value = t('liveSessions.permissionError')
  }
})

onMounted(() => {
  loadStoredOrder()
  loadSessions()
})

// Refresh the roster periodically so newly-started / ended sessions appear.
useVisiblePolling(loadSessions, 30000)

onUnmounted(() => {
  stopActivityHighlight()
})
</script>

<style scoped>
.live-sessions-tab {
  padding: var(--spacing-sm) 0;
}

.live-sessions-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
  flex-wrap: wrap;
}

.live-sessions-title {
  margin: 0 0 var(--spacing-xs) 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-lg);
}

.live-sessions-subtitle {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  max-width: 60ch;
}

.live-sessions-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-md);
  padding: var(--spacing-2xl);
  color: var(--color-text-secondary);
  text-align: center;
}

.live-sessions-state i {
  font-size: var(--font-size-2xl);
  color: var(--color-primary);
}

.live-sessions-error i {
  color: var(--color-danger);
}

.live-sessions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: var(--spacing-md);
}

.live-sessions-tile {
  /* The actions menu drops out of the header: the card must not clip it. */
  overflow: visible;
  transition: box-shadow var(--transition-base), opacity var(--transition-fast);
  cursor: grab;
}

.live-sessions-tile--wide {
  grid-column: span 2;
}

.live-sessions-learner {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  min-height: var(--spacing-xl);
  padding: var(--spacing-xs) var(--spacing-sm);
  color: var(--color-text-secondary);
}

.live-sessions-learner-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.live-sessions-entries {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--spacing-sm);
  padding: var(--spacing-sm);
}

.live-sessions-entry {
  min-width: 0;
  border-radius: var(--border-radius-md);
  transition: box-shadow var(--transition-base);
}

.live-sessions-tile:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 3px;
}

/* Highlight a tile that just produced output (recent activity). */
.live-sessions-tile-active {
  box-shadow: 0 0 0 2px var(--color-success);
}

/* The tile currently being dragged. */
.live-sessions-tile-dragging {
  opacity: 0.5;
  cursor: grabbing;
  outline: 2px dashed var(--color-primary);
}

.live-sessions-focused {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.live-sessions-focused-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm);
}

/* With a viewer, the header keeps its right end for the ⋯ trigger (one
   .btn-icon wide, plus a gap) and is at least one trigger tall. */
.ocf-wall-waiting {
  position: absolute;
  left: var(--spacing-xs);
  bottom: var(--spacing-xs);
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-warning-amber);
  background: var(--color-warning-amber-bg);
  border: var(--border-width-thin) solid var(--color-warning-amber-border);
  cursor: default;
}

/* Pinned to that reserved end of the header box, above its bottom border:
   no layout shift, and the tile keeps its click-to-focus. */
.live-sessions-tile-actions {
  display: inline-flex;
  align-items: center;
  cursor: default;
}

.live-sessions-focused-title {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin: 0 0 var(--spacing-sm) 0;
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
}

.live-sessions-focused-viewer {
  height: 70vh;
}

/* Button styles are shared via assets/styles/supervision-buttons.css (.ocf-btn*). */

@media (max-width: 768px) {
  .live-sessions-grid {
    grid-template-columns: 1fr;
  }

  .live-sessions-tile--wide {
    grid-column: auto;
  }

  .live-sessions-focused-viewer {
    height: 60vh;
  }
}
</style>
