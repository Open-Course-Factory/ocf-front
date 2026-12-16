<!--
  The caller's machines that are up or paused, with what one does most: open,
  resume, pause, delete. Everything else (links to share, hidden and deleted
  sessions, a class's sessions) is on the history page.
-->
<template>
  <section class="labinux-running" :aria-label="t('runningMachines.title')">
    <div class="labinux-running-head">
      <h2>{{ t('runningMachines.title') }}</h2>
      <router-link :to="{ name: 'TerminalSessions' }">{{ t('runningMachines.history') }}</router-link>
    </div>

    <ErrorAlert :message="error" @dismiss="reload" />

    <div class="labinux-running-list">
      <MachineRow
        v-if="starting"
        session-id="starting"
        state="preparing"
        :title="starting.name"
        :details="[starting.system, starting.size.toUpperCase()].filter(Boolean).join(' · ')"
        readonly
        role="status"
        data-testid="starting-machine"
      />
      <MachineRow
        v-for="machine in shownMachines"
        :key="machine.session_id"
        :session-id="machine.session_id"
        :state="stateOf(machine)"
        :title="terminalDisplayName(machine)"
        :details="details(machine, distributions)"
        :persistent="isPersistent(machine)"
        :busy="!!transitioning[machine.session_id]"
        :preparing-seconds="preparing[machine.session_id]"
        @open="open(machine.session_id)"
        @resume="resume(machine.session_id)"
        @pause="stop(machine.session_id)"
        @delete="askDelete(machine.session_id)"
      >
        <template v-if="machine.lab_terminals" #actions>
          <LabRunActions :terminals="machine.lab_terminals" :run="findLabRun(labRuns, machine)" @stopped="reloadAfterChange" />
        </template>
      </MachineRow>

      <p v-if="loaded && !starting && !machines.length" class="labinux-running-empty">{{ t('runningMachines.empty') }}</p>
      <p v-else-if="!loaded" class="labinux-running-empty" aria-busy="true">{{ t('runningMachines.loading') }}</p>

      <button v-if="machines.length > SHOWN_FIRST" type="button" class="labinux-running-more" :aria-expanded="showAll" @click="showAll = !showAll">
        {{ showAll ? t('runningMachines.showLess') : t('runningMachines.showMore', { n: machines.length - SHOWN_FIRST }) }}
      </button>
    </div>

    <SessionDeleteModal :visible="!!pendingDelete" :deleting="deleting" @confirm="confirmDelete" @cancel="cancelDelete" />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import ErrorAlert from '../UI/ErrorAlert.vue'
import LabRunActions from './LabRunActions.vue'
import MachineRow, { type MachineRowState } from './MachineRow.vue'
import SessionDeleteModal from './SessionDeleteModal.vue'
import { isPersistent, useMachineDetails, type Machine, type MachineSession } from '../../composables/useMachineDetails'
import { useSessionActions } from '../../composables/useSessionActions'
import { useTranslations } from '../../composables/useTranslations'
import { useVisiblePolling } from '../../composables/useVisiblePolling'
import { scenarioSessionService, type MyScenarioSession } from '../../services/domain/scenario'
import type { Distribution, StartingMachine } from '../../types/terminal'
import { findLabRun, groupLabRunTerminals, terminalDisplayName } from '../../utils/labRun'
import { getEffectiveSessionState } from '../../utils/sessionState'

const props = defineProps<{
  /** The machine whose start was asked for and not answered yet. */
  starting: StartingMachine | null
  /** How long each machine's setup has run, in seconds, by session id. */
  preparing: Record<string, number>
  distributions: Distribution[]
}>()
/** A machine was paused, resumed or deleted here: what is left to start changed. */
const emit = defineEmits<{ changed: [] }>()

const SHOWN_FIRST = 3
const POLL_MS = 30_000

const { t } = useTranslations({
  en: {
    runningMachines: {
      title: 'Running and paused',
      history: 'Full history',
      empty: 'No machine running. Choose one to start.',
      loading: 'Loading your machines…',
      showMore: 'Show the other machines ({n})',
      showLess: 'Show fewer',
      loadError: 'Your machines could not be loaded.'
    }
  },
  fr: {
    runningMachines: {
      title: 'En cours et en pause',
      history: 'Tout l\'historique',
      empty: 'Aucune machine en cours. Choisissez-en une à démarrer.',
      loading: 'Chargement de vos machines…',
      showMore: 'Voir les autres machines ({n})',
      showLess: 'Réduire la liste',
      loadError: 'Vos machines n\'ont pas pu être chargées.'
    }
  }
})
const { details } = useMachineDetails()
const router = useRouter()

const sessions = ref<MachineSession[]>([])
const labRuns = ref<MyScenarioSession[]>([])
const loaded = ref(false)
const error = ref('')
const showAll = ref(false)

const machines = computed<Machine[]>(() => groupLabRunTerminals(sessions.value)
  .filter(session => ['running', 'stopped'].includes(getEffectiveSessionState(session)))
  .sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime()))
const shownMachines = computed(() => showAll.value ? machines.value : machines.value.slice(0, SHOWN_FIRST))

async function reload() {
  error.value = ''
  try {
    const { data } = await axios.get<MachineSession[]>('/terminals/user-sessions')
    sessions.value = data || []
    if (sessions.value.some(session => session.lab_run_id)) {
      // Only names the lab's main machine: its actions work without it.
      labRuns.value = await scenarioSessionService.getMyScenarioSessions().catch(() => [])
    }
  } catch (err: any) {
    error.value = err.response?.data?.error_message || t('runningMachines.loadError')
  } finally {
    loaded.value = true
  }
}

async function reloadAfterChange() {
  await reload()
  emit('changed')
}

const { transitioning, pendingDelete, deleting, stop, resume, askDelete, cancelDelete, confirmDelete } = useSessionActions({
  reload: reloadAfterChange,
  organizationOf: id => sessions.value.find(session => session.session_id === id)?.organization_id
})

function stateOf(machine: Machine): MachineRowState {
  if (machine.session_id in props.preparing) return 'preparing'
  return getEffectiveSessionState(machine) === 'stopped' ? 'stopped' : 'running'
}

function open(sessionId: string) {
  router.push({ name: 'TerminalSessionView', params: { sessionId } })
}

onMounted(reload)
useVisiblePolling(reload, POLL_MS)

defineExpose({ reload, count: computed(() => machines.value.length) })
</script>

<style scoped>
.labinux-running {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.labinux-running-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--spacing-md);
}

.labinux-running-head h2 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-running-head a {
  font-size: var(--font-size-control);
  color: var(--color-link);
}

.labinux-running-list {
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
}

.labinux-running-empty {
  margin: 0;
  padding: 20px var(--spacing-md);
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.labinux-running-more {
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

/* On a small screen each machine is its own card. */
@media (max-width: 768px) {
  .labinux-running-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: none;
    border: 0;
  }
}
</style>
