<!--
  Every machine the member had, running or over, in the same rows as "My
  machines", with the less common actions: rename, share, hide. A teacher also
  reads a class's machines here, without driving them.
-->
<template>
  <div class="labinux-history">
    <header class="labinux-history-header">
      <h1>{{ t('machineHistory.title') }}</h1>
      <router-link to="/my-machines" class="btn btn-primary">
        <Plus :size="18" aria-hidden="true" />
        {{ t('machineHistory.start') }}
      </router-link>
    </header>

    <div class="labinux-history-tools">
      <input
        v-model="search"
        type="search"
        class="form-control"
        :aria-label="t('machineHistory.search')"
        :placeholder="t('machineHistory.search')"
      />
      <select
        v-if="canFilterByGroups"
        v-model="groupId"
        class="form-control"
        :aria-label="t('machineHistory.whose')"
        data-testid="group-filter"
      >
        <option value="">{{ t('machineHistory.mine') }}</option>
        <option v-for="group in groupStore.entities" :key="group.id" :value="group.id">
          {{ t('machineHistory.ofClass', { name: group.display_name || group.name }) }}
        </option>
      </select>
      <!-- These act on the caller's own machines: out of reach while a class is read. -->
      <DropdownMenu data-testid="list-actions">
        <template #trigger>
          <Button variant="outline-secondary" :disabled="isGroupMode" :loading="isSyncing">{{ t('machineHistory.manage') }}</Button>
        </template>
        <button type="button" class="ocf-dropdown-item" data-testid="sync-all" @click="syncAll">{{ t('machineHistory.syncAll') }}</button>
        <button type="button" class="ocf-dropdown-item" data-testid="hide-ended" :disabled="!countOf('ended')" @click="hideAllEnded">
          {{ t('machineHistory.hideEnded') }}
        </button>
        <button type="button" class="ocf-dropdown-item" data-testid="toggle-hidden" @click="showHidden = !showHidden">
          {{ showHidden ? t('machineHistory.leaveOutHidden') : t('machineHistory.showHidden') }}
        </button>
      </DropdownMenu>
    </div>

    <!-- A class the caller does not manage: say why and offer the way back
         rather than an empty page. -->
    <div v-if="groupAccessDenied" class="labinux-history-notice" data-testid="group-access-denied">
      <h2>{{ t('machineHistory.forbiddenTitle') }}</h2>
      <p>{{ t('machineHistory.forbiddenBody') }}</p>
      <Button variant="secondary" data-testid="back-to-my-sessions" @click="groupId = ''">{{ t('machineHistory.backToMine') }}</Button>
    </div>

    <template v-else>
      <div v-if="isGroupMode" class="labinux-history-notice is-inline" data-testid="group-context-bar">
        <p><strong>{{ groupName }}</strong> · {{ t('machineHistory.readOnly') }}</p>
        <router-link class="btn btn-secondary btn-sm" data-testid="supervise-class" :to="`/classes/${groupId}/live`">
          {{ t('machineHistory.supervise') }}
        </router-link>
      </div>

      <div class="labinux-filter-chips" role="group" :aria-label="t('machineHistory.state')">
        <button
          v-for="option in stateOptions"
          :key="option.value"
          type="button"
          :aria-pressed="state === option.value"
          :data-testid="`state-${option.value}`"
          @click="state = option.value"
        >{{ option.label }} <small>{{ option.count }}</small></button>
      </div>

      <ErrorAlert :message="error" @dismiss="loadSessions" />

      <div v-if="shownMachines.length" class="labinux-history-list">
        <MachineRow
          v-for="machine in shownMachines"
          :key="machine.session_id"
          :session-id="machine.session_id"
          :state="stateOf(machine)"
          :title="terminalDisplayName(machine)"
          :details="detailsOf(machine)"
          :persistent="isPersistent(machine)"
          :busy="!!transitioning[machine.session_id]"
          :readonly="isGroupMode"
          @open="open(machine.session_id)"
          @resume="resume(machine.session_id)"
          @pause="stop(machine.session_id)"
          @delete="askDelete(machine.session_id)"
        >
          <template v-if="renamedId === machine.id && machine.id" #title>
            <form class="labinux-history-rename" @submit.prevent="saveName(machine)">
              <input
                v-model="newName"
                v-focus
                type="text"
                class="form-control"
                maxlength="255"
                :aria-label="t('machineHistory.newName')"
                :disabled="savingName"
                @keydown.esc="renamedId = ''"
              />
              <Button type="submit" size="sm" variant="primary" :loading="savingName">{{ t('machineHistory.save') }}</Button>
              <Button size="sm" variant="secondary" :disabled="savingName" @click="renamedId = ''">{{ t('machineHistory.cancel') }}</Button>
            </form>
          </template>

          <!-- Each machine of a lab run opens its own console; the run's
               actions act on all of them. -->
          <template v-if="machine.lab_terminals && !isGroupMode" #extra>
            <span class="labinux-history-consoles" data-testid="lab-run-machines">
              <button
                v-for="terminal in machine.lab_terminals"
                :key="terminal.session_id"
                type="button"
                :data-testid="`lab-machine-console-${terminal.session_id}`"
                :disabled="stateOf(terminal) !== 'running' || !opensAnywhere(terminal)"
                :title="t('machineHistory.openConsole', { name: terminal.lab_machine })"
                @click="openLabConsole(terminal)"
              >{{ terminal.lab_machine }}</button>
            </span>
          </template>
          <template v-if="machine.lab_terminals && stateOf(machine) !== 'ended'" #actions>
            <LabRunActions :terminals="machine.lab_terminals" :run="findLabRun(labRuns, machine)" @stopped="loadSessions" />
          </template>

          <template #more>
            <DropdownMenu :trigger-label="t('machineHistory.moreActions', { name: terminalDisplayName(machine) })" :data-testid="`more-${machine.session_id}`">
              <!-- A lab run is named after its lab. -->
              <button v-if="!machine.lab_terminals" type="button" class="ocf-dropdown-item" data-testid="rename" @click="startRenaming(machine)">
                {{ t('machineHistory.rename') }}
              </button>
              <button v-if="stateOf(machine) === 'stopped'" type="button" class="ocf-dropdown-item" data-testid="review" @click="open(machine.session_id)">
                {{ t('machineHistory.review') }}
              </button>
              <!-- A machine in the learner's browser lives in its run page: no
                   tab, link or embed of its own, and nothing to sync. -->
              <template v-if="stateOf(machine) === 'running' && opensAnywhere(machine)">
                <button type="button" class="ocf-dropdown-item" data-testid="new-window" @click="openWindow(machine.session_id)">
                  {{ t('machineHistory.newWindow') }}
                </button>
                <button type="button" class="ocf-dropdown-item" data-testid="copy-link" @click="copy(terminalWindowUrl(machine.session_id))">
                  {{ t('machineHistory.copyLink') }}
                </button>
                <button type="button" class="ocf-dropdown-item" data-testid="copy-iframe" @click="copy(iframeCode(machine.session_id))">
                  {{ t('machineHistory.copyIframe') }}
                </button>
              </template>
              <button v-if="opensAnywhere(machine)" type="button" class="ocf-dropdown-item" data-testid="sync" @click="syncOne(machine.session_id)">
                {{ t('machineHistory.sync') }}
              </button>
              <button v-if="stateOf(machine) === 'ended'" type="button" class="ocf-dropdown-item" data-testid="hide" @click="hide(machine)">
                {{ t('machineHistory.hide') }}
              </button>
              <!-- Stopped by the plan, its disk may remain. -->
              <button
                v-if="getEffectiveSessionState(machine) === 'revoked'"
                type="button"
                class="ocf-dropdown-item ocf-dropdown-item--danger"
                data-testid="delete-revoked"
                @click="askDelete(machine.session_id)"
              >{{ t('machineHistory.delete') }}</button>
            </DropdownMenu>
          </template>
        </MachineRow>

        <button v-if="foundMachines.length > shownMachines.length" type="button" class="labinux-history-more" @click="shownCount += PAGE_SIZE">
          {{ t('machineHistory.showMore', { n: foundMachines.length - shownMachines.length }) }}
        </button>
      </div>

      <p v-else-if="!loaded" class="labinux-history-loading" aria-busy="true">{{ t('machineHistory.loading') }}</p>
      <EmptyState
        v-else-if="machines.length"
        icon-class="fas fa-server"
        :title="t('machineHistory.noMatchTitle')"
        :description="t('machineHistory.noMatch')"
      />
      <!-- An empty class is not an empty account: nothing to start from here,
           the teacher's own machine would not appear in this list. -->
      <EmptyState
        v-else-if="isGroupMode"
        icon-class="fas fa-users"
        data-testid="empty-group"
        :title="t('machineHistory.emptyClassTitle', { name: groupName })"
        :description="t('machineHistory.emptyClass')"
      />
      <EmptyState
        v-else-if="!error"
        icon-class="fas fa-server"
        data-testid="empty-personal"
        :title="t('machineHistory.emptyTitle')"
        :description="t('machineHistory.empty')"
      />
    </template>

    <SessionDeleteModal :visible="!!pendingDelete" :deleting="deleting" @confirm="confirmDelete" @cancel="cancelDelete" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { Plus } from 'lucide-vue-next'
import DropdownMenu from '../Common/DropdownMenu.vue'
import EmptyState from '../Common/EmptyState.vue'
import LabRunActions from '../Terminal/LabRunActions.vue'
import MachineRow, { type MachineRowState } from '../Terminal/MachineRow.vue'
import SessionDeleteModal from '../Terminal/SessionDeleteModal.vue'
import Button from '../UI/Button.vue'
import ErrorAlert from '../UI/ErrorAlert.vue'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { useGroupMemberNames } from '../../composables/useGroupMemberNames'
import { isPersistent, useMachineDetails, type Machine, type MachineSession } from '../../composables/useMachineDetails'
import { useNotification } from '../../composables/useNotification'
import { useSessionActions } from '../../composables/useSessionActions'
import { labMachineWindowLabel, terminalWindowUrl, TERMINAL_WINDOW_FEATURES } from '../../composables/useTerminalPopout'
import { useTranslations } from '../../composables/useTranslations'
import { useVisiblePolling } from '../../composables/useVisiblePolling'
import { scenarioSessionService, type MyScenarioSession } from '../../services/domain/scenario'
import { terminalService } from '../../services/domain/terminal'
import { describeRun } from '../../services/domain/terminal/runDescriptor'
import { useClassGroupsStore } from '../../stores/classGroups'
import type { Distribution } from '../../types/terminal'
import { extractErrorMessage } from '../../utils/formatters'
import { findLabRun, groupLabRunTerminals, terminalDisplayName, terminalTitle } from '../../utils/labRun'
import { getEffectiveSessionState } from '../../utils/sessionState'

const PAGE_SIZE = 20
const POLL_MS = 30_000

const { t } = useTranslations({
  en: {
    machineHistory: {
      title: 'History',
      start: 'Start a machine',
      search: 'Search by name',
      whose: 'Whose machines',
      mine: 'My machines',
      ofClass: 'Class: {name}',
      manage: 'Manage the list',
      syncAll: 'Sync everything',
      hideEnded: 'Hide the ended ones',
      showHidden: 'Show the hidden ones',
      leaveOutHidden: 'Leave out the hidden ones',
      state: 'State',
      all: 'All',
      running: 'Running',
      stopped: 'Paused',
      ended: 'Ended',
      loading: 'Loading the history…',
      showMore: 'Show more ({n})',
      moreActions: 'More actions for {name}',
      rename: 'Rename',
      newName: 'New name',
      save: 'Save',
      cancel: 'Cancel',
      review: 'See the commands',
      newWindow: 'Open in a new window',
      copyLink: 'Copy the link',
      copyIframe: 'Copy the code to embed it',
      copied: 'Copied.',
      copyFailed: 'The browser refused to copy.',
      sync: 'Sync',
      hide: 'Hide',
      delete: 'Delete',
      openConsole: 'Open the console of {name}',
      readOnly: 'read-only view of your learners\' machines.',
      supervise: 'Supervise live',
      backToMine: 'Back to my machines',
      forbiddenTitle: 'Machines of this class unavailable',
      forbiddenBody: 'You are not a manager of this class. Ask its owner to give you the manager role to see its learners\' machines.',
      emptyTitle: 'No machine yet',
      empty: 'The machines you start will be listed here.',
      emptyClassTitle: 'No machine in {name}',
      emptyClass: 'No learner of this class has started a machine yet.',
      noMatchTitle: 'No machine matches',
      noMatch: 'Change the search or the state.',
      confirmHide: 'Hide this machine from the history?',
      confirmHideTitle: 'Hide the machine',
      confirmHideAll: 'Hide every ended machine ({n}) from the history?',
      confirmHideAllTitle: 'Hide the ended machines',
      synced: 'The list is up to date.',
      syncFailed: 'The sync failed.',
      loadFailed: 'The history could not be loaded.',
      hideFailed: 'The machine could not be hidden.',
      renameFailed: 'The machine could not be renamed.'
    }
  },
  fr: {
    machineHistory: {
      title: 'Historique',
      start: 'Démarrer une machine',
      search: 'Rechercher par nom',
      whose: 'Machines à afficher',
      mine: 'Mes machines',
      ofClass: 'Classe : {name}',
      manage: 'Gérer la liste',
      syncAll: 'Tout synchroniser',
      hideEnded: 'Masquer les terminées',
      showHidden: 'Afficher les masquées',
      leaveOutHidden: 'Ne plus afficher les masquées',
      state: 'État',
      all: 'Toutes',
      running: 'En cours',
      stopped: 'En pause',
      ended: 'Terminées',
      loading: 'Chargement de l\'historique…',
      showMore: 'Voir plus ({n})',
      moreActions: 'Autres actions pour {name}',
      rename: 'Renommer',
      newName: 'Nouveau nom',
      save: 'Enregistrer',
      cancel: 'Annuler',
      review: 'Voir les commandes',
      newWindow: 'Ouvrir dans une nouvelle fenêtre',
      copyLink: 'Copier le lien',
      copyIframe: 'Copier le code d\'intégration',
      copied: 'Copié.',
      copyFailed: 'Le navigateur a refusé la copie.',
      sync: 'Synchroniser',
      hide: 'Masquer',
      delete: 'Supprimer',
      openConsole: 'Ouvrir la console de {name}',
      readOnly: 'les machines de vos apprenants, en lecture seule.',
      supervise: 'Superviser en direct',
      backToMine: 'Revenir à mes machines',
      forbiddenTitle: 'Machines de cette classe indisponibles',
      forbiddenBody: 'Vous n\'êtes pas responsable de cette classe. Demandez à son propriétaire de vous donner le rôle de responsable pour voir les machines de ses apprenants.',
      emptyTitle: 'Aucune machine pour le moment',
      empty: 'Les machines que vous démarrez apparaîtront ici.',
      emptyClassTitle: 'Aucune machine dans {name}',
      emptyClass: 'Aucun apprenant de cette classe n\'a encore démarré de machine.',
      noMatchTitle: 'Aucune machine ne correspond',
      noMatch: 'Changez la recherche ou l\'état.',
      confirmHide: 'Masquer cette machine de l\'historique ?',
      confirmHideTitle: 'Masquer la machine',
      confirmHideAll: 'Masquer toutes les machines terminées ({n}) de l\'historique ?',
      confirmHideAllTitle: 'Masquer les machines terminées',
      synced: 'La liste est à jour.',
      syncFailed: 'La synchronisation a échoué.',
      loadFailed: 'L\'historique n\'a pas pu être chargé.',
      hideFailed: 'La machine n\'a pas pu être masquée.',
      renameFailed: 'La machine n\'a pas pu être renommée.'
    }
  }
})

const router = useRouter()
const { showConfirm, showError, showSuccess } = useNotification()
const { fullDetails } = useMachineDetails()
const groupStore = useClassGroupsStore()
const { loadRoster, nameFor } = useGroupMemberNames()
const canFilterByGroups = computed(() => useFeatureFlags().isEnabled('class_groups'))

// --- The list ---

const sessions = ref<MachineSession[]>([])
// The caller's lab runs, joined to the list's lab entries.
const labRuns = ref<MyScenarioSession[]>([])
const distributions = ref<Distribution[]>([])
const loaded = ref(false)
const error = ref('')
const showHidden = ref(false)

// A class shows its members' machines instead of the caller's own: the request,
// the learners' names and the absence of actions all read this.
const groupId = ref('')
const isGroupMode = computed(() => canFilterByGroups.value && !!groupId.value)
const groupName = computed(() => {
  const group = groupStore.entities.find((g: any) => g.id === groupId.value)
  return group?.display_name || group?.name || ''
})
// The caller manages no such group. Not an `error`: retrying changes nothing.
const groupAccessDenied = ref(false)

// Bumped on every load, so a slow answer for a class the reader has left
// cannot replace the list of the one they are on.
let sessionsRequest = 0

async function loadSessions() {
  const request = ++sessionsRequest
  try {
    const [{ data }, runs] = await Promise.all([
      axios.get<MachineSession[]>('/terminals/user-sessions', {
        params: { ...(showHidden.value && { include_hidden: true }), ...(isGroupMode.value && { group_id: groupId.value }) }
      }),
      // A class's runs are not the caller's. Without its run, a lab's entry still works.
      isGroupMode.value ? [] : scenarioSessionService.getMyScenarioSessions().catch(() => [])
    ])
    if (request !== sessionsRequest) return
    sessions.value = data || []
    labRuns.value = runs
    error.value = ''
  } catch (err: any) {
    if (request !== sessionsRequest) return
    if (isGroupMode.value && err.response?.status === 403) {
      groupAccessDenied.value = true
    } else {
      error.value = err.response?.data?.error_message || t('machineHistory.loadFailed')
    }
  }
  loaded.value = true
}

watch(showHidden, loadSessions)
// The names load beside the list, not before: they are decoration.
watch(groupId, () => {
  sessions.value = []
  loaded.value = false
  groupAccessDenied.value = false
  loadRoster(groupId.value || null)
  loadSessions()
})

const ACTIVE_FIRST: Record<MachineRowState, number> = { preparing: 0, running: 0, stopped: 0, ended: 1 }

function stateOf(machine: MachineSession): MachineRowState {
  const effective = getEffectiveSessionState(machine)
  return effective === 'running' || effective === 'stopped' ? effective : 'ended'
}

const startedAt = (machine: Machine) => new Date(machine.created_at ?? 0).getTime()
const machines = computed<Machine[]>(() => groupLabRunTerminals(sessions.value)
  .sort((a, b) => ACTIVE_FIRST[stateOf(a)] - ACTIVE_FIRST[stateOf(b)] || startedAt(b) - startedAt(a)))

function detailsOf(machine: Machine): string {
  const details = fullDetails(machine, distributions.value)
  return isGroupMode.value ? `${nameFor(machine.user_id ?? '')} · ${details}` : details
}

// --- Finding a machine ---

type StateFilter = 'all' | 'running' | 'stopped' | 'ended'
const search = ref('')
const state = ref<StateFilter>('all')
const shownCount = ref(PAGE_SIZE)
watch([search, state, groupId], () => { shownCount.value = PAGE_SIZE })

const namedMachines = computed(() => {
  const searched = search.value.trim().toLowerCase()
  return machines.value.filter(machine => terminalDisplayName(machine).toLowerCase().includes(searched) ||
    (isGroupMode.value && nameFor(machine.user_id ?? '').toLowerCase().includes(searched)))
})
const inState = (filter: StateFilter) => namedMachines.value.filter(machine => filter === 'all' || stateOf(machine) === filter)
const countOf = (filter: StateFilter) => inState(filter).length
const stateOptions = computed(() => (['all', 'running', 'stopped', 'ended'] as const).map(value => ({
  value, label: t(`machineHistory.${value}`), count: countOf(value)
})))
const foundMachines = computed(() => inState(state.value))
const shownMachines = computed(() => foundMachines.value.slice(0, shownCount.value))

// --- Acting on one ---

const { transitioning, pendingDelete, deleting, stop, resume, askDelete, cancelDelete, confirmDelete } = useSessionActions({
  reload: loadSessions,
  organizationOf: id => sessions.value.find(session => session.session_id === id)?.organization_id
})

// A console behind ocf-core's proxy opens in any tab, and can be shared and
// synced; one in its run's page lives there only.
const opensAnywhere = (machine: MachineSession) => describeRun(machine.session_id, machine).console.kind === 'proxied'

function open(sessionId: string) {
  router.push({ name: 'TerminalSessionView', params: { sessionId } })
}

function openWindow(sessionId: string, label?: string) {
  window.open(terminalWindowUrl(sessionId, false, label), '_blank', TERMINAL_WINDOW_FEATURES)
}

// The window is named after the machine: every machine of the lab would otherwise look the same.
function openLabConsole(terminal: MachineSession) {
  openWindow(terminal.session_id, labMachineWindowLabel(terminal.lab_machine!, terminalTitle(terminal)))
}

const iframeCode = (sessionId: string) =>
  `<iframe src="${terminalWindowUrl(sessionId)}" width="100%" height="600" frameborder="0" title="Terminal Labinux"></iframe>`

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    showSuccess(t('machineHistory.copied'))
  } catch {
    showError(t('machineHistory.copyFailed'))
  }
}

const renamedId = ref('')
const newName = ref('')
const savingName = ref(false)
const vFocus = { mounted: (input: HTMLElement) => input.focus() }

function startRenaming(machine: Machine) {
  renamedId.value = machine.id ?? ''
  newName.value = machine.name ?? ''
}

async function saveName(machine: Machine) {
  savingName.value = true
  try {
    await axios.patch(`/terminals/${machine.id}`, { name: newName.value.trim() })
    renamedId.value = ''
    await loadSessions()
  } catch (err) {
    showError(extractErrorMessage(err, t('machineHistory.renameFailed')))
  } finally {
    savingName.value = false
  }
}

// --- Keeping the list true and short ---

const isSyncing = ref(false)

async function syncAll() {
  isSyncing.value = true
  try {
    const { data } = await axios.post('/terminals/sync-all')
    await loadSessions()
    if (data?.errors?.length) showError(data.errors.join('\n'), t('machineHistory.syncFailed'))
    else showSuccess(t('machineHistory.synced'))
  } catch (err) {
    showError(extractErrorMessage(err, t('machineHistory.syncFailed')))
  } finally {
    isSyncing.value = false
  }
}

async function syncOne(sessionId: string) {
  try {
    await axios.post(`/terminals/${sessionId}/sync`)
    await loadSessions()
  } catch (err) {
    showError(extractErrorMessage(err, t('machineHistory.syncFailed')))
  }
}

async function hideMachines(hidden: Machine[]) {
  try {
    // Every terminal of a lab run: hiding the first alone would bring the next one up.
    await Promise.all(hidden.flatMap(machine => machine.lab_terminals ?? [machine]).map(({ id }) => axios.post(`/terminals/${id}/hide`)))
  } catch (err) {
    showError(extractErrorMessage(err, t('machineHistory.hideFailed')))
  }
  await loadSessions()
}

async function hide(machine: Machine) {
  if (await showConfirm(t('machineHistory.confirmHide'), t('machineHistory.confirmHideTitle'))) await hideMachines([machine])
}

async function hideAllEnded() {
  const ended = inState('ended')
  if (await showConfirm(t('machineHistory.confirmHideAll', { n: ended.length }), t('machineHistory.confirmHideAllTitle'))) await hideMachines(ended)
}

// ocf-core may still hold as running a machine whose time is over.
async function syncExpired() {
  const expired = sessions.value.filter(({ state: stored, expires_at: end }) => stored === 'running' && end && new Date(end).getTime() <= Date.now())
  await Promise.allSettled(expired.map(({ session_id: id }) => axios.post(`/terminals/${id}/sync`)))
}

useVisiblePolling(async () => {
  // A refused class stays refused until another is chosen.
  if (groupAccessDenied.value) return
  // The sync is the caller's own: not for a class's machines.
  if (!isGroupMode.value) await syncExpired()
  await loadSessions()
}, POLL_MS)

onMounted(() => {
  loadSessions()
  terminalService.getDistributions().then(list => { distributions.value = list }).catch(() => undefined)
  if (canFilterByGroups.value) groupStore.loadEntities()
})
</script>

<style scoped>
.labinux-history {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: var(--spacing-lg) var(--spacing-sm) var(--spacing-2xl);
}

.labinux-history-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm) var(--spacing-lg);
}

.labinux-history-header h1 {
  margin: 0;
  font-size: var(--font-size-2xl);
  color: var(--color-text-primary);
}

.labinux-history-tools {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
}

.labinux-history-tools .form-control {
  flex: 1 1 200px;
  width: auto;
  min-width: 0;
  max-width: none;
  min-height: 44px;
}

.labinux-history-tools select.form-control {
  flex: 0 1 260px;
}

.labinux-history-tools :deep(.btn) {
  min-height: 44px;
}

.labinux-history-list {
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
}

.labinux-history-consoles {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
  margin-top: var(--spacing-xs);
}

.labinux-history-consoles button {
  min-height: 32px;
  padding: 0 10px;
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-pill);
  background: none;
  font-size: var(--font-size-sm);
  color: var(--color-link);
  cursor: pointer;
}

.labinux-history-consoles button:disabled {
  color: var(--color-text-muted);
  cursor: not-allowed;
}

.labinux-history-rename {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm);
}

.labinux-history-rename .form-control {
  flex: 1 1 160px;
  width: auto;
}

.labinux-history-more {
  width: 100%;
  min-height: 44px;
  border: 0;
  border-top: var(--border-width-thin) solid var(--color-border-light);
  background: none;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-link);
  cursor: pointer;
}

.labinux-history-loading {
  margin: 0;
  color: var(--color-text-muted);
}

.labinux-history-notice {
  padding: var(--spacing-md);
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
}

.labinux-history-notice h2 {
  margin: 0 0 var(--spacing-sm);
  font-size: var(--font-size-lg);
}

.labinux-history-notice.is-inline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
}

.labinux-history-notice.is-inline p {
  margin: 0;
}

@media (max-width: 768px) {
  .labinux-history-tools select.form-control {
    flex-basis: 100%;
  }

  .labinux-history {
    gap: 12px;
    padding: var(--spacing-md) 0;
  }

  .labinux-history-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: none;
    border: 0;
  }
}
</style>
