<!--
  The place of the run's desktop, where the console would be. The desktop's
  iframe stays a child of <body> (moving an iframe reloads its page): this
  keeps it laid over the slot, and hides it while something covers the slot
  (the build overlay, a banner). Its header is the console's (TerminalViewer):
  the run's name, the network, the countdown, Stop, with Full screen where the
  console has pop out: the desktop cannot pop out, since moving its iframe to
  another window would reload it and lose the machine.
-->
<template>
  <LabCard class="labinux-desktop-card" :title="title" :icon="Monitor" :bare="!!toolsTarget" data-testid="desktop-slot">
    <template #header>
      <Teleport :to="toolsTarget || 'body'" :disabled="!toolsTarget" defer>
        <span class="labinux-desktop-spacer"></span>
        <NetworkIndicator :on="hasNetwork" />
        <button
          type="button"
          class="labinux-desktop-fullscreen"
          :disabled="!frame"
          :title="t('desktopSlot.fullScreen')"
          :aria-label="t('desktopSlot.fullScreen')"
          data-testid="desktop-fullscreen"
          @click="fullScreen"
        >
          <Maximize2 :size="16" aria-hidden="true" />
        </button>
        <SessionCountdown
          v-if="sessionInfo?.expires_at"
          :expires-at="sessionInfo.expires_at"
          @warning="emit('session-warning', $event)"
          @expired="emit('session-expired')"
        />
        <Button
          v-if="showStopButton && frame"
          variant="danger"
          size="sm"
          :icon="isStopping ? 'fas fa-spinner fa-spin' : 'fas fa-stop'"
          :disabled="isStopping || !canStop"
          :title="sessionControls.stopTitle(canStop)"
          @click="emit('stop')"
        >
          {{ sessionControls.stop() }}
        </Button>
        <Button
          v-if="showDestroyButton && frame"
          variant="danger"
          size="sm"
          :icon="isDestroying ? 'fas fa-spinner fa-spin' : 'fas fa-trash'"
          :disabled="isDestroying"
          :title="sessionControls.destroyTooltip()"
          @click="emit('destroy')"
        >
          {{ sessionControls.destroy() }}
        </Button>
      </Teleport>
    </template>

    <div ref="areaEl" class="labinux-desktop-area">
      <div v-if="failed" class="labinux-desktop-waiting" role="alert" data-testid="desktop-failed">
        <TriangleAlert :size="16" aria-hidden="true" />
        <p>{{ t('desktopSlot.failed') }}</p>
      </div>
      <TerminalEndStateOverlay v-else-if="endState && !covered" :reason="(endReason as EndStateReason)" :config="endState" />
      <div v-else-if="!covered && (!frame || !handedOver)" class="labinux-desktop-waiting" role="status">
        <Monitor :size="16" aria-hidden="true" />
        <p>{{ t(stopped ? 'desktopSlot.stopped' : 'desktopSlot.starting') }}</p>
      </div>
    </div>
  </LabCard>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue'
import { Maximize2, Monitor, TriangleAlert } from 'lucide-vue-next'
import LabCard from '../Lab/LabCard.vue'
import Button from '../UI/Button.vue'
import SessionCountdown from './SessionCountdown.vue'
import NetworkIndicator from './NetworkIndicator.vue'
import TerminalEndStateOverlay from './TerminalEndStateOverlay.vue'
import { useEndStateConfig, type EndStateReason } from '../../composables/useEndStateConfig'
import { TERMINAL_TOOLS_TARGET } from './terminalToolsTarget'
import { sessionHasNetwork } from '../../utils/sessionState'
import { desktopLearnerTerminal, pasteOnDesktop } from '../../services/domain/terminal/localMachine'
import { desktopFailures, desktopFrames, onDesktopFrames } from '../../services/domain/terminal/localMachineDesktop'
import { useTranslations } from '../../composables/useTranslations'
import { useSessionControlTexts } from '../../composables/useSessionControlTexts'

// hold: the run is being built; the learner's terminal opens after, as the
// console's shell does (TerminalSessionPanel holdConsole).
const props = withDefaults(defineProps<{
  terminal: string
  covered: boolean
  hold: boolean
  title: string
  sessionInfo?: any
  showStopButton?: boolean
  isStopping?: boolean
  canStop?: boolean
  showDestroyButton?: boolean
  isDestroying?: boolean
  /** Why the session ended, as the console's; empty while it runs. */
  endReason?: EndStateReason | ''
  hasScenario?: boolean
}>(), { sessionInfo: undefined, showStopButton: false, isStopping: false, canStop: true, showDestroyButton: false, isDestroying: false, endReason: '', hasScenario: false })

// As the console's: the panel turns them into the page's own handlers.
const emit = defineEmits<{
  stop: []
  destroy: []
  'session-warning': [level: 'info' | 'warning' | 'danger']
  'session-expired': []
}>()

const hasNetwork = computed(() => sessionHasNetwork(props.sessionInfo))

// In a lab run of several machines, the run's bar holds this desktop's tools.
const toolsTarget = inject(TERMINAL_TOOLS_TARGET, null)?.(props.terminal) ?? null

const { t } = useTranslations({
  en: { desktopSlot: {
    starting: 'The desktop is starting.',
    stopped: 'The desktop is stopped.',
    fullScreen: 'Full screen (Esc to come back to the instructions)',
    failed: 'The desktop did not start. Reload the page to try again.'
  } },
  fr: { desktopSlot: {
    starting: 'Le bureau démarre.',
    stopped: 'Le bureau est arrêté.',
    fullScreen: 'Plein écran (Échap pour revenir aux consignes)',
    failed: "Le bureau n'a pas démarré. Rechargez la page pour réessayer."
  } }
})

const sessionControls = useSessionControlTexts()

const areaEl = ref<HTMLElement | null>(null)
const frame = ref<HTMLIFrameElement | null>(null)
const failed = ref(false)
// Its machine is gone: it had a desktop, and has none any more.
const stopped = ref(false)

// The console's end screen, once the desktop is gone: a finished run keeps its
// machine, and the learner their desktop, until it stops.
const { getEndStateConfig } = useEndStateConfig()
const endState = computed(() => props.endReason && !frame.value
  ? getEndStateConfig(props.endReason, { hasScenario: props.hasScenario })
  : null)

// Out of sight until the run is built, then the learner's for good: preparing
// a later step holds the console again, and an open one stays usable.
const handedOver = ref(!props.hold)
watch(() => props.hold, hold => { if (!hold) handedOver.value = true })

function read() {
  const now = desktopFrames.get(props.terminal) ?? null
  stopped.value = !now && (stopped.value || !!frame.value)
  frame.value = now
  failed.value = desktopFailures.has(props.terminal)
}

function place() {
  const f = frame.value
  const el = areaEl.value
  if (!f || !el) return
  const r = el.getBoundingClientRect()
  f.style.left = `${r.left}px`
  f.style.top = `${r.top}px`
  f.style.width = `${r.width}px`
  f.style.height = `${r.height}px`
  f.style.visibility = props.covered || !handedOver.value || r.width === 0 ? 'hidden' : 'visible'
}

// The desktop's iframe fills the screen (it was created with
// allow="fullscreen"); Esc gives the page back.
function fullScreen() {
  frame.value?.requestFullscreen().catch(() => {})
}

// The slot moves and resizes with the page around it: the panel's width and
// anything above it that grows or shrinks (a closed notice) resize the slot
// or the page, a scroll moves it. Placed again on each, never every frame,
// and at the next frame: resizing the iframe from a ResizeObserver callback
// makes the desktop page's own observers report a loop, which it takes for
// a fatal error.
let placing = 0
function placeSoon() {
  if (!placing) placing = requestAnimationFrame(() => { placing = 0; place() })
}
const resized = new ResizeObserver(placeSoon)
watch([frame, () => props.covered, handedOver], placeSoon)

watchEffect(() => {
  // A failure leaves the desktop without it: Verify still runs, and a click on
  // a command opens it again.
  if (frame.value && !props.hold) desktopLearnerTerminal(props.terminal).catch(() => {})
})

const stopListening = onDesktopFrames(read)
onMounted(() => {
  read()
  resized.observe(areaEl.value!)
  resized.observe(document.body)
  // Capture: a scroll in any of the page's scrolling boxes, not the window's alone.
  window.addEventListener('scroll', placeSoon, { capture: true, passive: true })
  window.addEventListener('resize', placeSoon)
})
onBeforeUnmount(() => {
  stopListening()
  resized.disconnect()
  cancelAnimationFrame(placing)
  window.removeEventListener('scroll', placeSoon, { capture: true })
  window.removeEventListener('resize', placeSoon)
  if (frame.value) frame.value.style.visibility = 'hidden'
})

defineExpose({ pasteText: (text: string) => { void pasteOnDesktop(props.terminal, text) } })
</script>

<style scoped>
/* The iframe lies on <body>, out of the page's flow: while the learner drags
   the panel's edge (TerminalSessionView), it must not swallow the mouse. */
:global(.ocf-panel-resizing .labinux-desktop-frame) {
  pointer-events: none;
}
.labinux-desktop-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.labinux-desktop-spacer {
  flex: 1 1 auto;
}

.labinux-desktop-card :deep(.ocf-lab-card-body) {
  flex: 1;
  display: flex;
  padding: 0;
}
.labinux-desktop-fullscreen {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-full);
  background: var(--color-bg-primary);
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  cursor: pointer;
  transition: color var(--transition-fast), border-color var(--transition-fast);
}
.labinux-desktop-fullscreen:hover:not(:disabled) {
  color: var(--color-primary);
  border-color: var(--color-primary);
}
.labinux-desktop-fullscreen:disabled {
  cursor: default;
  opacity: 0.5;
}
.labinux-desktop-area {
  position: relative;
  flex: 1;
  min-height: 480px;
  background: var(--terminal-bg);
}
.labinux-desktop-waiting {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.75rem;
  color: var(--terminal-fg);
}
.labinux-desktop-waiting p {
  margin: 0;
  max-width: 28rem;
  text-align: center;
}
</style>
