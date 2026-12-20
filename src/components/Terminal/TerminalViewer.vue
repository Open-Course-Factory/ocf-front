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
  <!-- The lab's terminal card (class lab and challenge alike) -->
  <LabCard v-if="useSettingsCard" class="ocf-terminal-card" :title="title" :icon="icon" label="Terminal" :bare="!!toolsTarget">
    <template #header>
      <!-- A lab run's bar takes the tools, beside its machine tabs. -->
      <Teleport :to="toolsTarget || 'body'" :disabled="!toolsTarget" defer>
      <!-- The middle of the line: the RGPD-mandatory supervision chip, centred
           as drawn. The line wraps rather than covering the controls. -->
      <span class="ocf-terminal-card-middle">
        <SupervisionChip
          v-if="supervisionChip"
          :icon="supervisionChip.icon"
          :text="supervisionChip.text"
          :controlled="supervisionChip.controlled"
        />
      </span>

      <Button
        variant="warning"
        size="sm"
        :icon="RefreshCw"
        v-show="showReconnectButton"
        @click="reconnect"
      >
        {{ t('terminal.reconnect') }}
      </Button>

      <span v-if="isConnected" class="ocf-terminal-status ocf-terminal-status--on">
        <span class="ocf-terminal-dot" aria-hidden="true"></span>{{ t('terminal.connected') }}
      </span>
      <!-- Held (its machine is still being set up) or opening: starting, not lost. -->
      <span v-else-if="showDisconnectedIndicator && autoConnect && !isConnecting" class="ocf-terminal-status ocf-terminal-status--off">
        <span class="ocf-terminal-dot" aria-hidden="true"></span>{{ t('terminal.disconnected') }}
      </span>
      <span v-else-if="showDisconnectedIndicator" class="ocf-terminal-status ocf-terminal-status--starting">
        <span class="ocf-terminal-dot" aria-hidden="true"></span>{{ t('terminal.starting') }}
      </span>

      <NetworkIndicator :on="hasNetwork" />

      <ExposedPortsChip
        v-if="exposedPortsEnabled"
        :session-id="sessionInfo?.session_id"
        :is-active="isConnected"
        :can-expose="canExpose"
        :network-cut="sessionInfo?.network_disabled === true"
        />

      <RecordingIndicator :isRecording="isRecording" />

      <TerminalZoomControl />
      <button
        v-if="popMode"
        type="button"
        class="ocf-terminal-pop"
        :title="popMode === 'out' ? t('terminal.popOut') : t('terminal.popIn')"
        :aria-label="popMode === 'out' ? t('terminal.popOut') : t('terminal.popIn')"
        data-testid="terminal-pop"
        @click="emit('pop')"
      >
        <component :is="popMode === 'out' ? SquareArrowOutUpRight : Minimize2" :size="16" aria-hidden="true" />
      </button>

      <SessionCountdown
        v-if="sessionInfo?.expires_at"
        :expires-at="sessionInfo.expires_at"
        @warning="handleSessionWarning"
        @expired="handleSessionExpired"
      />

      <button
        v-if="showStopButton && isConnected"
        type="button"
        class="ocf-terminal-danger"
        :disabled="isStopping || !canStop"
        :title="stopTitle"
        @click="emit('stop')"
      >
        <Loader2 v-if="isStopping" :size="16" class="ocf-spin" aria-hidden="true" />
        {{ sessionControls.stop() }}
      </button>
      <button
        v-if="showDestroyButton && isConnected"
        type="button"
        class="ocf-terminal-danger"
        :disabled="isDestroying"
        :title="sessionControls.destroyTooltip()"
        @click="emit('destroy')"
      >
        <Loader2 v-if="isDestroying" :size="16" class="ocf-spin" aria-hidden="true" />
        {{ sessionControls.destroy() }}
      </button>
      </Teleport>
    </template>

    <div class="terminal-wrapper">
      <div
        ref="terminalRef"
        class="terminal-container"
        :class="{ 'terminal-full-height': fullHeight }"
        @focusin="typingInTerminal = true"
        @focusout="typingInTerminal = false"
      ></div>
      <!-- What a page lays over the console alone (a challenge's boot). -->
      <slot name="overlay" />
      <div v-if="rebooting" class="terminal-rebooting" role="status">
        <span class="terminal-rebooting-ring" aria-hidden="true"><Power :size="28" /></span>
        <h3>{{ t('terminal.rebootingTitle') }}</h3>
        <p>{{ t('terminal.rebootingText') }}</p>
      </div>
      <TerminalEndStateOverlay v-else-if="activeEndState" :reason="(effectiveEndReason as EndStateReason)" :config="activeEndState" @action="handleEndStateAction" />
      <div v-else-if="error" class="terminal-error">
        <TriangleAlert :size="32" aria-hidden="true" />
        <h3>{{ t('terminal.connectionError') }}</h3>
        <p>{{ error }}</p>
        <div class="terminal-error-actions">
          <button v-if="showReconnectButton" class="btn btn-primary" @click="retry">
            <RotateCw :size="16" aria-hidden="true" />
            {{ t('terminal.retry') }}
          </button>
          <button class="btn btn-secondary" @click="reloadPage">
            <RefreshCw :size="16" aria-hidden="true" />
            {{ t('terminal.reloadPage') }}
          </button>
        </div>
      </div>
      <div v-if="!terminal && !error && !activeEndState" class="terminal-loading">
        <Loader2 :size="32" class="ocf-spin" aria-hidden="true" />
        <p>{{ loadingMessage }}</p>
      </div>
    </div>
    <!-- Phones and tablets: there from the start, so it never moves the terminal. -->
    <!-- While the terminal is typed in, the bar leaves its slot for just above
         the keyboard; the empty slot keeps the card's height. -->
    <div v-if="onTouchDevice" class="ocf-terminal-keys-slot">
      <TerminalKeysBar
        v-model:ctrl="ctrlHeld"
        :class="{ 'ocf-terminal-keys--docked': keyboardOverTerminal }"
        :style="keyboardOverTerminal ? { bottom: `${keyboardInset}px` } : undefined"
        @key="pressKey"
      />
    </div>

    <template #footer>
      <p v-if="sessionInfo && showSessionLine" class="ocf-terminal-statusline">
        {{ t('terminal.status') }}&nbsp;: {{ stateLabel(sessionInfo.state) }} |
        <span v-if="isConnected" class="ocf-terminal-statusline--on">{{ t('terminal.websocketConnected') }}</span>
        <span v-else class="ocf-terminal-statusline--off">{{ t('terminal.websocketDisconnected') }}</span>
      </p>
    </template>
  </LabCard>

  <!-- Standalone mode (iframe/viewer) -->
  <div v-else class="terminal-viewer" :class="{ 'terminal-full-height': fullHeight }">
    <!-- Header -->
    <div class="terminal-header" v-if="showHeader">
      <div class="session-info">
        <span class="session-id">
          <TerminalIcon :size="16" aria-hidden="true" />
          {{ label || displaySessionId }}
        </span>
        <div class="connection-status">
          <span v-if="isConnected" class="status-connected">
            <Circle :size="8" fill="currentColor" aria-hidden="true" /> {{ t('terminal.connected') }}
          </span>
          <span v-else-if="showDisconnectedIndicator" class="status-disconnected">
            <Circle :size="8" fill="currentColor" aria-hidden="true" />
            {{ isConnecting ? t('terminal.connecting') : t('terminal.disconnected') }}
          </span>
        </div>
        <NetworkIndicator :on="hasNetwork" />
        <ExposedPortsChip
          v-if="exposedPortsEnabled"
          :session-id="sessionInfo?.session_id"
          :is-active="isConnected"
          :can-expose="canExpose"
          :network-cut="sessionInfo?.network_disabled === true"
          />
        <RecordingIndicator :isRecording="isRecording" />
        <TerminalZoomControl />
        <button
          v-if="popMode"
          type="button"
          class="ocf-terminal-pop"
          :title="popMode === 'out' ? t('terminal.popOut') : t('terminal.popIn')"
          :aria-label="popMode === 'out' ? t('terminal.popOut') : t('terminal.popIn')"
          data-testid="terminal-pop"
          @click="emit('pop')"
        >
          <component :is="popMode === 'out' ? SquareArrowOutUpRight : Minimize2" :size="16" aria-hidden="true" />
        </button>
        <SessionCountdown
          v-if="sessionInfo?.expires_at"
          :expires-at="sessionInfo.expires_at"
          @warning="handleSessionWarning"
          @expired="handleSessionExpired"
        />
      </div>
      <div class="terminal-controls" v-if="!hideControls">
        <button
          class="btn btn-sm btn-warning"
          @click="reconnect"
          v-if="showReconnectButton && !isConnected && !isConnecting"
          :title="t('terminal.reconnect')"
        >
          <RefreshCw :size="16" aria-hidden="true" />
        </button>
        <button
          v-if="showStopButton && isConnected"
          class="btn btn-sm btn-danger"
          :disabled="isStopping || !canStop"
          :title="stopTitle"
          @click="emit('stop')"
        >
          <component :is="isStopping ? Loader2 : Square" :size="16" :class="{ 'ocf-spin': isStopping }" aria-hidden="true" />
        </button>
        <button
          v-if="showDestroyButton && isConnected"
          class="btn btn-sm btn-danger"
          :disabled="isDestroying"
          :title="sessionControls.destroyTooltip()"
          @click="emit('destroy')"
        >
          <component :is="isDestroying ? Loader2 : Trash2" :size="16" :class="{ 'ocf-spin': isDestroying }" aria-hidden="true" />
        </button>
      </div>
    </div>

    <!-- Terminal container -->
    <div class="terminal-wrapper">
      <!-- Over the terminal, not in the title bar, so it never covers a header control. -->
      <SupervisionChip
        v-if="supervisionChip"
        overlay
        :icon="supervisionChip.icon"
        :text="supervisionChip.text"
        :controlled="supervisionChip.controlled"
      />
      <div class="terminal-container" ref="terminalRef"></div>
      <div v-if="rebooting" class="terminal-rebooting" role="status">
        <span class="terminal-rebooting-ring" aria-hidden="true"><Power :size="28" /></span>
        <h3>{{ t('terminal.rebootingTitle') }}</h3>
        <p>{{ t('terminal.rebootingText') }}</p>
      </div>
      <TerminalEndStateOverlay v-else-if="activeEndState" :reason="(effectiveEndReason as EndStateReason)" :config="activeEndState" @action="handleEndStateAction" />
      <div v-else-if="error" class="terminal-error">
        <TriangleAlert :size="32" aria-hidden="true" />
        <h3>{{ t('terminal.connectionError') }}</h3>
        <p>{{ error }}</p>
        <div class="terminal-error-actions">
          <button v-if="showReconnectButton" class="btn btn-primary" @click="retry">
            <RotateCw :size="16" aria-hidden="true" />
            {{ t('terminal.retry') }}
          </button>
          <button class="btn btn-secondary" @click="reloadPage">
            <RefreshCw :size="16" aria-hidden="true" />
            {{ t('terminal.reloadPage') }}
          </button>
        </div>
      </div>
      <div v-if="!terminal && !error && !activeEndState" class="terminal-loading">
        <Loader2 :size="32" class="ocf-spin" aria-hidden="true" />
        <p>{{ loadingMessage }}</p>
      </div>
    </div>

    <!-- Footer -->
    <div class="terminal-footer" v-if="showFooter">
      <small class="text-muted">
        Terminal Labinux - Session: {{ displaySessionId }}
      </small>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Circle, Loader2, Minimize2, Power, RefreshCw, RotateCw, Square, SquareArrowOutUpRight, Terminal as TerminalIcon, Trash2, TriangleAlert } from 'lucide-vue-next'
import { ref, shallowRef, computed, inject, onMounted, onBeforeUnmount, nextTick, watch, type Component } from 'vue'
import '@xterm/xterm/css/xterm.css'
import { useRoute } from 'vue-router'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useSessionControlTexts } from '../../composables/useSessionControlTexts'
import { useTranslations } from '../../composables/useTranslations'
import { useNotification } from '../../composables/useNotification'
import { useEndStateConfig, type EndStateReason, type EndStateActionKey } from '../../composables/useEndStateConfig'
import { getTerminalTheme } from '../../utils/terminalTheme'
import { terminalKeyHandler } from '../../utils/terminalShortcuts'
import { apiWebSocketUrl, webSocketAuthProtocols } from '../../utils/webSocketAuth'
import { canConnectToTerminal, isSessionActive, preConnectError, sessionHasNetwork, sessionCanExposePorts } from '../../utils/sessionState'
import { terminalService } from '../../services/domain/terminal/terminalService'
import { openLocalConsole, openRelayedConsole } from '../../services/domain/terminal/localMachine'
import type { ConsoleSocket } from '../../services/domain/terminal/localConsoleSocket'
import type { ConsoleRoute } from '../../types/runRuntime'
import { RELAY_NO_MACHINE } from '../../services/domain/terminal/localConsoleRelay'
import {
  createSupervisionMessageHandler,
  initialSupervisionState,
  type SupervisionState
} from '../../services/domain/terminal/supervisionProtocol'
import LabCard from '../Lab/LabCard.vue'
import { TERMINAL_TOOLS_TARGET } from './terminalToolsTarget'
import Button from '../UI/Button.vue'
import RecordingIndicator from './RecordingIndicator.vue'
import NetworkIndicator from './NetworkIndicator.vue'
import SessionCountdown from './SessionCountdown.vue'
import TerminalEndStateOverlay from './TerminalEndStateOverlay.vue'
import SupervisionChip from './SupervisionChip.vue'
import TerminalZoomControl from './TerminalZoomControl.vue'
import { useTerminalZoom } from '../../composables/useTerminalZoom'
import { useKeyboardInset } from '../../composables/useKeyboardInset'
import { fontSizeToFit } from '../../utils/terminalFit'
import ExposedPortsChip from './ExposedPortsChip.vue'
import TerminalKeysBar from './TerminalKeysBar.vue'
import { deviceClass } from '../../services/domain/terminal/localMachineFit'
import { keySequence, withCtrl, type PhoneKey } from '../../utils/phoneKeys'

interface SessionInfo {
  session_id: string
  console_url?: string
  expires_at?: string
  state?: string
  // JSON string of enabled features (e.g. `{"network":true}`). Drives the
  // internet-access indicator via sessionHasNetwork().
  composed_features?: string
  // A trainer cut the session's internet (#384).
  network_disabled?: boolean
}

interface Props {
  // Session identification - provide either sessionId or sessionInfo
  sessionId?: string | null
  sessionInfo?: SessionInfo | null
  // Display options
  showHeader?: boolean
  showFooter?: boolean
  hideControls?: boolean
  // The card's last line: the session's id and state. Off where learners must
  // not meet the word "session" (the public challenges).
  showSessionLine?: boolean
  autoConnect?: boolean
  isRecording?: boolean
  showStopButton?: boolean
  isStopping?: boolean
  // When false, the Stop button is rendered but disabled: a scenario run still
  // being set up would fail its setup if stopped.
  canStop?: boolean
  // Destroy = irreversible removal of the container + disk. Available for
  // any active session (ephemeral OR persistent) so the user can terminate
  // early instead of waiting for expiry.
  showDestroyButton?: boolean
  isDestroying?: boolean
  // Layout options
  useSettingsCard?: boolean
  title?: string
  // The header's name for the terminal in place of its session id: a lab
  // machine's own window (TerminalPage).
  label?: string
  icon?: Component
  fullHeight?: boolean
  // End-of-session state (when set, shows state-aware overlay instead of error)
  endReason?: 'completed' | 'abandoned' | 'expired' | 'stopped' | 'revoked' | 'setup_failed' | ''
  // Whether this terminal was part of a scenario (affects navigation in end-state)
  hasScenario?: boolean
  // Whether the running scenario arms crash traps. This mirrors
  // Scenario.CrashTraps, the same field ocf-core's EndCrashTrapRun gates on —
  // deliberately the same predicate rather than a lookalike, because a
  // SIGKILLed shell only ends a run for a crash-trap scenario. Anywhere else
  // (an ordinary terminal, or a scenario without traps) a killed shell is just
  // a killed shell and the session stays alive.
  scenarioCrashTraps?: boolean
  // Public port exposure chip in the header. The parent decides where it
  // belongs (plain terminals, scenarios that allow it); the chip itself hides
  // when the backend says the feature is not for this session.
  exposedPortsEnabled?: boolean
  // Header button moving the console to its own window ('out') or, in that
  // window, back into the page ('in'). The parent does the moving.
  popMode?: 'out' | 'in'
  // How this console reaches its machine, as ocf-core says (describeRun):
  // through ocf-core's proxy (the default), or in the page that runs it.
  consoleRoute?: ConsoleRoute
  // An in-page machine runs in another tab (the run page): this window's
  // console reaches it through that tab (a popped-out terminal).
  relayed?: boolean
}

const emit = defineEmits<{
  stop: []
  destroy: []
  'session-warning': [level: 'info' | 'warning' | 'danger']
  'session-expired': []
  // The platform stopped the session (close code 4300). The page owns what
  // comes next — the paused banner and its Resume.
  'session-stopped': []
  pop: []
}>()

const props = withDefaults(defineProps<Props>(), {
  sessionId: null,
  sessionInfo: null,
  showHeader: true,
  showFooter: false,
  hideControls: false,
  showSessionLine: true,
  autoConnect: true,
  isRecording: false,
  showStopButton: false,
  isStopping: false,
  canStop: true,
  showDestroyButton: false,
  isDestroying: false,
  useSettingsCard: false,
  title: 'Console Terminal',
  icon: undefined,
  fullHeight: true,
  endReason: '',
  hasScenario: false,
  scenarioCrashTraps: false,
  exposedPortsEnabled: false
})

// The machine runs in a page, not on a server: its console opens there, and
// tt-backend has nothing to sync about it.
const inPage = computed(() => props.consoleRoute?.kind === 'in_page')

// Translations
const { t } = useTranslations({
  en: {
    terminal: {
      reconnect: 'Reconnect',
      rebootingTitle: 'The machine is restarting',
      rebootingText: 'The terminal reconnects on its own as soon as the machine is back.',
      connected: 'Connected',
      disconnected: 'Disconnected',
      starting: 'Starting…',
      connecting: 'Connecting...',
      status: 'Status',
      state: { running: 'Running', starting: 'Starting', stopped: 'Stopped', deleted: 'Deleted' },
      websocketConnected: 'Connected',
      websocketDisconnected: 'Disconnected',
      initializingTerminal: 'Initializing terminal...',
      loadingModules: 'Loading xterm.js modules...',
      terminalInitialized: 'Terminal initialized, connecting...',
      sessionMissing: 'Session ID missing',
      terminalNotInitialized: 'Terminal not initialized or session missing',
      connectionError: 'Connection Error',
      errorInitialization: 'Initialization Error',
      errorInitializationMessage: 'Unable to load the terminal. Please check that xterm.js dependencies are installed.',
      xtermLoadError: 'Unable to load xterm.js: {message}',
      authenticationFailed: 'Authentication failed. Please log in again.',
      connectionClosed: 'Connection closed ({code}): {reason}',
      connectionClosedNoReason: 'Connection closed ({code}): Unknown reason',
      localMachineUnavailable: 'This lab runs on a machine in your browser, and your browser could not start it ({reason}). Use a recent version of Chrome, Edge or Firefox.',
      localMachineNotHere: 'This terminal shows the machine of a lab that runs in your browser, in the lab\'s page. Open that page, then reconnect.',
      websocketError: 'Connection error. Check your authentication.',
      connectionFailed: 'Unable to connect: {message}',
      sessionExpired: 'This session has expired. Please start a new terminal session.',
      sessionEnded: 'This session has ended. Please start a new terminal session.',
      commandNotFound: 'The terminal shell could not start: the command was not found inside the container. The container image may be missing the required shell (e.g., bash). Please contact an administrator.',
      permissionDenied: 'The terminal shell could not start: permission denied. The command exists but is not executable. Please contact an administrator.',
      execFailed: 'The terminal shell encountered an error (code {code}). Please try again or contact an administrator.',
      sessionInfoError: 'Unable to verify session: {message}',
      retry: 'Retry',
      reloadPage: 'Reload Page',
      popOut: 'Open the terminal in its own window',
      popIn: 'Put the terminal back in the page',
      supervisionWatched: 'A trainer is watching this session',
      supervisionControlled: 'A trainer is typing in your terminal',
    }
  },
  fr: {
    terminal: {
      reconnect: 'Reconnecter',
      rebootingTitle: 'La machine redémarre',
      rebootingText: 'Le terminal se reconnecte tout seul dès que la machine est revenue.',
      connected: 'Connecté',
      disconnected: 'Déconnecté',
      starting: 'Démarrage…',
      connecting: 'Connexion...',
      status: 'Statut',
      state: { running: 'En cours', starting: 'Démarrage', stopped: 'Arrêté', deleted: 'Supprimé' },
      websocketConnected: 'Connecté',
      websocketDisconnected: 'Déconnecté',
      initializingTerminal: 'Initialisation du terminal...',
      loadingModules: 'Chargement des modules xterm.js...',
      terminalInitialized: 'Terminal initialisé, connexion en cours...',
      sessionMissing: 'ID de session manquant',
      terminalNotInitialized: 'Terminal non initialisé ou session manquante',
      connectionError: 'Erreur de connexion',
      errorInitialization: 'Erreur d\'initialisation',
      errorInitializationMessage: 'Impossible de charger le terminal. Vérifiez que les dépendances xterm.js sont installées.',
      xtermLoadError: 'Impossible de charger xterm.js: {message}',
      authenticationFailed: 'Authentification échouée. Veuillez vous reconnecter.',
      connectionClosed: 'Connexion fermée ({code}): {reason}',
      connectionClosedNoReason: 'Connexion fermée ({code}): Raison inconnue',
      localMachineUnavailable: 'Ce lab s\'exécute sur une machine dans votre navigateur, et votre navigateur n\'a pas pu la démarrer ({reason}). Utilisez une version récente de Chrome, Edge ou Firefox.',
      localMachineNotHere: 'Ce terminal affiche la machine d\'un lab qui tourne dans votre navigateur, dans la page du lab. Ouvrez cette page, puis reconnectez-vous.',
      websocketError: 'Erreur de connexion. Vérifiez votre authentification.',
      connectionFailed: 'Impossible de se connecter: {message}',
      sessionExpired: 'Cette session a expiré. Veuillez démarrer une nouvelle session de terminal.',
      sessionEnded: 'Cette session est terminée. Veuillez démarrer une nouvelle session de terminal.',
      commandNotFound: 'Le terminal n\'a pas pu démarrer : la commande est introuvable dans le conteneur. L\'image du conteneur ne contient peut-être pas le shell requis (ex: bash). Veuillez contacter un administrateur.',
      permissionDenied: 'Le terminal n\'a pas pu démarrer : permission refusée. La commande existe mais n\'est pas exécutable. Veuillez contacter un administrateur.',
      execFailed: 'Le terminal a rencontré une erreur (code {code}). Veuillez réessayer ou contacter un administrateur.',
      sessionInfoError: 'Impossible de vérifier la session: {message}',
      retry: 'Réessayer',
      reloadPage: 'Recharger la Page',
      popOut: 'Ouvrir le terminal dans une fenêtre séparée',
      popIn: 'Remettre le terminal dans la page',
      recording: 'REC',
      recordingTooltip: 'Les commandes sont enregistrées',
      supervisionWatched: 'Un formateur observe cette session',
      supervisionControlled: 'Un formateur écrit dans votre terminal',
    }
  }
})

const { showError: showErrorNotification } = useNotification()
const route = useRoute()
const userStore = useCurrentUserStore()

// End state configuration (shared composable)
const { getEndStateConfig } = useEndStateConfig()

// Runtime end-state, driven by events inside this component rather than by the
// parent's props.endReason (which reflects backend status). Set to 'disconnected'
// when the WebSocket closes after a successful connection (shell exit /
// connection lost) — a recoverable state offering Reconnect / End Session — and
// to 'stopped' once the user ends the session from that overlay. Cleared on a
// successful (re)connect.
const runtimeEndReason = ref<EndStateReason | ''>('')

// A completed run leaves its machine running. Continue on the overlay sets this,
// and the overlay stays away for as long as the machine runs.
const continuedAfterCompletion = ref(false)
const isMachineRunning = computed(() => isSessionActive(sessionInfo.value))

// The reason actually rendered by the overlay: the runtime end-state takes
// precedence over the prop-driven end reason.
const effectiveEndReason = computed<EndStateReason | ''>(() => {
  const sessionEnd = props.endReason === 'completed' && continuedAfterCompletion.value && isMachineRunning.value
    ? ''
    : props.endReason
  // A shell the learner left matters less than the session's own end.
  if (runtimeEndReason.value === 'shell_exited') return sessionEnd || 'shell_exited'
  return runtimeEndReason.value || sessionEnd
})

const sessionControls = useSessionControlTexts()
const stopTitle = computed(() => sessionControls.stopTitle(props.canStop))

const activeEndState = computed(() => {
  const reason = effectiveEndReason.value
  if (!reason) return null
  return getEndStateConfig(reason as EndStateReason, {
    hasScenario: props.hasScenario,
    canContinue: isMachineRunning.value
  }) ?? null
})

// State
const terminal = ref<any>(null)
const terminalRef = ref<HTMLElement | null>(null)
// Shallow: the handlers compare their socket with it, which a reactive proxy
// would never equal.
const socket = shallowRef<ConsoleSocket | null>(null)
const isWsOpen = ref(false)
const isConnecting = ref(false)
const showReconnectButton = ref(false)
const isEndingSession = ref(false)
const error = ref('')
const loadingMessage = ref(t('terminal.initializingTerminal'))
const fetchedSessionInfo = ref<SessionInfo | null>(null)

// A handshake rejected before the session was established is usually transient
// (the composed session's starting→running sync, a proxy blip). Retry silently
// a couple of times before surfacing the error panel — without this, a learner
// whose first connect loses that race stares at a dead terminal until they
// find the Retry button, while the scenario panel sits alive next to it.
const AUTO_RETRY_ATTEMPTS = 2
const AUTO_RETRY_DELAY_MS = 2_000

// tt-backend maps a non-zero shell exit N to close code 4000+N, so a SIGKILLed
// shell (128+9 = 137) arrives as 4137. That is the signal a crash-trap payload
// produces, and the only close code that ends a run.
const SHELL_KILLED_CLOSE_CODE = 4137
// tt-backend closes the console with 4300 ("session_stopped") when the
// platform stops the session. In the 4000-4999 band by allocation only — it
// is not a shell exit status.
const SESSION_STOPPED_CLOSE_CODE = 4300
// `reboot` hangs up the learner's shell (128 + SIGHUP = 129, close code 4129)
// and the machine comes back on its own: the terminal waits for it, trying to
// reconnect every few seconds, and says so instead of showing an error.
const SHELL_HUNG_UP_CLOSE_CODE = 4129
const REBOOT_WAIT_MS = 120_000
const REBOOT_RETRY_DELAY_MS = 3_000
// Until the shell answers again: a console may open before the machine is up.
const rebooting = ref(false)
let rebootDeadline = 0
// The learner left the shell with `exit`, and the machine still runs. Status 0
// closes with 1000 (the browser runtime does so: localConsoleSocket
// closeCodeFor); a bare `exit` after a failed command returns that command's
// status N, which closes with 4000 + N. From 126 up the status means a command
// that could not run or a signal, which the other branches read.
const SHELL_EXITED_CLOSE_CODE = 1000
const LAST_PLAIN_EXIT_CLOSE_CODE = 4125
function isShellExit(code: number): boolean {
  return code === SHELL_EXITED_CLOSE_CODE || (code > 4000 && code <= LAST_PLAIN_EXIT_CLOSE_CODE)
}
let autoRetriesLeft = AUTO_RETRY_ATTEMPTS
let autoRetryTimeout: ReturnType<typeof setTimeout> | null = null

// Supervision indicator state, driven by binary control frames routed through
// routeSupervisionFrame. ocf-core only asks tt-backend for them on a supervisable
// session, so an unsupervised console never shows the chip.
const supervisionState = ref<SupervisionState>(initialSupervisionState())
const supervisionChip = computed(() => {
  if (supervisionState.value.controlled) {
    return { icon: '✋', text: t('terminal.supervisionControlled'), controlled: true }
  }
  if (supervisionState.value.watched) {
    return { icon: '👁', text: t('terminal.supervisionWatched'), controlled: false }
  }
  return null
})

// Disposable for the learner's outgoing-keystroke listener in supervised mode
// (re-created on each (re)connect; disposed to avoid double-sending on reconnect).
let supervisedDataDisposable: { dispose: () => void } | null = null

// xterm.js modules (lazy loaded)
let Terminal: any = null
let FitAddon: any = null
let fitAddon: any = null

// Resize observer
let resizeObserver: ResizeObserver | null = null

// Computed: active session info (prefer prop, fallback to fetched)
const sessionInfo = computed(() => props.sessionInfo || fetchedSessionInfo.value)

// Computed: whether this session has internet access (single source of truth)
const hasNetwork = computed(() => sessionHasNetwork(sessionInfo.value))
const canExpose = computed(() => sessionCanExposePorts(sessionInfo.value))

// Computed: session ID for display and connection
const displaySessionId = computed(() => {
  const id = sessionInfo.value?.session_id || props.sessionId || route.params.sessionId || route.query.sessionId
  // Handle case where route params might be an array
  return Array.isArray(id) ? id[0] : id
})

// Computed: true connection status (WebSocket open AND session running per SSOT)
const isConnected = computed(() =>
  canConnectToTerminal(sessionInfo.value, isWsOpen.value)
)

// Suppress the "Déconnecté" status pill when the user intentionally stopped the
// session (props.isStopping) or when an end-state overlay is already rendered.
// In those windows the disconnect is expected — showing it as a red error
// indicator is noise. Real disconnects (network drop, server crash) still
// surface because isStopping=false and endReason='' in those cases.
const showDisconnectedIndicator = computed(() => {
  if (isConnected.value) return false
  if (props.isStopping) return false
  if (activeEndState.value) return false
  return true
})

// Initialize xterm.js modules
async function initXterm(): Promise<boolean> {
  if (terminal.value) return true

  loadingMessage.value = t('terminal.loadingModules')

  try {
    const [xtermModule, fitModule] = await Promise.all([
      import('@xterm/xterm'),
      import('@xterm/addon-fit'),
      // xterm measures a cell once, at open: the font must be there by then.
      document.fonts?.load(`${BASE_FONT_SIZE}px "JetBrains Mono"`).catch(() => [])
    ])

    Terminal = xtermModule.Terminal
    FitAddon = fitModule.FitAddon

    // Create terminal instance
    terminal.value = new Terminal({
      cursorBlink: true,
      fontFamily: '"JetBrains Mono", "Cascadia Code", "Fira Code", "SF Mono", Monaco, Menlo, "DejaVu Sans Mono", monospace',
      fontSize: BASE_FONT_SIZE * zoom.value,
      rows: 24,
      cols: 80,
      theme: getTerminalTheme(),
      scrollback: 1000,
      // No convertEol: the shell's PTY already sends CRLF. Turning a bare LF into
      // CRLF breaks full-screen programs that move down a row with LF — tmux split
      // panes lost their first column and could not be cleared.
      convertEol: false
    })

    fitAddon = new FitAddon()
    terminal.value.loadAddon(fitAddon)
    const term = terminal.value
    term.attachCustomKeyEventHandler(terminalKeyHandler(() => term.getSelection()))
    if (onTouchDevice) term.onCursorMove(keepCursorLineInView)

    error.value = ''
    return true
  } catch (err: any) {
    console.error('Error initializing xterm.js:', err)
    error.value = t('terminal.xtermLoadError', { message: err.message })
    if (props.useSettingsCard) {
      showErrorNotification(
        t('terminal.errorInitializationMessage'),
        t('terminal.errorInitialization')
      )
    }
    return false
  }
}

// Initialize terminal in the DOM
async function initializeTerminal() {
  // Ensure xterm is initialized
  if (!terminal.value) {
    const success = await initXterm()
    if (!success) return
  }

  if (!displaySessionId.value) {
    error.value = t('terminal.sessionMissing')
    return
  }

  await nextTick()

  if (!terminalRef.value) return

  // Close existing WebSocket if any
  if (socket.value) {
    socket.value.close()
    socket.value = null
  }

  // Open terminal in the DOM (only once)
  if (!terminal.value.element) {
    terminal.value.open(terminalRef.value)

    // Wait for the container to receive its final dimensions from CSS
    await new Promise<void>(resolve => {
      const ro = new ResizeObserver(() => { ro.disconnect(); resolve() })
      ro.observe(terminalRef.value!)
    })
    fitTerminal()

    // Setup resize observer
    setupResizeObserver()
  }

  loadingMessage.value = t('terminal.terminalInitialized')

  // Establish WebSocket connection
  await connectToTerminal()
}

// Resize handling
let resizeTimeout: ReturnType<typeof setTimeout> | null = null

// Re-entrancy guard. A fit resizes the very element the observer watches, so
// an unguarded observer answers its own callback.
let isFitting = false

// Refit only when the character grid would genuinely change, and never in
// response to our own resize.
//
// Without the guards the console shrinks while the learner works, which is
// what they actually see: output fills the viewport, xterm's scrollbar
// appears, the usable width drops by the scrollbar's width, fit() recomputes
// one column fewer, that reflow moves the content again, and the observer
// fires once more. The grid walks a column smaller every time history grows.
// The size must only ever follow something the user did — resizing the window,
// opening a panel — never the arrival of output.
function fitTerminal() {
  // While a trainer holds the hand, the grid is theirs: see the watch below.
  if (!fitAddon || !terminal.value || isFitting || supervisionState.value.controlled) return
  // A hidden or squeezed panel (another machine's tab, a folded console)
  // measures 0 px: fitting it would send the shell a grid of a few columns.
  // The panel's own resize, when it shows, fits it.
  const box = terminalRef.value
  if (!box || !box.clientWidth || !box.clientHeight) return

  // Skipping a fit that would change nothing is an optimisation, not the
  // contract: an addon without proposeDimensions still has to be able to fit,
  // or the console never sizes itself and never connects.
  if (typeof fitAddon.proposeDimensions === 'function') {
    const proposed = fitAddon.proposeDimensions()
    if (!proposed || !proposed.cols || !proposed.rows) return
    if (proposed.cols === terminal.value.cols && proposed.rows === terminal.value.rows) return
  }

  isFitting = true
  try {
    fitAddon.fit()
  } finally {
    // Released a frame later so the guard is still up when the observer
    // delivers the callback our own fit just generated.
    requestAnimationFrame(() => { isFitting = false })
  }
}

// The terminal's state in words; a state this list does not know shows as sent.
const KNOWN_STATES = ['running', 'starting', 'stopped', 'deleted']
function stateLabel(state?: string): string {
  return state && KNOWN_STATES.includes(state) ? t(`terminal.state.${state}`) : state ?? ''
}

// In a lab run of several machines, the run's bar holds this console's tools.
const toolsTargetOf = inject(TERMINAL_TOOLS_TARGET, null)
const toolsTarget = computed(() => toolsTargetOf?.(props.sessionInfo?.session_id ?? '') ?? null)

const BASE_FONT_SIZE = 14
const { zoom } = useTerminalZoom()

// A bigger font means fewer columns: the refit sends the new size to the shell,
// like zooming a desktop terminal.
watch(zoom, (level) => {
  // While a trainer sizes the terminal, the grid is theirs; the zoom applies on release.
  if (!terminal.value || supervisionState.value.controlled) return
  terminal.value.options.fontSize = BASE_FONT_SIZE * level
  fitTerminal()
})

// While a trainer holds the hand and sizes the terminal from their own view, this
// window shows their grid, the font giving way if it is larger than the window.
// On release the window refits, which sends its own size back.
watch(
  () => [supervisionState.value.controlled, supervisionState.value.cols, supervisionState.value.rows] as const,
  ([controlled, cols, rows], [wasControlled]) => {
    const term = terminal.value
    if (!term) return
    if (controlled && cols && rows) {
      if (term.cols !== cols || term.rows !== rows) term.resize(cols, rows)
      const size = fontSizeToFit(term, BASE_FONT_SIZE * zoom.value)
      if (size !== null) term.options.fontSize = size
    } else if (wasControlled && !controlled) {
      term.options.fontSize = BASE_FONT_SIZE * zoom.value
      fitTerminal()
    }
  }
)

function handleResize() {
  if (resizeTimeout) clearTimeout(resizeTimeout)
  resizeTimeout = setTimeout(fitTerminal, 100)
}

function setupResizeObserver() {
  if (terminalRef.value && window.ResizeObserver) {
    // Debounced through handleResize like the window listener: a container
    // animating to its final size would otherwise fit on every frame.
    resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(terminalRef.value)
  }
  window.addEventListener('resize', handleResize)
}

// Socket wiring. Incoming TEXT frames are written to xterm; incoming BINARY frames
// are control metadata that update the learner indicator and are never written to
// the shell. ocf-core, not this client, decides whether a console carries them, so
// every console is wired this way. Outgoing keystrokes are forwarded as TEXT frames.
function attachSocket() {
  if (!socket.value || socket.value.readyState !== WebSocket.OPEN) return

  // Deliver binary control frames as ArrayBuffer so we can distinguish them from
  // text output synchronously in onmessage.
  socket.value.binaryType = 'arraybuffer'
  supervisionState.value = initialSupervisionState()

  socket.value.onmessage = createSupervisionMessageHandler({
    getState: () => supervisionState.value,
    setState: (state) => { supervisionState.value = state },
    onTerminal: (text) => { terminal.value?.write(text, onShellAnswer) }
  })

  // Forward the learner's keystrokes to the shell as TEXT frames. Re-created on
  // each (re)connect; dispose the previous listener to avoid double-sending.
  if (supervisedDataDisposable) {
    try { supervisedDataDisposable.dispose() } catch { /* not yet loaded */ }
    supervisedDataDisposable = null
  }
  supervisedDataDisposable = terminal.value.onData((typed: string) => {
    const data = ctrlHeld.value ? withCtrl(typed) : typed
    ctrlHeld.value = false
    if (socket.value && socket.value.readyState === WebSocket.OPEN) {
      socket.value.send(data)
    }
  })
}

// A phone keyboard has no Ctrl, Esc, Tab or arrows: the card gives them.
const onTouchDevice = deviceClass() !== 'desktop'
const ctrlHeld = ref(false)
const keyboardInset = useKeyboardInset()
const typingInTerminal = ref(false)
const keyboardOverTerminal = computed(() => typingInTerminal.value && keyboardInset.value > 0)

// xterm keeps its input box on the cursor's cell: bringing the box into view
// brings the line being typed, above the docked keys (its scroll margin).
function keepCursorLineInView() {
  if (!keyboardOverTerminal.value) return
  requestAnimationFrame(() => terminal.value?.textarea?.scrollIntoView({ block: 'nearest' }))
}
watch(keyboardOverTerminal, keepCursorLineInView)

// Through xterm's input, so the key reaches the shell as a typed one does.
function pressKey(key: PhoneKey) {
  const term = terminal.value
  term?.input(keySequence(key, term.modes.applicationCursorKeysMode), true)
}

// Resolves once xterm has parsed everything written so far.
function xtermDrained(): Promise<void> {
  return new Promise(resolve => terminal.value ? terminal.value.write('', resolve) : resolve())
}

// Connect to terminal via WebSocket
async function connectToTerminal() {
  if (!displaySessionId.value || !terminal.value) {
    error.value = t('terminal.terminalNotInitialized')
    return
  }

  isConnecting.value = true
  error.value = ''

  try {
    // Check if session is connectable BEFORE attempting connection
    const errKey = preConnectError(sessionInfo.value)
    if (errKey) {
      error.value = t(`terminal.${errKey}`)
      isConnecting.value = false
      return
    }

    // Close existing connection
    if (socket.value) {
      socket.value.close()
      socket.value = null
    }

    const token = userStore.secretToken
    const wsUrl = apiWebSocketUrl(`/terminals/${displaySessionId.value}/console?width=${terminal.value.cols}&height=${terminal.value.rows}`)
    if (!token) {
      console.warn('No authentication token available for WebSocket connection')
    }

    // Create WebSocket connection. A local machine's console behaves as one
    // (LocalConsoleSocket), so nothing below this line knows the difference.
    const openConsole = props.relayed ? openRelayedConsole : openLocalConsole
    const opened: ConsoleSocket = inPage.value
      ? openConsole(String(displaySessionId.value), terminal.value.cols, terminal.value.rows, xtermDrained)
      : new WebSocket(wsUrl, webSocketAuthProtocols(token))
    socket.value = opened

    socket.value.onopen = () => {
      isWsOpen.value = true
      isConnecting.value = false
      showReconnectButton.value = false
      autoRetriesLeft = AUTO_RETRY_ATTEMPTS
      runtimeEndReason.value = ''
      error.value = ''

      // Clear old terminal content before attaching new session
      terminal.value.reset()

      attachSocket()

      // Send resize events to backend as binary WebSocket frames
      // so the container PTY dimensions stay in sync with the browser
      terminal.value.onResize(({ cols, rows }: { cols: number; rows: number }) => {
        // While a trainer holds the hand, their view sizes the terminal.
        if (supervisionState.value.controlled) return
        if (socket.value && socket.value.readyState === WebSocket.OPEN) {
          const msg = JSON.stringify({ type: 'resize', cols, rows })
          socket.value.send(new TextEncoder().encode(msg))
        }
      })

      // Focus terminal
      terminal.value.focus()
    }

    socket.value.onclose = (event) => {
      // A close from a socket we already discarded must not touch state: it
      // fires asynchronously AFTER cleanup()/reconnect() closed it, and the
      // never-opened case would otherwise fall into the auto-retry branch —
      // scheduling a reconnect on an unmounted component (zombie socket).
      if (opened !== socket.value) return

      const wasConnected = isWsOpen.value
      isWsOpen.value = false
      isConnecting.value = false

      if (wasConnected && event.code === SHELL_HUNG_UP_CLOSE_CODE && !rebooting.value) {
        rebooting.value = true
        rebootDeadline = Date.now() + REBOOT_WAIT_MS
      }
      if (rebooting.value) {
        waitForTheMachineToComeBack()
        return
      }

      // A SIGKILLed shell ends a crash-trap run: ocf-core abandons the scenario
      // session server-side and stops the terminal, so there is nothing left to
      // reconnect to and the generic "environment is still running" copy would
      // be a lie. Matched on 4137 exactly, never on the 4000-4999 band — 4001
      // is a learner typing `exit 1`, 4143 a graceful SIGTERM teardown, and
      // both must stay ordinary exits. ocf-core's IsShellKilledCloseCode makes
      // the same narrow check; keep the two in step.
      //
      // Gated on the scenario's own crash_traps, the same field EndCrashTrapRun
      // decides on server-side. The browser receives 4137 for ANY killed shell,
      // so a looser gate would announce a run over while the session is still
      // very much alive.
      if (event.code === SHELL_KILLED_CLOSE_CODE && props.scenarioCrashTraps) {
        runtimeEndReason.value = 'run_over'
        showReconnectButton.value = false
        error.value = ''
      } else if (event.code === SESSION_STOPPED_CLOSE_CODE) {
        // The learner's Stop, an idle or TTL auto-stop: the session is paused,
        // not broken, so no shell error is shown.
        runtimeEndReason.value = 'stopped'
        showReconnectButton.value = false
        error.value = ''
        emit('session-stopped')
      } else if (wasConnected && isShellExit(event.code)) {
        runtimeEndReason.value = 'shell_exited'
        showReconnectButton.value = false
        error.value = ''
      // Handle container exec errors from tt-backend (custom close codes 4000-4999)
      } else if (event.code === 4127) {
        error.value = t('terminal.commandNotFound')
        showReconnectButton.value = false
      } else if (event.code === 4126) {
        error.value = t('terminal.permissionDenied')
        showReconnectButton.value = false
      } else if (event.code >= 4000 && event.code <= 4999) {
        error.value = t('terminal.execFailed', { code: event.code - 4000 })
        showReconnectButton.value = false
      // Handle authentication failures
      } else if (event.code === 1008) {
        error.value = t('terminal.authenticationFailed')
        showReconnectButton.value = true
        if (props.useSettingsCard) {
          showErrorNotification(
            t('terminal.authenticationFailed'),
            t('terminal.connectionError')
          )
        }
      } else if (inPage.value && event.reason === RELAY_NO_MACHINE) {
        // A popped-out terminal whose run page is not open in this browser.
        error.value = t('terminal.localMachineNotHere')
        showReconnectButton.value = true
      } else if (inPage.value && !wasConnected) {
        // The browser could not start the machine (no JSPI, not enough
        // memory, the image unreachable): retrying behind the learner's back
        // would only fail again. Said plainly, with the browser's reason.
        error.value = t('terminal.localMachineUnavailable', { reason: event.reason || String(event.code) })
        showReconnectButton.value = true
      } else if (wasConnected) {
        // WebSocket closed while session was active = shell exited or connection
        // lost. The environment is usually still running, so surface the
        // recoverable "disconnected" end-state (Reconnect / End Session) instead
        // of a dead-end error.
        runtimeEndReason.value = 'disconnected'
        showReconnectButton.value = false
        error.value = ''
      } else if (autoRetriesLeft > 0) {
        // Connection failed before the session was established — retry
        // silently first; only surface the error once retries are exhausted.
        autoRetriesLeft--
        error.value = ''
        showReconnectButton.value = false
        isConnecting.value = true
        autoRetryTimeout = setTimeout(() => {
          autoRetryTimeout = null
          connectToTerminal()
        }, AUTO_RETRY_DELAY_MS)
      } else {
        // Connection failed before session was established - offer reconnect
        error.value = event.reason
          ? t('terminal.connectionClosed', { code: event.code, reason: event.reason })
          : t('terminal.connectionClosedNoReason', { code: event.code })
        showReconnectButton.value = true
      }

      // Sync session status with backend after WebSocket closes. tt-backend
      // knows nothing of a machine in the browser: nothing to sync.
      const sessionId = displaySessionId.value
      if (sessionId && !inPage.value) {
        setTimeout(async () => {
          try {
            await terminalService.syncSession(sessionId)
          } catch (syncErr) {
            console.warn('Failed to sync session after close:', syncErr)
          }
        }, 2000)
      }
    }

    socket.value.onerror = (err) => {
      if (opened !== socket.value) return
      // A console tried while the machine restarts fails; its close retries.
      if (rebooting.value) return
      console.error('WebSocket error:', err)
      isWsOpen.value = false
      isConnecting.value = false
      showReconnectButton.value = true
      error.value = t('terminal.websocketError')
    }

  } catch (err: any) {
    console.error('Error connecting:', err)
    isConnecting.value = false
    error.value = t('terminal.connectionFailed', { message: err.message })
    if (props.useSettingsCard) {
      showErrorNotification(
        t('terminal.connectionFailed', { message: err.message }),
        t('terminal.connectionError')
      )
    }
  }
}

// Reload the page
function reloadPage() {
  window.location.reload()
}

// Handle an action button emitted by the end-state overlay (Reconnect / End Session / Continue).
function handleEndStateAction(key: EndStateActionKey) {
  if (key === 'reconnect') {
    runtimeEndReason.value = ''
    reconnect()
  } else if (key === 'endSession') {
    endSession()
  } else if (key === 'continue') {
    continuedAfterCompletion.value = true
    nextTick(() => terminal.value?.focus())
  }
}

// End the still-running environment from the disconnect end-state, then show the
// standard "stopped" end-state. Best-effort: we transition to 'stopped' even if
// the stop request fails, so the user is never stuck on the disconnect overlay.
async function endSession() {
  if (isEndingSession.value) return
  const sessionId = displaySessionId.value
  isEndingSession.value = true
  try {
    if (sessionId) {
      await terminalService.stopSession(sessionId)
    }
  } catch (err) {
    console.error('Error ending session from disconnect overlay:', err)
  } finally {
    isEndingSession.value = false
    runtimeEndReason.value = 'stopped'
    // Same event as a platform stop for the page, which owns the Resume.
    emit('session-stopped')
  }
}

// Reconnect terminal
async function reconnect() {
  if (socket.value) {
    socket.value.close()
  }

  // Sync and re-fetch session info to get current backend status. tt-backend
  // knows nothing of a machine in the browser: nothing to sync.
  if (displaySessionId.value && !inPage.value) {
    try {
      await terminalService.syncSession(displaySessionId.value)
    } catch (err: any) {
      console.warn('Could not sync session:', err)
    }
  }

  await connectToTerminal()
}

// Retry on error — a deliberate click re-arms the silent auto-retry budget
async function retry() {
  error.value = ''
  autoRetriesLeft = AUTO_RETRY_ATTEMPTS
  if (!terminal.value) {
    await initXterm()
  }
  await connectToTerminal()
}

// Session countdown event handlers
function handleSessionWarning(level: 'info' | 'warning' | 'danger') {
  emit('session-warning', level)
}

function handleSessionExpired() {
  // Discard before closing so the async onclose sees a stale socket and
  // cannot auto-retry a connection to an expired session.
  if (socket.value) {
    const ws = socket.value
    socket.value = null
    ws.close()
  }
  emit('session-expired')
}

// Cleanup
// One more reconnect while the machine restarts; past the wait, the
// ordinary "disconnected" end state offers Reconnect / End session.
function waitForTheMachineToComeBack() {
  error.value = ''
  showReconnectButton.value = false
  if (Date.now() > rebootDeadline) {
    rebooting.value = false
    runtimeEndReason.value = 'disconnected'
    return
  }
  autoRetryTimeout = setTimeout(() => {
    autoRetryTimeout = null
    connectToTerminal()
  }, REBOOT_RETRY_DELAY_MS)
}

function cleanup() {
  window.removeEventListener('resize', handleResize)
  rebooting.value = false
  if (autoRetryTimeout) {
    clearTimeout(autoRetryTimeout)
    autoRetryTimeout = null
  }
  if (resizeTimeout) {
    clearTimeout(resizeTimeout)
    resizeTimeout = null
  }
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }

  if (socket.value) {
    socket.value.close()
    socket.value = null
  }

  if (supervisedDataDisposable) {
    try {
      supervisedDataDisposable.dispose()
    } catch {
      // Listener may not be fully loaded yet
    }
    supervisedDataDisposable = null
  }

  // Dispose addons before terminal to avoid "addon not loaded" errors
  if (fitAddon) {
    try {
      fitAddon.dispose()
    } catch {
      // Addon may not be fully loaded yet
    }
    fitAddon = null
  }

  if (terminal.value) {
    try {
      terminal.value.dispose()
    } catch (err) {
      console.error('Error disposing terminal:', err)
    }
    terminal.value = null
  }
}

// Watch for sessionInfo changes
watch(() => props.sessionInfo, async (newSessionInfo, oldSessionInfo) => {
  if (newSessionInfo && newSessionInfo.session_id !== oldSessionInfo?.session_id) {
    await initializeTerminal()
  }
}, { immediate: false })

// A held console (a scenario run still running its setup) connects once the
// hold is lifted, so its shell starts with the environment the setup built.
watch(() => props.autoConnect, (autoConnect, wasAutoConnect) => {
  if (autoConnect && !wasAutoConnect && !socket.value) initializeTerminal()
})

// Ctrl+W deletes a word in the shell, but the browser closes the tab before the
// page sees the key. Asking before leaving a live console is the only catch.
function confirmLeavingLiveConsole(event: BeforeUnloadEvent) {
  if (!isConnected.value) return
  event.preventDefault()
  event.returnValue = ''
}

onMounted(async () => {
  window.addEventListener('beforeunload', confirmLeavingLiveConsole)
  if (!displaySessionId.value) {
    error.value = t('terminal.sessionMissing')
    return
  }

  try {
    await initXterm()
    if (props.autoConnect) {
      await initializeTerminal()
    }
  } catch (err) {
    console.error('Error during initialization:', err)
    error.value = t('terminal.errorInitializationMessage')
  }

})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', confirmLeavingLiveConsole)
  cleanup()
})

// A command clicked in a lab's text may open this console: typed before its
// shell has a prompt, it would be lost or echoed twice. It waits for the first
// output, unless the console fails first. Not a held console: there the click
// does nothing, as the setup is still at work.
let shellAnswered = false
let waitingCommand = ''

function pasteText(text: string) {
  if (!shellAnswered && props.autoConnect && !error.value) {
    waitingCommand = text
    return
  }
  terminal.value?.paste(text)
  terminal.value?.focus()
}

function onShellAnswer() {
  shellAnswered = true
  rebooting.value = false
  if (waitingCommand) pasteText(waitingCommand)
  waitingCommand = ''
}

watch(error, failure => {
  if (!failure) return
  waitingCommand = ''
  // An error the restart wait cannot fix must show, not sit behind its notice.
  rebooting.value = false
})

// Expose methods for parent component
defineExpose({
  connect: connectToTerminal,
  disconnect: cleanup,
  reconnect,
  isConnected: () => isConnected.value,
  getSessionId: () => displaySessionId.value,
  pasteText
})
</script>

<style scoped>
/* ========================================
   Standalone Viewer Mode Styles
   ======================================== */
.terminal-viewer {
  width: 100%;
  display: flex;
  flex-direction: column;
  background-color: var(--terminal-bg);
  color: var(--terminal-fg);
  font-family: monospace;
}

.terminal-viewer.terminal-full-height {
  height: 100vh;
}

.ocf-terminal-pop {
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

.ocf-terminal-pop:hover {
  color: var(--color-primary);
  border-color: var(--color-primary);
}

.terminal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-sm) var(--spacing-md);
  background-color: var(--color-bg-secondary);
  border-bottom: var(--border-width-thin) solid var(--color-border-medium);
  flex-shrink: 0;
}

.session-info {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.session-id {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.connection-status {
  font-size: var(--font-size-xs);
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.status-connected {
  color: var(--color-success);
}

.status-disconnected {
  color: var(--color-danger);
}

.terminal-controls {
  display: flex;
  gap: 5px;
}

.terminal-viewer .terminal-container {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.terminal-loading,
.terminal-error {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: var(--color-text-secondary);
}

.terminal-loading p,
.terminal-error p {
  margin: var(--spacing-md) 0;
  font-size: var(--font-size-md);
}

.terminal-error {
  color: var(--color-danger);
  z-index: 100;
  background: var(--color-bg-primary);
}

.terminal-rebooting {
  position: absolute;
  inset: 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  background: var(--color-bg-primary);
  color: var(--color-text-secondary);
}

.terminal-rebooting h3 {
  margin: var(--spacing-md) 0 0;
  color: var(--color-text-primary);
}

.terminal-rebooting p {
  margin: var(--spacing-sm) 0 0;
  font-size: var(--font-size-md);
}

/* The power icon inside a ring that sweeps round, with a slow pulse. */
.terminal-rebooting-ring {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  color: var(--color-primary);
  animation: terminal-rebooting-pulse 1.6s ease-in-out infinite;
}

.terminal-rebooting-ring::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 3px solid var(--color-border-medium);
  border-top-color: var(--color-primary);
  animation: terminal-rebooting-sweep 1s linear infinite;
}

@keyframes terminal-rebooting-sweep {
  to { transform: rotate(360deg); }
}

@keyframes terminal-rebooting-pulse {
  0%, 100% { opacity: 0.55; transform: scale(0.96); }
  50% { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .terminal-rebooting-ring,
  .terminal-rebooting-ring::before {
    animation: none;
  }
}

.terminal-error-actions {
  display: flex;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-md);
}

.terminal-error h3 {
  margin: var(--spacing-md) 0;
  color: var(--color-danger);
}

.terminal-viewer .terminal-footer {
  padding: var(--spacing-sm) var(--spacing-md);
  background-color: var(--color-bg-secondary);
  border-top: var(--border-width-thin) solid var(--color-border-medium);
  text-align: center;
  flex-shrink: 0;
}

/* ========================================
   Lab Card Mode Styles
   ======================================== */
/* The terminal card of the design boards (LabCard): the console in a dark
   rounded box inside the card's padding, its status line under it. */
.ocf-terminal-card-middle {
  flex: 1 1 auto;
  display: flex;
  justify-content: center;
}

.ocf-terminal-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.ocf-terminal-dot {
  width: 10px;
  height: 10px;
  border-radius: var(--border-radius-full);
  background: var(--color-border-medium);
}

.ocf-terminal-status--on { color: var(--color-success-text); }
.ocf-terminal-status--on .ocf-terminal-dot { background: var(--color-success-dot); }
.ocf-terminal-status--off { color: var(--color-danger-text); }
.ocf-terminal-status--off .ocf-terminal-dot { background: var(--color-danger); }

.ocf-terminal-danger {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  min-height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--border-radius-sm);
  background: var(--color-danger);
  color: var(--color-white);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.ocf-terminal-danger:hover:not(:disabled) {
  background: var(--color-danger-hover);
}

.ocf-terminal-danger:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ocf-terminal-statusline {
  margin: 0 12px 12px;
  padding: 8px 12px;
  background: var(--color-bg-sunken);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-sm);
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.ocf-terminal-statusline--on { color: var(--color-success-text); }
.ocf-terminal-statusline--off { color: var(--color-danger-text); }

/* The keys bar's height, kept by its slot while the bar is docked. */
.ocf-terminal-keys-slot {
  height: 2.75rem;
}

.ocf-terminal-keys-slot > .ocf-terminal-keys {
  height: inherit;
}

.terminal-container :deep(.xterm-helper-textarea) {
  scroll-margin-bottom: 3.5rem;
}

.ocf-terminal-keys--docked {
  position: fixed;
  left: 0;
  right: 0;
  z-index: var(--z-index-fixed);
}

.terminal-wrapper {
  flex: 1;
  min-height: 0;
  background-color: var(--terminal-bg);
  position: relative;
  border-radius: var(--border-radius-md);
  overflow: hidden;
}

/* The margin around the text sits on xterm's own element: the fit addon
   subtracts that padding from the container's height, but reads the
   container's height with its own padding in it (border-box), so a padding
   here made it count a row and a half too many, and the prompt went under the
   card's bottom edge. */
.ocf-terminal-card .terminal-wrapper .terminal-container :deep(.xterm) {
  padding: 14px 16px;
}

.terminal-wrapper .terminal-container {
  width: 100%;
  height: 100%;
}

.terminal-wrapper .terminal-container.terminal-full-height {
  height: 100vh;
}

.terminal-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 500px;
  color: var(--color-text-muted);
}

.terminal-placeholder svg {
  margin-bottom: var(--spacing-lg);
  opacity: 0.5;
}

/* ========================================
   Shared Styles
   ======================================== */
.btn {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: var(--font-size-xs);
  border: var(--border-width-thin) solid transparent;
  border-radius: var(--border-radius-sm);
  cursor: pointer;
  text-decoration: none;
  transition: all var(--transition-fast);
}

.btn-sm {
  padding: 3px 6px;
  font-size: 11px;
}

.btn-primary {
  background-color: var(--color-primary);
  color: var(--color-white);
  border-color: var(--color-primary);
}

.btn-warning {
  background-color: var(--color-warning);
  color: var(--color-white);
  border-color: var(--color-warning);
}

.btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

.text-muted {
  color: var(--color-text-muted);
}

.text-success {
  color: var(--color-success);
}

.text-danger {
  color: var(--color-danger);
}

/* ========================================
   Responsive
   ======================================== */
@media (max-width: 768px) {
  .terminal-wrapper {
    min-height: 300px;
  }

  .terminal-wrapper .terminal-container {
    min-height: 300px;
  }

  .terminal-placeholder {
    height: 300px;
  }

  .terminal-header {
    padding: 6px 8px;
  }

  .session-info {
    gap: 10px;
  }

  .session-id {
    font-size: 12px;
  }

  .connection-status {
    font-size: 11px;
  }
}

/* ========================================
   XTerm Integration
   ======================================== */
.terminal-viewer :deep(.xterm),
.terminal-wrapper :deep(.xterm) {
  height: 100% !important;
}
</style>
