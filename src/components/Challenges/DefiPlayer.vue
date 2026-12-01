<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A guest's run of a public challenge: the machine in this tab, its console,
 * and the lab's steps. Unlike TerminalSessionView it knows no account: every
 * call goes to the run's own routes, which take the guest token (guestRun.ts).
 */
-->

<template>
  <div class="ocf-defi-player">
    <div class="ocf-defi-console">
      <!-- Mounted once the run names its terminal: the viewer opens its console by that name. -->
      <TerminalViewer
        v-if="consoleInfo"
        ref="viewerRef"
        :session-info="consoleInfo"
        machine="local"
        :auto-connect="info?.status === 'active'"
        use-settings-card
        :title="machineName"
        :icon="Terminal"
        :full-height="false"
        :show-session-line="false"
        @session-expired="emit('ended', 'expired')"
      >
        <template #overlay>
          <DefiBootOverlay v-if="booting" :phase="info?.provisioning_phase" />
        </template>
      </TerminalViewer>
      <!-- Before the run names its terminal: the same card, starting. -->
      <LabCard v-else class="ocf-defi-console-card" :title="machineName" :icon="Terminal" label="Terminal">
        <template #header>
          <span class="ocf-defi-starting"><span class="ocf-defi-starting-dot" aria-hidden="true"></span>{{ t('defiPlayer.starting') }}</span>
        </template>
        <div class="ocf-defi-console-box">
          <DefiBootOverlay v-if="booting" :phase="info?.provisioning_phase" />
        </div>
      </LabCard>
    </div>
    <div class="ocf-defi-grip" aria-hidden="true"></div>
    <!-- Mounted with the run: while its setup runs the panel shows the step's
         shape, then the step. Gone once the lab is completed: the page's
         result replaces it. -->
    <ScenarioPanel
      v-if="info && !completing"
      class="ocf-defi-panel"
      :scenario-session-id="run.run"
      :is-active="true"
      :session-status="info.status"
      audience="public"
      :collapsible="false"
      @session-completed="completing = true; readInfo()"
      @paste-command="viewerRef?.pasteText($event)"
    >
      <template #banner>
        <Billboard class="ocf-defi-billboard">
          <p class="ocf-billboard-title">{{ headline }} <span class="ocf-billboard-accent">{{ t('defiPlayer.minutes', { minutes }) }}</span></p>
          <p class="ocf-billboard-text">{{ hook }}</p>
        </Billboard>
      </template>
    </ScenarioPanel>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { Terminal } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { scenarioSessionService, type ScenarioSessionInfo } from '../../services/domain/scenario'
import { setConsoleUser, setMachineRun, startLocalAgent, stopMachineOf, type AgentEnd } from '../../services/domain/terminal/localMachine'
import { localMachineUnavailable, type LocalMachineUnavailable } from '../../services/domain/terminal/localMachineFit'
import type { GuestRun } from '../../services/auth/guestRun'
import TerminalViewer from '../Terminal/TerminalViewer.vue'
import ScenarioPanel from '../Terminal/ScenarioPanel.vue'
import Billboard from '../UI/Billboard.vue'
import LabCard from '../Lab/LabCard.vue'
import DefiBootOverlay from './DefiBootOverlay.vue'

const props = defineProps<{ run: GuestRun; title: string; hook: string; minutes: number }>()

const emit = defineEmits<{
  // The run's time starts (its console opened): the page's clock counts from here.
  ready: [readyAt: string]
  completed: [info: ScenarioSessionInfo]
  // Why the run cannot go on: its time is up, its setup failed, or the
  // machine stopped (AgentEnd says how).
  ended: [why: 'expired' | 'setup_failed' | AgentEnd]
  refused: [why: LocalMachineUnavailable]
}>()

const { t } = useTranslations({
  en: {
    defiPlayer: {
      starting: 'Starting…',
      machine: 'Your machine',
      minutes: '{minutes} minutes.'
    }
  },
  fr: {
    defiPlayer: {
      starting: 'Démarrage…',
      machine: 'Votre machine',
      minutes: '{minutes} minutes.'
    }
  }
})

const viewerRef = ref<InstanceType<typeof TerminalViewer> | null>(null)
const info = ref<ScenarioSessionInfo | null>(null)
const completing = ref(false)
const terminal = computed(() => info.value?.terminal_session_id ?? '')
const consoleInfo = computed(() => terminal.value
  ? { session_id: terminal.value, state: 'running', expires_at: props.run.expiresAt }
  : null)

// The billboard's headline is a sentence: the title, closed by a full stop.
const headline = computed(() => /[.!?…]$/.test(props.title) ? props.title : `${props.title}.`)

// The card says the machine's name, as its prompt does, once ocf-core gives it.
const machineName = computed(() => info.value?.hostname || t('defiPlayer.machine'))

// The machine boots until the run is active: its console is not the visitor's yet.
const booting = computed(() => info.value?.status !== 'active')

const POLL_MS = 2000
let poll: ReturnType<typeof setTimeout> | null = null
let agent: { stop(): void } | null = null
let over = false

// Reads the run until it is ready (setup done, console opened: ready_at), and
// once more when the panel says it is completed, for its time.
async function readInfo() {
  poll = null
  if (over) return
  try {
    info.value = await scenarioSessionService.getSessionInfo(props.run.run)
  } catch {
    // A refused token (401) is the page's to show (guestRunExpired); anything else is retried.
  }
  const run = info.value
  if (run?.ready_at) emit('ready', run.ready_at)
  if (run?.status === 'completed') return finish(() => emit('completed', run))
  if (run?.status === 'setup_failed') return finish(() => emit('ended', 'setup_failed'))
  if (run?.terminal_session_id && !agent) {
    const unavailable = localMachineUnavailable(run.machine_memory_mib)
    if (unavailable) return finish(() => emit('refused', unavailable))
    await bootMachine(run)
  }
  if (completing.value || run?.status !== 'active' || !run.ready_at) poll = setTimeout(readInfo, POLL_MS)
}

async function bootMachine(run: ScenarioSessionInfo) {
  const term = run.terminal_session_id!
  setConsoleUser(term, run.session_user)
  // A challenge shows the console, whatever apps its lab offers.
  await setMachineRun(term, { apps: null, memoryMiB: run.machine_memory_mib, cpus: run.machine_cpus, boot: run.machine_boot })
  agent = startLocalAgent(props.run.run, term, props.run.token, onAgentEnd)
}

// ocf-core ending the agent may be the run completing or expiring: read it.
function onAgentEnd(why: AgentEnd) {
  agent = null
  if (why === 'ended') readInfo().then(() => { if (!over) finish(() => emit('ended', 'expired')) })
  else finish(() => emit('ended', why))
}

function finish(report: () => void) {
  over = true
  if (poll) clearTimeout(poll)
  report()
}

onMounted(readInfo)

onBeforeUnmount(() => {
  over = true
  if (poll) clearTimeout(poll)
  agent?.stop()
  // Whatever ended the player (result, early end, a page left), its machine
  // serves no one any more: freed here rather than left to ocf-core's close,
  // which arrives after the agent above stopped listening.
  stopMachineOf(terminal.value)
})
</script>

<style scoped>
/* The terminal card beside the lab panel, as the board: 16 px around, a
   16 px gutter with its grip, the panel 420 px wide at most 600. */
.ocf-defi-player {
  flex: 1 0 0;
  display: flex;
  min-height: 560px;
}

.ocf-defi-console {
  position: relative;
  flex: 999 1 560px;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.ocf-defi-console > .ocf-lab-card {
  flex: 1 1 0;
}

.ocf-defi-starting {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.ocf-defi-starting-dot {
  width: 10px;
  height: 10px;
  border-radius: var(--border-radius-full);
  background: var(--color-border-medium);
}

.ocf-defi-console-box {
  position: relative;
  flex: 1 1 auto;
  border-radius: var(--border-radius-md);
  background: var(--terminal-bg);
}

.ocf-defi-grip {
  flex: 0 0 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ocf-defi-grip::before {
  content: '';
  width: 3px;
  height: 40px;
  border-radius: 2px;
  background: var(--color-border-medium);
}

.ocf-defi-player > .ocf-defi-panel {
  flex: 1 1 420px;
  width: auto;
  min-width: 0;
  max-width: 600px;
}

.ocf-defi-billboard {
  padding: 22px 22px 20px;
  flex-shrink: 0;
}

/* A phone has no room for both side by side, and below 480 px the panel's
   shared styles lay it over the console, which the lab page folds away but
   this page cannot (collapsible=false). So the console sits on top and the
   steps follow it in the page. */
@media (max-width: 768px) {
  .ocf-defi-player {
    flex-direction: column;
  }

  .ocf-defi-console {
    flex: 0 0 auto;
    height: 60vh;
    min-height: 320px;
  }

  .ocf-defi-grip {
    display: none;
  }

  .ocf-defi-player > .ocf-defi-panel {
    position: static;
    flex: 0 0 auto;
    max-width: none;
    margin-top: 16px;
  }
}
</style>
