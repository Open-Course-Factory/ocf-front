<!--
  A run on screen: its machines (one console, or a lab's with its drawing and
  its equipment), its instructions beside them, and what is said over the
  machines while the run is prepared, paused or over here. Whoever plays it,
  an account or a visitor: the page says what differs by its settings.
-->
<template>
  <div
    class="terminal-session-layout"
    :class="{ resizing: isPanelResizing, 'quiz-wide': quizWide, 'quiz-terminal-open': quizWide && quizTerminalOpen, 'ocf-no-machine': consoleHidden }"
  >
    <!-- On a quiz step the quiz takes the main area (ScenarioPanel draws it
         into #ocf-quiz-main) and the console docks under it, folded to a
         bar. Only CSS folds it, so the shell stays connected. -->
    <div class="terminal-main-area">
      <div id="ocf-quiz-main" class="ocf-quiz-main"></div>
      <button
        v-if="quizWide && !run.machineHidden"
        type="button"
        class="ocf-quiz-terminal-bar"
        data-testid="quiz-terminal-bar"
        :aria-expanded="quizTerminalOpen"
        :title="quizTerminalOpen ? t('runWorkspace.hideTerminal') : t('runWorkspace.openTerminal')"
        @click="quizTerminal = !quizTerminalOpen"
      >
        <span class="ocf-quiz-terminal-icon"><SquareTerminal :size="18" aria-hidden="true" /></span>
        <span class="ocf-quiz-terminal-name">{{ run.info?.hostname ? `Terminal ${run.info.hostname}` : 'Terminal' }}</span>
        <span class="ocf-quiz-terminal-status" :class="{ 'ocf-quiz-terminal-status--on': quizConsoleConnected }">
          <span class="ocf-quiz-terminal-dot"></span>{{ quizConsoleConnected ? t('runWorkspace.connected') : t('runWorkspace.notConnected') }}
        </span>
        <component :is="quizTerminalOpen ? ChevronDown : ChevronUp" :size="16" aria-hidden="true" />
      </button>
      <!-- A lab run of several machines: this console under its machine's tab,
           beside the run's network. Any other run: the console alone, as ever. -->
      <component
        :is="run.lab ? LabRunWorkspace : PassThrough"
        :ref="(el: unknown) => labWorkspaceRef = run.lab ? el as LabWorkspaceConsoles : null"
        v-bind="run.lab ? { lab: run.lab, scenarioSessionId: run.id, pageTerminalId: terminal.session_id, sessionInfo: terminal, stepMachine, consoleHeld: run.consoleHeld, covered: consoleOverlaid, labTitle: scenario?.title, capabilities: run.descriptor.capabilities } : {}"
      >
        <TerminalSessionPanel
          ref="consoleRef"
          :session-info="terminal"
          :title="run.lab ? pageMachineName : scenario?.title"
          :window-label="run.lab ? labMachineWindowLabel(pageMachineName, scenario?.title ?? '') : undefined"
          :is-active="isActive"
          :is-recording="isRecording"
          :end-reason="endReason"
          has-scenario
          :scenario-session-id="run.id"
          :scenario-flags-enabled="showsValidatedFlags(scenario)"
          :scenario-crash-traps="scenario?.crash_traps ?? false"
          :show-exposed-ports="run.descriptor.capabilities.exposed_ports && (scenario?.port_exposure_allowed ?? false)"
          :console-route="run.descriptor.console"
          :show-history="run.descriptor.capabilities.command_history"
          :desktop="run.desktop"
          :show-stop-button="controls?.stop"
          :is-stopping="controls?.isStopping"
          :can-stop="!run.isProvisioning"
          :hold-console="run.consoleHeld"
          :show-destroy-button="controls?.destroy"
          :is-destroying="controls?.isDestroying"
          @stop="emit('stop')"
          @destroy="emit('destroy')"
          @recording-detected="emit('recording-detected')"
          @session-warning="level => emit('session-warning', level)"
          @session-expired="emit('session-expired')"
          @session-stopped="emit('session-stopped')"
        >
          <!-- Laid over the console rather than inserted above it, so nothing
               on the page moves; the instructions stay beside it, on the step
               Resume goes back to. -->
          <!-- What became of a machine in this browser: open in another tab,
               unable to boot, dead. First: nothing else can be done here. -->
          <template v-if="endedBanner" #console-overlay>
            <EndStateBanner :config="endedBanner" data-testid="local-machine-banner" />
          </template>
          <!-- A run whose terminal is gone but which is not over takes the same
               slot: Resume builds it a new terminal at the step. -->
          <template v-else-if="pause" #console-overlay>
            <SessionPausedBanner
              ref="pausedBannerRef"
              scenario
              :rebuild="pause.kind === 'rebuild'"
              :is-resuming="pause.isResuming"
              :is-deleting="controls?.isDestroying"
              @resume="emit('resume')"
              @delete="emit('destroy')"
            />
          </template>
          <!-- The run's environment is being built on this terminal (a launch's
               setup, a rebuild's replay): the console is not the learner's
               until it is over. -->
          <template v-else-if="isBuilding" #console-overlay>
            <ScenarioProvisioningOverlay
              :phase="run.phase"
              :preparation="launch?.asked ?? run.preparation ?? undefined"
              :cancellable="!!run.preparation && !!launch?.cancellable && !launch.asked"
              @cancel="emit('cancel-launch')"
              @retry="emit('retry-launch')"
            />
          </template>
        </TerminalSessionPanel>
      </component>
    </div>
    <PanelResizeHandle v-show="!panelCollapsed" :resizing="isPanelResizing" @start="startPanelResize" />
    <ScenarioPanel
      ref="panelRef"
      :scenario-session-id="run.id"
      :is-active="isActive"
      :session-status="run.status"
      :style="panelCollapsed ? undefined : panelStyle"
      :quiz-target="run.lab ? undefined : '#ocf-quiz-main'"
      :machine-hidden="run.machineHidden"
      :lab-machines="run.machineNames"
      :clock-started-at="clockStartedAt"
      @session-completed="emit('session-completed')"
      @session-abandoned="emit('session-abandoned')"
      @session-abandon-failed="emit('session-abandon-failed')"
      @paste-command="pasteText"
      @scenario-info-loaded="onScenarioInfo"
      @session-status="run.follow"
      @step-machine="stepMachine = $event"
      @collapsed="panelCollapsed = $event"
      @flag-validated="consoleRef?.refreshFlags()"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch, type Slots } from 'vue'
import { ChevronDown, ChevronUp, SquareTerminal } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { useEndStateConfig } from '../../composables/useEndStateConfig'
import { useResizablePanel } from '../../composables/useResizablePanel'
import { labMachineWindowLabel } from '../../composables/useTerminalPopout'
import { terminalMachineName } from '../../utils/labRun'
import { showsValidatedFlags } from '../../utils/scenarioDisplay'
import type { LabRun } from '../../composables/useLabRun'
import type { LabPreparation } from '../../utils/labPreparation'
import type { ScenarioInfo } from '../../services/domain/scenario'
import EndStateBanner from '../Terminal/EndStateBanner.vue'
import LabRunWorkspace from '../LabNetwork/LabRunWorkspace.vue'
import PanelResizeHandle from '../Common/PanelResizeHandle.vue'
import ScenarioPanel from '../Terminal/ScenarioPanel.vue'
import ScenarioProvisioningOverlay from '../Terminal/ScenarioProvisioningOverlay.vue'
import SessionPausedBanner from '../Terminal/SessionPausedBanner.vue'
import TerminalSessionPanel from '../Terminal/TerminalSessionPanel.vue'

type TerminalPanelProps = InstanceType<typeof TerminalSessionPanel>['$props']

const props = defineProps<{
  run: LabRun
  /** The record of the terminal this page opens on. */
  terminal: TerminalPanelProps['sessionInfo']
  /** The run goes on: its steps can be answered. */
  isActive: boolean
  isRecording?: boolean
  /** Why the run or its terminal is over, '' while it goes on. */
  endReason?: TerminalPanelProps['endReason']
  /** What the console's bar lets the learner do to the machine; nothing by default. */
  controls?: { stop: boolean, isStopping: boolean, destroy: boolean, isDestroying: boolean }
  /** The run waits for Resume: paused, or its terminal gone and to rebuild. */
  pause?: { kind: 'paused' | 'rebuild', isResuming: boolean } | null
  /** What can be done of the run's launch: its successor being asked, and whether it can be cancelled. */
  launch?: { asked: LabPreparation | null, cancellable: boolean }
  /** When the instructions' clock starts, if not at the run's own start: null waits. */
  clockStartedAt?: string | null
}>()

const emit = defineEmits<{
  stop: []
  destroy: []
  'recording-detected': []
  'session-warning': [level: 'info' | 'warning' | 'danger']
  'session-expired': []
  'session-stopped': []
  resume: []
  'cancel-launch': []
  'retry-launch': []
  'session-completed': []
  'session-abandoned': []
  'session-abandon-failed': []
  'scenario-info-loaded': [info: ScenarioInfo]
}>()

const { t } = useTranslations({
  en: {
    runWorkspace: {
      openTerminal: 'Open the terminal',
      hideTerminal: 'Hide the terminal',
      connected: 'Connected',
      notConnected: 'Not connected'
    }
  },
  fr: {
    runWorkspace: {
      openTerminal: 'Ouvrir le terminal',
      hideTerminal: 'Masquer le terminal',
      connected: 'Connecté',
      notConnected: 'Non connecté'
    }
  }
})

const consoleRef = ref<InstanceType<typeof TerminalSessionPanel> | null>(null)
const panelRef = ref<InstanceType<typeof ScenarioPanel> | null>(null)

// The lab as its author describes it, once the instructions have read it.
const scenario = ref<ScenarioInfo | null>(null)
function onScenarioInfo(info: ScenarioInfo) {
  scenario.value = info
  emit('scenario-info-loaded', info)
}

// The machine the current step runs on: a lab of several opens its terminal.
const stepMachine = ref('')
// The machine of the terminal this page opens on, which need not be the main one.
const pageMachineName = computed(() => (props.run.lab ? terminalMachineName(props.run.lab, props.terminal.session_id) : ''))
// Renders its slot alone: a run without a lab keeps the page's DOM as it was.
const PassThrough = (_: unknown, { slots }: { slots: Slots }) => slots.default?.()

// A lab run of several machines pastes into the console the learner has open.
type LabWorkspaceConsoles = { pasteText(text: string): boolean }
const labWorkspaceRef = ref<LabWorkspaceConsoles | null>(null)
function pasteText(command: string) {
  if (!labWorkspaceRef.value?.pasteText(command)) consoleRef.value?.pasteText(command)
}

// What ended this page's part in the run: another tab has its machine
// (ocf-core serves it to one), or the machine could not boot or died.
const { getEndStateConfig } = useEndStateConfig()
const endedBanner = computed(() => props.run.ended
  ? getEndStateConfig(props.run.ended.reason, { machineDetail: props.run.ended.detail })
  : null)

const isBuilding = computed(() => props.run.isBuilding || !!props.launch?.asked)

// The banner covers the console the learner was typing in: move focus to
// Resume, or it stays in a terminal that no longer answers. Keyed by kind,
// so a paused banner that turns into a rebuild one hands focus on too.
const pausedBannerRef = ref<InstanceType<typeof SessionPausedBanner> | null>(null)
watch(() => props.pause?.kind, async kind => {
  if (!kind) return
  await nextTick()
  pausedBannerRef.value?.focusResume()
}, { immediate: true })

// Resizable scenario panel
const PANEL_WIDTH_KEY = 'scenario-panel-width'
const MIN_PANEL_WIDTH = 250
const MAX_PANEL_WIDTH = 600
const DEFAULT_PANEL_WIDTH = MAX_PANEL_WIDTH
const LAB_PANEL_SHARE = 0.34

const { panelWidth, isResizing: isPanelResizing, startResize: startPanelResize } = useResizablePanel({
  storageKey: PANEL_WIDTH_KEY, minWidth: MIN_PANEL_WIDTH, maxWidth: MAX_PANEL_WIDTH, defaultWidth: DEFAULT_PANEL_WIDTH
})
const panelCollapsed = ref(localStorage.getItem('scenario_panel_collapsed') === 'true')

// A lab run's machines need the room: unless the learner chose a width, the
// instructions take a third of the screen at most, so the terminal keeps 80
// columns at 1366 px.
watch(() => props.run.lab, lab => {
  if (lab && localStorage.getItem(PANEL_WIDTH_KEY) === null) {
    panelWidth.value = Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, Math.round(window.innerWidth * LAB_PANEL_SHARE)))
  }
}, { immediate: true })

const panelStyle = computed(() => ({
  width: `${panelWidth.value}px`,
  minWidth: `${panelWidth.value}px`
}))

// Quiz steps: the quiz takes the main area and the console docks under it.
// Not on a lab run of several machines: the quiz stays in the instructions
// column, and the drawing and the machine tabs keep the main area.
const quizWide = computed(() => !props.run.lab && !!panelRef.value?.isQuizStep)
const quizTerminal = ref(false)
// A step that asks for the console opens with it; the learner can still fold
// it, and nothing changes for a quiz that does not ask.
watch(() => panelRef.value?.dockTerminalBesideQuiz, (dock) => {
  if (dock) quizTerminal.value = true
})
// The build's progress is laid over the console: while it runs, a quiz keeps
// the console open under it, or the learner would watch an empty page.
// A run that hides its machine still shows the console while something is
// drawn over it: the build's progress, or the banners that carry Resume.
const consoleOverlaid = computed(() => isBuilding.value || !!props.pause || !!endedBanner.value)
const quizTerminalOpen = computed(() => isBuilding.value || (props.run.machineHidden ? consoleOverlaid.value : quizTerminal.value))
const consoleHidden = computed(() => props.run.machineHidden && !consoleOverlaid.value)
const quizConsoleConnected = computed(() => !!consoleRef.value?.terminalRef?.isConnected?.())

defineExpose({
  pasteText,
  canAbandon: computed(() => !!panelRef.value?.canAbandon),
  abandon: () => panelRef.value?.abandon()
})
</script>

<style scoped>
.terminal-session-layout {
  display: flex;
  flex-direction: row;
  flex: 1;
  min-height: 0;
  /* The board's 16 px around the console and the panel. */
  padding: 16px;
}

.terminal-session-layout > .scenario-panel.collapsed {
  /* Folded, the instructions lose their handle: the rail keeps the gap the
     network column's rail has. */
  margin-left: var(--spacing-sm);
}

.terminal-session-layout.resizing {
  user-select: none;
}

/* No scrolling happens here in practice: TerminalSessionPanel sizes the console
   and the panels below it to exactly this box. The overflow is a valve for the
   one case it cannot absorb — a viewport too short even for the console's
   minimum height — where scrolling beats clipping. */
.terminal-main-area {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

/* Quiz step (ClassStates board): the quiz card fills the main column, the
   console docks under it as a 48px bar and opens below the bar. */
.ocf-quiz-main {
  display: none;
}

.quiz-wide .ocf-quiz-main {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.quiz-wide .ocf-quiz-main > :deep(.quiz-step) {
  flex: 1 1 auto;
}

.quiz-wide .ocf-quiz-main :deep(.ocf-quiz-card) {
  flex: 1 1 auto;
}

/* A run that shows no machine: the console is hidden, never unmounted, and
   outside a quiz step the step panel takes the whole width. */
.ocf-no-machine > .terminal-main-area > .terminal-session-panel,
.ocf-no-machine > .ocf-panel-resize-handle,
.ocf-no-machine:not(.quiz-wide) > .terminal-main-area {
  display: none;
}

.ocf-no-machine:not(.quiz-wide) > .scenario-panel {
  flex: 1 1 auto;
  width: auto !important;
  max-width: none;
}

/* Folded, not unmounted: the console keeps its shell for when it reopens. */
.quiz-wide:not(.quiz-terminal-open) > .terminal-main-area > .terminal-session-panel {
  display: none;
}

.quiz-terminal-open > .terminal-main-area > .ocf-quiz-main {
  flex-basis: 50%;
}

.quiz-terminal-open > .terminal-main-area > .terminal-session-panel {
  flex: 1 1 50%;
}

.ocf-quiz-terminal-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  margin-top: 12px;
  padding: 0 16px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  color: var(--color-text-primary);
  font: inherit;
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  text-align: left;
  cursor: pointer;
}

.ocf-quiz-terminal-bar:hover {
  border-color: var(--color-border-medium);
}

.quiz-terminal-open .ocf-quiz-terminal-bar {
  margin-bottom: 12px;
}

.ocf-quiz-terminal-icon {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ocf-quiz-terminal-status {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-normal);
  color: var(--color-text-muted);
}

.ocf-quiz-terminal-status--on {
  color: var(--color-success-text);
}

.ocf-quiz-terminal-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-border-medium);
}

.ocf-quiz-terminal-status--on .ocf-quiz-terminal-dot {
  background: var(--color-success);
}

@media (max-width: 768px) {
  .terminal-session-layout {
    gap: 0;
  }
}

/* Responsive: stack layout on mobile (scenario panel becomes full overlay) */
@media (max-width: 480px) {
  .terminal-session-layout {
    position: relative;
  }

  .terminal-main-area {
    width: 100%;
  }
}
</style>
