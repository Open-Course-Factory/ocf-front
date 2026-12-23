<!--
  A run on screen: its machines (one console, or a lab's with its drawing and
  its equipment), its instructions beside them, and what is said over the
  machines while the run is prepared, paused or over here. Whoever plays it,
  an account or a visitor: the page says what differs by its settings.
-->
<template>
  <!-- In the page's own bar, wherever that is: it moves two panels at once. -->
  <Teleport v-if="tools && canMoveInstructions" :to="tools">
    <button
      type="button"
      class="labinux-bar-btn"
      :class="{ active: isAway }"
      data-testid="instructions-window-btn"
      :aria-pressed="isAway"
      :title="t(isAway ? 'runWorkspace.instructionsBack' : 'runWorkspace.instructionsAway')"
      :aria-label="t(isAway ? 'runWorkspace.instructionsBack' : 'runWorkspace.instructionsAway')"
      @click="isAway ? instructionsWindow.close() : instructionsWindow.open()"
    >
      <component :is="isAway ? Minimize2 : SquareArrowOutUpRight" :size="16" aria-hidden="true" />
      <span class="labinux-bar-label">{{ t(isAway ? 'runWorkspace.instructionsBack' : 'runWorkspace.instructions') }}</span>
    </button>
  </Teleport>
  <div
    v-bind="$attrs"
    class="terminal-session-layout"
    :class="{ 'labinux-run--fixed-panel': fixedPanel, resizing: isPanelResizing, 'quiz-wide': quizWide, 'quiz-terminal-open': quizWide && quizTerminalOpen, 'labinux-no-machine': consoleHidden }"
  >
    <!-- On a quiz step the quiz takes the main area (ScenarioPanel draws it
         into #labinux-quiz-main) and the console docks under it, folded to a
         bar. Only CSS folds it, so the shell stays connected. -->
    <div class="terminal-main-area">
      <div id="labinux-quiz-main" class="labinux-quiz-main"></div>
      <button
        v-if="quizWide && !run.machineHidden"
        type="button"
        class="labinux-quiz-terminal-bar"
        data-testid="quiz-terminal-bar"
        :aria-expanded="quizTerminalOpen"
        :title="quizTerminalOpen ? t('runWorkspace.hideTerminal') : t('runWorkspace.openTerminal')"
        @click="quizTerminal = !quizTerminalOpen"
      >
        <span class="labinux-quiz-terminal-icon"><SquareTerminal :size="18" aria-hidden="true" /></span>
        <span class="labinux-quiz-terminal-name">{{ run.info?.hostname ? `Terminal ${run.info.hostname}` : 'Terminal' }}</span>
        <span class="labinux-quiz-terminal-status" :class="{ 'labinux-quiz-terminal-status--on': quizConsoleConnected }">
          <span class="labinux-quiz-terminal-dot"></span>{{ quizConsoleConnected ? t('runWorkspace.connected') : t('runWorkspace.notConnected') }}
        </span>
        <component :is="quizTerminalOpen ? ChevronDown : ChevronUp" :size="16" aria-hidden="true" />
      </button>
      <!-- A lab run of several machines: this console under its machine's tab,
           beside the run's network. Any other run: the console alone, as ever. -->
      <component
        v-if="terminal"
        :is="run.lab ? LabRunWorkspace : PassThrough"
        :ref="(el: unknown) => labWorkspaceRef = run.lab ? el as LabWorkspaceConsoles : null"
        v-bind="run.lab ? { lab: run.lab, scenarioSessionId: run.id, pageTerminalId: terminal.session_id, sessionInfo: terminal, stepMachine, consoleHeld: run.consoleHeld, covered: consoleOverlaid, labTitle: scenario?.title, capabilities: run.descriptor.capabilities, mapAway: isAway, bareConsole } : {}"
      >
        <TerminalSessionPanel
          ref="consoleRef"
          :session-info="terminal"
          :title="consoleTitle ?? (run.lab ? pageMachineName : scenario?.title)"
          :window-label="run.lab ? labMachineWindowLabel(pageMachineName, scenario?.title ?? '') : undefined"
          :is-active="isActive"
          :is-recording="isRecording"
          :end-reason="endReason"
          has-scenario
          :scenario-session-id="run.id"
          :scenario-flags-enabled="!bareConsole && showsValidatedFlags(scenario)"
          :scenario-crash-traps="scenario?.crash_traps ?? false"
          :show-exposed-ports="!bareConsole && run.descriptor.capabilities.exposed_ports && (scenario?.port_exposure_allowed ?? false)"
          :console-route="run.descriptor.console"
          :show-history="!bareConsole && run.descriptor.capabilities.command_history"
          :desktop="run.desktop"
          :show-stop-button="controls?.stop"
          :is-stopping="controls?.isStopping"
          :can-stop="!run.isProvisioning"
          :hold-console="run.consoleHeld"
          :show-destroy-button="controls?.destroy"
          :is-destroying="controls?.isDestroying"
          :can-pop-out="!bareConsole"
          :show-session-line="!bareConsole"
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
            <EndStateBanner :config="endedBanner" :busy="controls?.isResuming" data-testid="local-machine-banner" @action="onBannerAction" />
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
            <ScenarioProvisioningOverlay v-bind="building" @cancel="emit('cancel-launch')" @retry="emit('retry-launch')" />
          </template>
        </TerminalSessionPanel>
      </component>
      <!-- The run has not named its terminal yet: its preparation, in the same place. -->
      <div v-else class="labinux-run-waiting"><ScenarioProvisioningOverlay v-bind="building" /></div>
    </div>
    <template v-if="!isAway">
      <div v-if="fixedPanel" class="labinux-run-gutter" aria-hidden="true"></div>
      <PanelResizeHandle v-else v-show="!panelCollapsed" :resizing="isPanelResizing" @start="startPanelResize" />
    </template>
    <slot v-if="$slots['instead-of-instructions']" name="instead-of-instructions" />
    <ScenarioPanel
      v-else-if="!isAway"
      ref="panelRef"
      :scenario-session-id="run.id"
      :is-active="canPlay"
      :session-status="run.status"
      :style="fixedPanel || panelCollapsed ? undefined : panelStyle"
      :collapsible="!fixedPanel"
      :audience="audience"
      :quiz-target="quizInPanel ? undefined : '#labinux-quiz-main'"
      :machine-hidden="run.machineHidden"
      :clock-started-at="clockStartedAt"
      :machines="run.lab?.machines"
      v-on="onInstructions"
      @collapsed="panelCollapsed = $event"
    >
      <template v-if="headline" #banner><RunHeadline :headline="headline" /></template>
    </ScenarioPanel>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUpdate, ref, watch, type Slots } from 'vue'
import { ChevronDown, ChevronUp, Minimize2, SquareArrowOutUpRight, SquareTerminal } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { useEndStateConfig, type EndStateActionKey } from '../../composables/useEndStateConfig'
import { useResizablePanel } from '../../composables/useResizablePanel'
import { useRunAbandon } from '../../composables/useRunAbandon'
import { labMachineWindowLabel } from '../../composables/useTerminalPopout'
import { useInstructionsWindow } from '../../composables/useInstructionsWindow'
import { loadGuestRun } from '../../services/auth/guestRun'
import { machineTextColor } from '../../utils/labNetwork'
import { terminalMachineName } from '../../utils/labRun'
import { showsValidatedFlags } from '../../utils/scenarioDisplay'
import type { LabRun } from '../../composables/useLabRun'
import type { LabPreparation } from '../../utils/labPreparation'
import type { ScenarioInfo } from '../../services/domain/scenario'
import type { LabRunNetworkState } from '../../types/labRun'
import type { RunHeadline as RunHeadlineText } from '../../types/runRuntime'
import RunHeadline from './RunHeadline.vue'
import EndStateBanner from '../Terminal/EndStateBanner.vue'
import LabRunWorkspace from '../LabNetwork/LabRunWorkspace.vue'
import PanelResizeHandle from '../Common/PanelResizeHandle.vue'
import ScenarioPanel from '../Terminal/ScenarioPanel.vue'
import ScenarioProvisioningOverlay from '../Terminal/ScenarioProvisioningOverlay.vue'
import SessionPausedBanner from '../Terminal/SessionPausedBanner.vue'
import TerminalSessionPanel from '../Terminal/TerminalSessionPanel.vue'

type TerminalPanelProps = InstanceType<typeof TerminalSessionPanel>['$props']

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  run: LabRun
  /** The record of the terminal this page opens on, null until the run names it. */
  terminal: TerminalPanelProps['sessionInfo'] | null
  /** The run goes on: its steps can be answered. */
  isActive: boolean
  isRecording?: boolean
  /** Why the run or its terminal is over, '' while it goes on. */
  endReason?: TerminalPanelProps['endReason']
  /** What the console's bar lets the learner do to the machine; nothing by default. */
  controls?: { stop: boolean, isStopping: boolean, destroy: boolean, isDestroying: boolean, isResuming: boolean }
  /** The run waits for Resume: paused, or its terminal gone and to rebuild. */
  pause?: { kind: 'paused' | 'rebuild', isResuming: boolean } | null
  /** What can be done of the run's launch: its successor being asked, and whether it can be cancelled. */
  launch?: { asked: LabPreparation | null, cancellable: boolean }
  /** When the instructions' clock starts, if not at the run's own start: null waits. */
  clockStartedAt?: string | null
  /** Names the console's card; without it, the lab's title or the machine's. */
  consoleTitle?: string
  /** The console alone, without what needs an account (its own window, the history, the ports) nor the session line and the flags. */
  bareConsole?: boolean
  /** The instructions keep their place and width, unfolded; on a narrow screen they follow the console in the page. */
  fixedPanel?: boolean
  /** Whom the instructions speak to: a class, or anyone. */
  audience?: 'class' | 'public'
  /** The place in the page's bar for the workspace's own button; none without it. */
  tools?: HTMLElement | null
  /** What the page says above the steps. */
  headline?: RunHeadlineText
  /** Leaving the page ends the run: its instructions' window goes with it. */
  endsWithPage?: boolean
  /** The preparation's title, when the page words its own. */
  preparationTitle?: string
  /** What the page adds to the preparation's screen. */
  preparationNote?: string
}>()

const slots = defineSlots<{
  /** Takes the instructions' place while the page gives it. */
  'instead-of-instructions'?(): unknown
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
  'continue-on-servers': []
  'session-completed': []
  'session-abandoned': []
  'session-abandon-failed': []
  'scenario-info-loaded': [info: ScenarioInfo]
  'hint-revealed': []
  /** The run's status is no longer followed by its instructions: read it again. */
  'status-unfollowed': []
}>()

const { t } = useTranslations({
  en: {
    runWorkspace: {
      openTerminal: 'Open the terminal',
      hideTerminal: 'Hide the terminal',
      connected: 'Connected',
      notConnected: 'Not connected',
      instructions: 'Instructions',
      instructionsAway: 'Instructions in a window',
      instructionsBack: 'Put the instructions back here'
    }
  },
  fr: {
    runWorkspace: {
      openTerminal: 'Ouvrir le terminal',
      hideTerminal: 'Masquer le terminal',
      connected: 'Connecté',
      notConnected: 'Non connecté',
      instructions: 'Consignes',
      instructionsAway: 'Consignes dans une fenêtre',
      instructionsBack: 'Remettre les consignes ici'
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
const pageMachineName = computed(() => (props.run.lab && props.terminal ? terminalMachineName(props.run.lab, props.terminal.session_id) : ''))
// Renders its slot alone: a run without a lab keeps the page's DOM as it was.
const PassThrough = (_: unknown, { slots }: { slots: Slots }) => slots.default?.()

type LabWorkspaceConsoles = {
  pasteText(text: string): boolean
  network: LabRunNetworkState
  cableStatus: { tone: string, text: string }
  open(machine: string): void
  toggleCable(key: string): void
}
const labWorkspaceRef = ref<LabWorkspaceConsoles | null>(null)
// A lab run of several machines types a command on the machine of its section,
// opened for it, or else on the one the learner has open.
async function pasteText(command: string, machine?: string) {
  const lab = labWorkspaceRef.value
  if (lab && machine) {
    lab.open(machine)
    // A machine opened for the first time: its console is there at the next render.
    await nextTick()
  }
  if (lab?.pasteText(command)) return
  // Left to the page's own console, unless the command is another machine's.
  if (!lab || !machine || machine === pageMachineName.value) consoleRef.value?.pasteText(command)
}

// What ended this page's part in the run: another tab has its machine
// (ocf-core serves it to one), or the machine could not boot or died.
const { getEndStateConfig } = useEndStateConfig()
const endedBanner = computed(() => props.run.ended && !props.launch?.asked
  ? getEndStateConfig(props.run.ended.reason, { machineDetail: props.run.ended.detail, canContinueOnServers: !!props.run.info?.can_continue_on_servers })
  : null)

// No machine here to work on once the banner says so: the instructions only read.
const canPlay = computed(() => props.isActive && !props.run.ended)

// A launch that failed starts over, its lab untouched; a run under way goes on from its step.
// Or the run goes on on the servers, where ocf-core says it may (can_continue_on_servers).
function onBannerAction(key: EndStateActionKey) {
  if (key === 'continueOnServers') emit('continue-on-servers')
  else if (props.run.preparation && props.run.phase !== 'replay') emit('retry-launch')
  else emit('resume')
}

const isBuilding = computed(() => props.run.isBuilding || !!props.launch?.asked)
const building = computed(() => ({
  phase: props.run.phase,
  preparation: props.launch?.asked ?? props.run.preparation ?? undefined,
  cancellable: !!props.run.preparation && !!props.launch?.cancellable && !props.launch.asked,
  title: props.preparationTitle,
  note: props.preparationNote
}))

// The banner covers the console the learner was typing in: move focus to
// Resume, or it stays in a terminal that no longer answers. Keyed by kind,
// so a paused banner that turns into a rebuild one hands focus on too.
const pausedBannerRef = ref<InstanceType<typeof SessionPausedBanner> | null>(null)
watch(() => props.pause?.kind, async kind => {
  if (!kind) return
  await nextTick()
  pausedBannerRef.value?.focusResume()
})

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
// column, and the drawing and the machine tabs keep the main area. Nor beside
// a fixed panel, which is where everything is answered.
const quizInPanel = computed(() => !!props.run.lab || props.fixedPanel)
const quizWide = computed(() => !quizInPanel.value && !!panelRef.value?.isQuizStep)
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

// The instructions say the run is completed before the page reads it.
const completed = ref(false)
function onCompleted() {
  completed.value = true
  emit('session-completed')
}

// What the instructions say to the page, from its own panel or from their window.
const onInstructions: Record<string, (...said: any[]) => void> = {
  'session-completed': onCompleted,
  'paste-command': pasteText,
  'scenario-info-loaded': onScenarioInfo,
  'session-status': props.run.follow,
  'step-machine': machine => { stepMachine.value = machine },
  'flag-validated': () => consoleRef.value?.refreshFlags(),
  'hint-revealed': () => emit('hint-revealed')
}

// The instructions, the equipment and the drawing in their own window.
const openMachine = computed(() => {
  const network = labWorkspaceRef.value?.network
  const inLab = network?.lab.machines.find(m => m.name === network.active)
  if (inLab) return { name: inLab.name, color: machineTextColor(inLab) }
  return props.run.info?.hostname ? { name: props.run.info.hostname } : null
})
const instructionsWindow = useInstructionsWindow(() => ({
  run: props.run.id ?? '',
  title: props.headline?.title ?? scenario.value?.title ?? props.run.info?.scenario_text?.title ?? '',
  status: props.run.status,
  isActive: canPlay.value,
  pause: props.pause?.kind ?? null,
  audience: props.audience,
  clockStartedAt: props.clockStartedAt,
  headline: props.headline,
  machine: openMachine.value,
  network: labWorkspaceRef.value?.network ?? null,
  cableStatus: labWorkspaceRef.value?.cableStatus,
  pageUrl: window.location.href,
  endsWithPage: !!props.endsWithPage,
  guestRun: loadGuestRun()
}), (name, ...said) => {
  if (name === 'open-machine') labWorkspaceRef.value?.open(said[0] as string)
  else if (name === 'toggle-cable') labWorkspaceRef.value?.toggleCable(said[0] as string)
  else if (Object.keys(onInstructions).includes(name)) onInstructions[name](...said)
})
const { isAway } = instructionsWindow
// The instructions follow the setup of a step they ask for; moved meanwhile,
// they start afresh and no one does.
watch(isAway, () => {
  if (props.run.isProvisioning) emit('status-unfollowed')
})
// Nothing to give the room to in a lab of quizzes only, nor once the page
// shows something of its own in the instructions' place.
const replaced = ref(false)
const canMoveInstructions = computed(() => !props.run.machineHidden && (props.isActive || isAway.value) && !replaced.value)
onBeforeUpdate(() => {
  if (replaced.value || !slots['instead-of-instructions']) return
  replaced.value = true
  if (isAway.value) instructionsWindow.close()
})

const canAbandon = computed(() =>
  props.isActive && !completed.value && props.run.status !== 'completed' && props.run.status !== 'abandoned')
const abandonRun = useRunAbandon()
const abandon = () => abandonRun(
  { id: props.run.id!, machines: props.run.machineNames },
  () => emit('session-abandoned'),
  () => emit('session-abandon-failed')
)

defineExpose({
  pasteText,
  canAbandon,
  abandon,
  /** The instructions are in their window. */
  instructionsAway: isAway
})
</script>

<style scoped src="./runBar.css"></style>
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
.labinux-quiz-main {
  display: none;
}

.quiz-wide .labinux-quiz-main {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.quiz-wide .labinux-quiz-main > :deep(.quiz-step) {
  flex: 1 1 auto;
}

.quiz-wide .labinux-quiz-main :deep(.ocf-quiz-card) {
  flex: 1 1 auto;
}

/* A run that shows no machine: the console is hidden, never unmounted, and
   outside a quiz step the step panel takes the whole width. */
.labinux-no-machine > .terminal-main-area > .terminal-session-panel,
.labinux-no-machine > .labinux-panel-resize-handle,
.labinux-no-machine:not(.quiz-wide) > .terminal-main-area {
  display: none;
}

.labinux-no-machine:not(.quiz-wide) > .scenario-panel {
  flex: 1 1 auto;
  width: auto !important;
  max-width: none;
}

/* Folded, not unmounted: the console keeps its shell for when it reopens. */
.quiz-wide:not(.quiz-terminal-open) > .terminal-main-area > .terminal-session-panel {
  display: none;
}

.quiz-terminal-open > .terminal-main-area > .labinux-quiz-main {
  flex-basis: 50%;
}

.quiz-terminal-open > .terminal-main-area > .terminal-session-panel {
  flex: 1 1 50%;
}

.labinux-quiz-terminal-bar {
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

.labinux-quiz-terminal-bar:hover {
  border-color: var(--color-border-medium);
}

.quiz-terminal-open .labinux-quiz-terminal-bar {
  margin-bottom: 12px;
}

.labinux-quiz-terminal-icon {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.labinux-quiz-terminal-status {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-normal);
  color: var(--color-text-muted);
}

.labinux-quiz-terminal-status--on {
  color: var(--color-success-text);
}

.labinux-quiz-terminal-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-border-medium);
}

.labinux-quiz-terminal-status--on .labinux-quiz-terminal-dot {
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

/* The bar is the page's, and so is its room: the name gives way first. */
@media (max-width: 1200px) {
  .labinux-bar-btn .labinux-bar-label {
    display: none;
  }
}

/* A phone has one screen, and its browser stops a page in the background. */
@media (max-width: 768px) {
  .labinux-bar-btn[aria-pressed="false"] {
    display: none;
  }
}

.labinux-run-waiting {
  position: relative;
  flex: 1;
}

/* A fixed panel: the page gives the margins, and the console takes the room.
   Only a window too small for 320 px scrolls: a taller workspace would push
   the console's last rows, the prompt among them, out of sight. */
.labinux-run--fixed-panel {
  flex: 1 0 0;
  min-height: 320px;
  padding: 0;
}

.labinux-run--fixed-panel > .terminal-main-area {
  flex: 999 1 560px;
}

.labinux-run--fixed-panel > :deep(:last-child:not(.terminal-main-area)) {
  flex: 1 1 420px;
  width: auto;
  min-width: 0;
  max-width: 600px;
}

/* Nothing under the console: no gap for it either. */
.labinux-run--fixed-panel :deep(.sub-panels:empty) {
  display: none;
}

.labinux-run-gutter {
  flex: 0 0 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.labinux-run-gutter::before {
  content: '';
  width: 3px;
  height: 40px;
  border-radius: 2px;
  background: var(--color-border-medium);
}

/* A phone has no room for both side by side, and below 480 px the panel's
   shared styles lay it over the console, which a panel that does not fold
   would hide for good. So the console sits on top and the steps follow it. */
@media (max-width: 768px) {
  .labinux-run--fixed-panel {
    flex-direction: column;
  }

  .labinux-run--fixed-panel > .terminal-main-area {
    flex: 0 0 auto;
    height: 60vh;
    min-height: 320px;
  }

  .labinux-run-gutter {
    display: none;
  }

  .labinux-run--fixed-panel > :deep(:last-child:not(.terminal-main-area)) {
    position: static;
    flex: 0 0 auto;
    max-width: none;
    margin-top: 16px;
  }
}
</style>
