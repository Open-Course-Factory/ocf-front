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
      <div v-if="starting" class="labinux-running-row" data-testid="starting-machine">
        <span class="labinux-running-state is-preparing" role="status">{{ t('runningMachines.preparing') }}</span>
        <span class="labinux-running-text">
          <strong>{{ starting.name }}</strong>
          <small>{{ [starting.system, starting.size.toUpperCase()].filter(Boolean).join(' · ') }}</small>
        </span>
      </div>

      <div v-for="machine in shownMachines" :key="machine.session_id" class="labinux-running-row" :data-testid="`machine-${machine.session_id}`">
        <span class="labinux-running-state" :class="`is-${stateOf(machine)}`">{{ stateLabel(machine) }}</span>
        <span class="labinux-running-text">
          <strong>{{ terminalDisplayName(machine) }}</strong>
          <small>{{ details(machine) }}</small>
        </span>
        <span class="labinux-running-actions">
          <LabRunActions v-if="machine.lab_terminals" :terminals="machine.lab_terminals" :run="findLabRun(labRuns, machine)" @stopped="reloadAfterChange" />
          <template v-else>
            <Button
              v-if="stateOf(machine) === 'stopped'"
              variant="outline-primary"
              :loading="!!transitioning[machine.session_id]"
              :data-testid="`resume-${machine.session_id}`"
              @click="resume(machine.session_id)"
            >{{ t('runningMachines.resume') }}</Button>
            <Button
              v-else
              variant="primary"
              :disabled="stateOf(machine) === 'preparing'"
              :data-testid="`open-${machine.session_id}`"
              @click="open(machine.session_id)"
            >{{ t('runningMachines.open') }}</Button>
            <button
              v-if="stateOf(machine) === 'running' && machine.persistence_mode === 'persistent'"
              type="button"
              class="labinux-running-text-action"
              :disabled="!!transitioning[machine.session_id]"
              :data-testid="`pause-${machine.session_id}`"
              @click="stop(machine.session_id)"
            >{{ t('runningMachines.pause') }}</button>
            <button
              type="button"
              class="labinux-running-text-action is-danger"
              :disabled="!!transitioning[machine.session_id]"
              :data-testid="`delete-${machine.session_id}`"
              @click="askDelete(machine.session_id)"
            >{{ t('runningMachines.delete') }}</button>
          </template>
        </span>
      </div>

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
import Button from '../UI/Button.vue'
import ErrorAlert from '../UI/ErrorAlert.vue'
import LabRunActions from './LabRunActions.vue'
import SessionDeleteModal from './SessionDeleteModal.vue'
import { useFormatters } from '../../composables/useFormatters'
import { useSessionActions } from '../../composables/useSessionActions'
import { useTranslations } from '../../composables/useTranslations'
import { useVisiblePolling } from '../../composables/useVisiblePolling'
import { scenarioSessionService, type MyScenarioSession } from '../../services/domain/scenario'
import type { Distribution, StartingMachine } from '../../types/terminal'
import { formatClock } from '../../utils/formatClock'
import { sizeSummary } from '../../utils/labNetwork'
import { findLabRun, groupLabRunTerminals, terminalDisplayName } from '../../utils/labRun'
import { getEffectiveSessionState } from '../../utils/sessionState'

interface MachineSession {
  session_id: string
  name?: string
  state?: string
  expires_at?: string
  created_at?: string
  instance_type?: string
  machine_size?: string
  persistence_mode?: string
  organization_id?: string
  lab_run_id?: string
  lab_machine?: string
  lab_title?: string
}
type Machine = MachineSession & { lab_terminals?: MachineSession[] }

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
      running: 'Running',
      paused: 'Paused',
      preparing: 'Preparing',
      preparingSince: 'Preparing ({clock})',
      open: 'Open',
      resume: 'Resume',
      pause: 'Pause',
      delete: 'Delete',
      until: 'until {date}',
      workKept: 'work kept',
      machineCount: '{n} machines',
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
      running: 'En cours',
      paused: 'En pause',
      preparing: 'Préparation',
      preparingSince: 'Préparation ({clock})',
      open: 'Ouvrir',
      resume: 'Reprendre',
      pause: 'Mettre en pause',
      delete: 'Supprimer',
      until: 'jusqu\'au {date}',
      workKept: 'travail conservé',
      machineCount: '{n} machines',
      empty: 'Aucune machine en cours. Choisissez-en une à démarrer.',
      loading: 'Chargement de vos machines…',
      showMore: 'Voir les autres machines ({n})',
      showLess: 'Réduire la liste',
      loadError: 'Vos machines n\'ont pas pu être chargées.'
    }
  }
})
const { formatDateTime } = useFormatters()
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

function stateOf(machine: Machine): 'running' | 'stopped' | 'preparing' {
  if (machine.session_id in props.preparing) return 'preparing'
  return getEffectiveSessionState(machine) === 'stopped' ? 'stopped' : 'running'
}

function stateLabel(machine: Machine): string {
  const state = stateOf(machine)
  if (state === 'preparing') return t('runningMachines.preparingSince', { clock: formatClock(props.preparing[machine.session_id] * 1000) })
  return state === 'stopped' ? t('runningMachines.paused') : t('runningMachines.running')
}

// What tells two machines apart: the system (or how many machines the lab has),
// the size, and when it ends.
function details(machine: Machine): string {
  const system = machine.lab_terminals
    ? t('runningMachines.machineCount', { n: machine.lab_terminals.length })
    : props.distributions.find(d => d.prefix === machine.instance_type)?.name ?? machine.instance_type
  const size = machine.lab_terminals
    ? sizeSummary(machine.lab_terminals.map(terminal => terminal.machine_size))
    : machine.machine_size?.toUpperCase()
  const end = stateOf(machine) === 'stopped'
    ? t('runningMachines.workKept')
    : machine.expires_at && t('runningMachines.until', { date: formatDateTime(machine.expires_at) })
  return [system, size, end].filter(Boolean).join(' · ')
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

.labinux-running-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm) var(--spacing-md);
  min-height: 68px;
  padding: 12px var(--spacing-md);
}

.labinux-running-row + .labinux-running-row {
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.labinux-running-state {
  flex: 0 0 160px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.labinux-running-state::before {
  content: '';
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: var(--spacing-sm);
  border-radius: 50%;
  background: currentcolor;
}

.labinux-running-state.is-running {
  color: var(--color-success-text);
}

.labinux-running-state.is-preparing {
  color: var(--color-warning-text);
}

.labinux-running-text {
  flex: 1 1 220px;
  min-width: 0;
}

.labinux-running-text strong {
  display: block;
  overflow-wrap: anywhere;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-running-text small {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.labinux-running-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.labinux-running-text-action {
  min-height: 44px;
  padding: 0 12px;
  white-space: nowrap;
  border: 0;
  background: none;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  cursor: pointer;
}

.labinux-running-text-action.is-danger {
  color: var(--color-danger-text);
}

.labinux-running-text-action:hover:not(:disabled) {
  text-decoration: underline;
}

.labinux-running-text-action:disabled {
  opacity: 0.5;
  cursor: not-allowed;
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

/* On a small screen each machine is a card, its main action the widest. */
@media (max-width: 768px) {
  .labinux-running-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: none;
    border: 0;
  }

  .labinux-running-row,
  .labinux-running-row + .labinux-running-row {
    flex-direction: column;
    align-items: stretch;
    background: var(--color-bg-primary);
    border: var(--border-width-thin) solid var(--color-border-light);
    border-radius: var(--border-radius-lg);
  }

  .labinux-running-state,
  .labinux-running-text {
    flex: none;
  }

  .labinux-running-actions :deep(.btn) {
    flex: 1;
    min-height: 44px;
  }
}
</style>
