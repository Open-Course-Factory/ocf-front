<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */
-->

<template>
  <div class="terminal-session-view" :class="{ 'console-pinned': showsConsole }">
    <!-- Loading state -->
    <div v-if="isLoading" class="loading-section">
      <Loader2 :size="16" class="ocf-spin" aria-hidden="true" />
      <span>{{ t('sessionView.loading') }}</span>
    </div>

    <!-- Error state -->
    <div v-else-if="error" class="error-section">
      <TriangleAlert :size="16" aria-hidden="true" />
      <p>{{ error }}</p>
      <div class="error-actions">
        <router-link :to="backTarget" class="btn btn-secondary">
          <ArrowLeft :size="16" aria-hidden="true" />
          {{ backLabel }}
        </router-link>
      </div>
    </div>

    <!-- Supervisor mode: a class manager watching a learner's terminal -->
    <template v-else-if="supervisorGroup">
      <div class="session-view-nav">
        <router-link :to="backTarget" class="back-link">
          <ArrowLeft :size="16" aria-hidden="true" />
          {{ backLabel }}
        </router-link>
        <div class="ocf-lab-bar-tools">
          <ThemeToggle />
          <LanguageSelector variant="segmented" />
          <AccountMenu />
        </div>
      </div>
      <h2 class="supervisor-learner-name" data-testid="supervisor-learner-name">
        <GraduationCap :size="16" aria-hidden="true" />
        {{ supervisedLearnerName }}
      </h2>
      <div class="supervisor-layout">
        <SupervisionViewer
          v-if="supervisedTerminalState === 'running'"
          :session-id="sessionId"
          :learner-name="supervisedLearnerName"
          class="supervisor-viewer"
        />
        <div v-else class="session-expired-notice">
          <CirclePause :size="16" aria-hidden="true" />
          <span>{{ t('sessionView.supervisedNotRunning') }}</span>
        </div>
        <section v-if="supervisedProgress" class="card supervisor-progress" data-testid="supervisor-progress">
          <div class="card-header">
            <h3>{{ supervisedProgress.scenario_title }}</h3>
          </div>
          <ol class="card-body supervisor-steps">
            <li
              v-for="step in supervisedProgress.steps"
              :key="step.step_order"
              :class="['supervisor-step', `supervisor-step-${step.status}`]"
            >
              <component :is="stepStatusIcon(step.status)" :size="16" aria-hidden="true" />
              <span class="ocf-sr-only">{{ stepStatusWord(step.status) }}</span>
              {{ step.step_title }}
            </li>
          </ol>
        </section>
      </div>
    </template>

    <!-- Session content -->
    <template v-else-if="sessionInfo">
      <!-- The lab's top bar (the boards): the way back, the class and its
           deadline when an assignment brought the run, then the page's tools
           and the account, since a lab page has no app bar. -->
      <div class="session-view-nav" :class="{ 'labinux-bar--one-line': shortBar }" data-testid="lab-bar">
        <router-link :to="backTarget" class="back-link" :title="shortBar ? backLabel : undefined" :aria-label="shortBar ? backLabel : undefined">
          <ArrowLeft :size="16" aria-hidden="true" />
          <span class="labinux-bar-label">{{ backLabel }}</span>
        </router-link>
        <span v-if="runGroup" class="ocf-lab-group" :title="runGroup" data-testid="lab-group">{{ runGroup }}</span>
        <span v-if="runDueAt" class="ocf-lab-deadline" :title="t('sessionView.dueAt', { date: runDueAt })" data-testid="lab-deadline">{{ t('sessionView.dueAt', { date: runDueAt }) }}</span>
        <div class="ocf-lab-bar-tools">
          <ThemeToggle />
          <LanguageSelector variant="segmented" />
          <span ref="runTools" class="labinux-run-tools"></span>
          <button
            v-if="scenarioBriefing && scenarioBriefingText"
            class="labinux-bar-btn"
            :class="{ active: showBriefing && !labRun.preparation }"
            data-testid="briefing-toggle"
            :title="shortBar ? t('sessionView.scenarioBriefing') : undefined"
            :disabled="!!labRun.preparation"
            :aria-expanded="showBriefing && !labRun.preparation"
            @click="toggleBriefing"
          >
            <BookOpen :size="16" aria-hidden="true" />
            <span class="labinux-bar-label">{{ t('sessionView.scenarioBriefing') }}</span>
          </button>
          <!-- A lab run of several machines stops as one: stopping any machine deletes them all. -->
          <button
            v-if="labRun.lab && isSessionActive"
            :class="labRunStop.endsAttempt.value ? 'labinux-bar-btn-danger' : 'labinux-bar-btn'"
            data-testid="lab-stop-btn"
            :title="shortBar ? `${labRunStop.actionLabel.value}. ${labRunStop.hint.value}` : labRunStop.hint.value"
            :disabled="labRun.isProvisioning"
            @click="askDelete(true)"
          >
            <Square :size="16" class="labinux-bar-icon" aria-hidden="true" />
            <span class="labinux-bar-label">{{ labRunStop.actionLabel.value }}</span>
          </button>
          <button
            v-if="workspaceRef?.canAbandon"
            class="labinux-bar-btn-danger"
            data-testid="scenario-abandon-btn"
            :title="shortBar ? `${t('sessionView.abandonScenario')}. ${t('sessionView.abandonHint')}` : t('sessionView.abandonHint')"
            @click="workspaceRef?.abandon()"
          >
            <CircleX :size="16" class="labinux-bar-icon" aria-hidden="true" />
            <span class="labinux-bar-label">{{ t('sessionView.abandonScenario') }}</span>
          </button>
          <AccountMenu />
        </div>
      </div>

      <!-- Recording info notice -->
      <!-- A runtime that records commands says so (command_history); a run
           that hides its machine has no commands to record. -->
      <div v-if="isSessionActive && labRun.descriptor.capabilities.command_history && !labRun.machineHidden && !recordingNoticeDismissed" class="recording-info-notice">
        <div class="recording-notice-content">
          <Video :size="16" aria-hidden="true" />
          <span>{{ t('sessionView.recordingNotice') }}</span>
          <router-link to="/privacy" class="recording-notice-link">{{ t('sessionView.learnMore') }}</router-link>
        </div>
        <button class="recording-notice-dismiss" @click="dismissRecordingNotice" :aria-label="t('sessionView.dismissNotice')">
          {{ t('sessionView.gotIt') }}
        </button>
      </div>


      <!-- A machine in the browser lives as long as its tab: said before it
           happens, and asked again on leaving the page. A By account run the
           quota sent here says so too, in the same place, for this page. -->
      <div v-if="isSessionActive && labRun.descriptor.console.kind === 'in_page' && (!localMachineNoticeDismissed || showsQuotaNotice)" class="recording-info-notice local-machine-notice">
        <div class="recording-notice-content">
          <Laptop :size="16" aria-hidden="true" />
          <span v-if="showsQuotaNotice" data-testid="quota-fallback-notice">{{ t('sessionView.quotaFallbackNotice') }}</span>
          <span v-if="!localMachineNoticeDismissed">{{ labRun.machineNames.length > 1 ? t('sessionView.localMachinesNotice', { n: labRun.machineNames.length }) : t('sessionView.localMachineNotice') }}</span>
        </div>
        <button class="recording-notice-dismiss" @click="dismissLocalMachineNotice" :aria-label="t('sessionView.dismissLocalMachineNotice')">
          {{ t('sessionView.gotIt') }}
        </button>
      </div>

      <!-- Scenario briefing: a modal read once at the start of a run, then out
           of the way. The Briefing button in the nav row reopens it. -->
      <Teleport to="body">
        <BaseModal
          :visible="!!(scenarioBriefing && scenarioBriefingText && showBriefing && !labRun.preparation)"
          size="large"
          :title="scenarioBriefing?.title"
          :close-label="t('sessionView.collapseBriefing')"
          data-testid="briefing-modal"
          @close="closeBriefing"
        >
          <p v-if="scenarioBriefing?.estimated_time_minutes" class="briefing-duration">
            <Clock :size="16" aria-hidden="true" />
            {{ t('sessionView.briefingDuration', { n: scenarioBriefing.estimated_time_minutes }) }}
          </p>
          <div ref="briefingContentRef" data-testid="scenario-briefing" class="briefing-content markdown-content" v-html="renderedBriefingText" @click="handleBriefingExecClick"></div>
          <template #footer>
            <button class="btn btn-primary" data-testid="briefing-close" @click="closeBriefing">
              {{ briefingSeen ? t('sessionView.collapseBriefing') : t('sessionView.startBriefing') }}
            </button>
          </template>
        </BaseModal>
      </Teleport>

      <!-- The run: its machines and its instructions (active, or in review). -->
      <RunWorkspace
        v-if="labRun.id"
        ref="workspaceRef"
        :run="labRun"
        :terminal="sessionInfo"
        :is-active="isSessionActive"
        :is-recording="isRecording"
        :end-reason="terminalEndReason"
        :controls="{ stop: !labRun.lab, isStopping, destroy: isPersistent && !labRun.lab, isDestroying: isDeleting, isResuming }"
        :pause="pause"
        :launch="{ asked: relaunchPreparation, cancellable: labRun.phase !== 'replay' }"
        :clock-started-at="clockStartedAt"
        :tools="runTools"
        @stop="stopSession"
        @destroy="askDelete"
        @recording-detected="isRecording = true"
        @session-warning="handleSessionWarning"
        @session-expired="handleSessionExpired"
        @session-stopped="handleSessionStopped"
        @resume="pause?.kind === 'paused' ? resumeSession() : rebuildRun()"
        @cancel-launch="cancelLaunch"
        @retry-launch="retryLaunch"
        @continue-on-servers="continueOnServers"
        @session-completed="handleScenarioCompleted"
        @session-abandoned="handleScenarioAbandoned"
        @session-abandon-failed="handleScenarioAbandonFailed"
        @scenario-info-loaded="handleScenarioInfoLoaded"
        @status-unfollowed="detectScenarioSession"
      />

      <!-- Terminal only (active session without scenario) -->
      <div v-else-if="isSessionActive" class="terminal-standalone-area">
        <TerminalSessionPanel
          :show-exposed-ports="true"
          :session-info="sessionInfo"
          :is-active="isSessionActive"
          :is-recording="isRecording"
          :end-reason="terminalEndReason"
          :has-scenario="!!labRun.id"
          :show-stop-button="isPersistent"
          :is-stopping="isStopping"
          :show-destroy-button="true"
          :is-destroying="isDeleting"
          @stop="stopSession"
          @destroy="askDelete"
          @recording-detected="isRecording = true"
          @session-warning="handleSessionWarning"
          @session-expired="handleSessionExpired"
          @session-stopped="handleSessionStopped"
        />
      </div>

      <!-- Session ended: show state-aware banner + history -->
      <template v-else>
        <!-- Stopped: in-place resume / delete UI.
             Persistence guard: only persistent sessions have a resumable
             "stopped" state. Ephemeral sessions are destroyed at expiry —
             if one ever reaches state='stopped' (stale row, backend bug)
             we must NOT offer Resume; fall through to activeEndBanner. -->
        <SessionPausedBanner
          v-if="showsPausedBanner"
          :is-resuming="isResuming"
          :is-deleting="isDeleting"
          @resume="resumeSession"
          @delete="askDelete"
        />
        <!-- Other end states: navigation-only banner -->
        <EndStateBanner v-else-if="activeEndBanner" :config="activeEndBanner" actions />
        <div v-else class="session-expired-notice">
          <Clock :size="16" aria-hidden="true" />
          <span>{{ t('sessionView.sessionEnded') }}</span>
        </div>
        <div class="command-history-panel">
          <CommandHistory :session-id="sessionInfo?.session_id" :is-active="false" />
        </div>
      </template>
    </template>

    <!-- Trash confirmation modal -->
    <BaseModal
      :visible="showDeleteConfirm"
      :title="confirmingStop && labRun.lab ? labRunStop.title.value : t(confirmingStop ? 'sessionView.stopConfirmTitle' : 'sessionView.deleteConfirmTitle')"
      :title-icon="confirmingStop ? 'fas fa-stop' : 'fas fa-trash'"
      :error-message="deleteError"
      size="small"
      @close="cancelDelete"
    >
      <p>{{ deleteConfirmBody }}</p>

      <template #footer>
        <button
          class="btn btn-danger"
          data-testid="confirm-delete-cta"
          :disabled="isDeleting"
          @click="deleteSession"
        >
          <component :is="isDeleting ? Loader2 : (confirmingStop ? Square : Trash2)" :size="16" :class="{ 'ocf-spin': isDeleting }" aria-hidden="true" />
          {{ t(confirmingStop ? 'sessionView.stopConfirmCta' : 'sessionView.deleteConfirmCta') }}
        </button>
        <button
          class="btn btn-secondary"
          data-testid="cancel-delete-cta"
          :disabled="isDeleting"
          @click="cancelDelete"
        >
          <X :size="16" aria-hidden="true" />
          {{ t('sessionView.cancelCta') }}
        </button>
      </template>
    </BaseModal>

  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, watch, nextTick, onMounted, onBeforeUnmount, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { renderKillercodaMarkdown, loadScenarioImages } from '../../utils/killercodaMarkdown'
import { scenarioSessionService } from '../../services/domain/scenario'
import type { ScenarioInfo } from '../../services/domain/scenario'
import { terminalService } from '../../services/domain/terminal/terminalService'
import { useTranslations } from '../../composables/useTranslations'
import { useNotification } from '../../composables/useNotification'
import { useEndStateConfig, type EndStateReason } from '../../composables/useEndStateConfig'
import { useScenarioRunRecovery } from '../../composables/useScenarioRunRecovery'
import { useResumeRejection } from '../../composables/useResumeRejection'
import { useLabRunStop } from '../../composables/useLabRunStop'
import { useLaunchPreparation, type AskedLaunch } from '../../composables/useLabPreparation'
import { relaunchParts, type PreparedRun } from '../../utils/labPreparation'
import TerminalSessionPanel from '../Terminal/TerminalSessionPanel.vue'
import RunWorkspace from '../Run/RunWorkspace.vue'
import EndStateBanner from '../Terminal/EndStateBanner.vue'
import SessionPausedBanner from '../Terminal/SessionPausedBanner.vue'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useLabRun } from '../../composables/useLabRun'
import { stopMachineOf } from '../../services/domain/terminal/localMachine'
import CommandHistory from '../Terminal/CommandHistory.vue'
import SupervisionViewer from '../Terminal/SupervisionViewer.vue'
import { useSupervisorSession } from '../../composables/useSupervisorSession'
import BaseModal from '../Modals/BaseModal.vue'
import ThemeToggle from '../UI/ThemeToggle.vue'
import LanguageSelector from '../UI/LanguageSelector.vue'
import AccountMenu from '../Menus/AccountMenu.vue'
import { ArrowLeft, BookOpen, Circle, CircleCheck, CirclePause, CirclePlay, CircleX, Clock, GraduationCap, Laptop, Loader2, Square, Trash2, TriangleAlert, Video, X } from 'lucide-vue-next'
import { formatDayAtTime } from '../../utils/formatters'
import { getEffectiveSessionState } from '../../utils/sessionState'
import { inAppPath } from '../../utils/inAppPath'

const route = useRoute()
const router = useRouter()

// Where "back" leads. A caller that navigated here in the same tab (the
// scenario editor's preview) names its own page in `returnTo`; only an
// in-app path is honoured.
const returnTo = computed(() => inAppPath(route.query.returnTo))
// Supervisor mode: a class manager opened a learner's terminal from the class.
const supervisorGroup = typeof route.query.group === 'string' && route.query.group ? route.query.group : null
// A named page wins: the class progress eye names its own view, the wall does not.
const backTarget = computed(() => {
  if (returnTo.value) return returnTo.value
  if (supervisorGroup) return `/classes/${supervisorGroup}/live?view=wall`
  return { name: 'TerminalSessions' }
})
const backLabel = computed(() => {
  if (supervisorGroup) return t('sessionView.backToClass')
  return t(returnTo.value ? 'sessionView.back' : 'sessionView.backToSessions')
})
const { showSuccess, showWarning, showError: showErrorNotification, showInfo } = useNotification()

const { t, locale } = useTranslations({
  en: {
    sessionView: {
      loading: 'Loading session...',
      backToSessions: 'Back to My Sessions',
      backToClass: 'Back to class',
      stepCompleted: 'Done:',
      stepActive: 'In progress:',
      stepLocked: 'Not started:',
      supervisedNotRunning: 'This terminal is not running.',
      back: 'Back',
      abandonScenario: 'Abandon the attempt',
      abandonHint: 'This attempt will end and cannot be resumed. You can start a new attempt later.',
      dueAt: 'Due {date}',
      errorLoading: 'Unable to load session information.',
      errorNotFound: 'Session not found.',
      sessionExpired: 'Your terminal session has expired.',
      sessionExpiredTitle: 'Session Expired',
      sessionEnded: 'This session has ended. You can still view the command history below.',
      stopError: 'Failed to stop the session.',
      warningInfo: 'Your session expires in 10 minutes.',
      warningWarning: 'Session expiring soon. Save your work.',
      warningDanger: 'Session expires in less than 1 minute!',
      sessionExpiredNotice: 'Session expired',
      warningTitle: 'Session Expiry',
      scenarioCompleted: 'Lab completed successfully!',
      scenarioCompletedTitle: 'Lab Completed',
      scenarioAbandoned: 'Lab session abandoned.',
      scenarioAbandonedTitle: 'Lab Abandoned',
      expiresIn5min: 'Your session expires in 5 minutes. Save your work.',
      expiresIn1min: 'Your session expires in less than 1 minute!',
      expiryWarningTitle: 'Session Expiring',
      scenarioBriefing: 'Lab briefing',
      collapseBriefing: 'Close',
      startBriefing: 'Start',
      briefingDuration: 'About {n} min',
      collapseScenario: 'Collapse instructions',
      expandScenario: 'Expand instructions',
      recordingNotice: 'Your terminal commands are recorded for security and learning purposes.',
      localMachineNotice: 'This machine runs in your browser. If you reload or close this tab, it is rebuilt at your current step. The steps you have already validated are kept, but what you did in this step is lost.',
      localMachinesNotice: 'These {n} machines run in your browser. If you reload or close this tab, they are rebuilt at your current step. The steps you have already validated are kept, but what you did in this step is lost.',
      learnMore: 'Learn more',
      gotIt: 'Got it',
      dismissNotice: 'Dismiss recording notice',
      dismissLocalMachineNotice: 'Dismiss the notice about the machine in your browser',
      quotaFallbackNotice: 'This lab runs in your browser because your machine quota is full. For a more reliable machine, stop another session and launch the lab again.',
      resumeFailed: 'Resume failed',
      rebuildFailed: 'Your environment could not be rebuilt. Your progress is kept — try again, or start over.',
      deleteFailed: 'Delete failed',
      deleteConfirmTitle: 'Delete this session?',
      deleteConfirmBody: 'The container disk and command history will be permanently lost.',
      deleteConfirmBodyRebuild: 'Your environment will be deleted. Your progress is kept, but files you created are not: your environment will be rebuilt at this step when you resume. To end the run, abandon it.',
      deleteConfirmBodyEnds: 'Deleting ends this run. It cannot be resumed.',
      stopConfirmTitle: 'Stop this session?',
      stopConfirmBodyRebuild: 'Your environment will be deleted. Your progress is kept, but files you created are not: when you resume, your environment will be rebuilt at this step.',
      stopConfirmBodyEnds: 'Stopping ends this run. It cannot be resumed.',
      stopConfirmCta: 'Stop',
      deleteConfirmCta: 'Delete',
      cancelCta: 'Cancel'
    }
  },
  fr: {
    sessionView: {
      loading: 'Chargement de la session...',
      backToSessions: 'Retour aux sessions',
      backToClass: 'Retour à la classe',
      stepCompleted: 'Terminée :',
      stepActive: 'En cours :',
      stepLocked: 'Pas commencée :',
      supervisedNotRunning: 'Ce terminal n\'est pas démarré.',
      back: 'Retour',
      abandonScenario: 'Abandonner la tentative',
      abandonHint: 'Cette tentative prendra fin et ne pourra pas être reprise. Vous pourrez commencer une nouvelle tentative plus tard.',
      dueAt: 'À rendre le {date}',
      errorLoading: 'Impossible de charger les informations de la session.',
      errorNotFound: 'Session introuvable.',
      sessionExpired: 'Votre session terminal a expiré.',
      sessionExpiredTitle: 'Session expirée',
      sessionEnded: 'Cette session est terminée. Vous pouvez consulter l\'historique des commandes ci-dessous.',
      stopError: 'Impossible d\'arrêter la session.',
      warningInfo: 'Votre session expire dans 10 minutes.',
      warningWarning: 'Session bientôt terminée. Sauvegardez votre travail.',
      warningDanger: 'La session expire dans moins d\'une minute !',
      sessionExpiredNotice: 'Session expirée',
      warningTitle: 'Expiration de session',
      scenarioCompleted: 'Lab terminé avec succès !',
      scenarioCompletedTitle: 'Lab terminé',
      scenarioAbandoned: 'Session de lab abandonnée.',
      scenarioAbandonedTitle: 'Lab abandonné',
      expiresIn5min: 'Votre session expire dans 5 minutes. Sauvegardez votre travail.',
      expiresIn1min: 'Votre session expire dans moins d\'une minute !',
      expiryWarningTitle: 'Expiration de la session',
      scenarioBriefing: 'Briefing du lab',
      collapseBriefing: 'Fermer',
      startBriefing: 'Commencer',
      briefingDuration: 'Environ {n} min',
      collapseScenario: 'Réduire les instructions',
      expandScenario: 'Afficher les instructions',
      recordingNotice: 'Vos commandes terminal sont enregistrées à des fins de sécurité et d\'apprentissage.',
      localMachineNotice: 'Cette machine tourne dans votre navigateur. Si vous rechargez ou fermez cet onglet, elle est reconstruite à l\'étape en cours. Les étapes déjà validées sont conservées, mais ce que vous avez fait dans cette étape est perdu.',
      localMachinesNotice: 'Ces {n} machines tournent dans votre navigateur. Si vous rechargez ou fermez cet onglet, elles sont reconstruites à l\'étape en cours. Les étapes déjà validées sont conservées, mais ce que vous avez fait dans cette étape est perdu.',
      learnMore: 'En savoir plus',
      gotIt: 'Compris',
      dismissNotice: 'Fermer la notification d\'enregistrement',
      dismissLocalMachineNotice: 'Fermer l\'avis sur la machine de votre navigateur',
      quotaFallbackNotice: 'Ce lab tourne dans votre navigateur, car votre quota de machines est plein. Pour une machine plus fiable, arrêtez une autre session puis relancez le lab.',
      resumeFailed: 'Échec de la reprise',
      rebuildFailed: 'Votre environnement n\'a pas pu être reconstruit. Votre progression est conservée — réessayez, ou recommencez.',
      deleteFailed: 'Échec de la suppression',
      deleteConfirmTitle: 'Supprimer cette session ?',
      deleteConfirmBody: 'Le disque du conteneur et l\'historique des commandes seront perdus définitivement.',
      deleteConfirmBodyRebuild: 'Votre environnement sera supprimé. Votre progression est conservée, pas les fichiers que vous avez créés : votre environnement sera reconstruit à cette étape quand vous reprendrez. Pour mettre fin à la session, abandonnez-la.',
      deleteConfirmBodyEnds: 'La suppression met fin à cette session. Elle ne pourra pas être reprise.',
      stopConfirmTitle: 'Arrêter cette session ?',
      stopConfirmBodyRebuild: 'Votre environnement sera supprimé. Votre progression est conservée, pas les fichiers que vous avez créés : quand vous reprendrez, votre environnement sera reconstruit à cette étape.',
      stopConfirmBodyEnds: 'L\'arrêt met fin à cette session. Elle ne pourra pas être reprise.',
      stopConfirmCta: 'Arrêter',
      deleteConfirmCta: 'Supprimer',
      cancelCta: 'Annuler'
    }
  }
})

// State
const isLoading = ref(true)
const error = ref('')
const sessionInfo = ref<any>(null)
const isStopping = ref(false)
const isRecording = ref(false)
const timeRemaining = ref(0)
let timerInterval: ReturnType<typeof setTimeout> | null = null
// All pending expiry-refresh setTimeout IDs. Tracked as a Set because the
// post-expiry polling schedules multiple sequential timeouts; onBeforeUnmount
// must clear every one to avoid post-unmount axios calls.
const expiryRefreshTimeouts = new Set<ReturnType<typeof setTimeout>>()
// Flag set the moment the in-page countdown reaches zero and we apply the
// optimistic local state transition (persistent → 'stopped', otherwise →
// 'deleted'). Used by the silent refresh path to ignore a stale 'running'
// response while ocf-core's auto-sync is still catching up — otherwise the
// optimistic state would regress and the page would flash the wrong banner.
// Cleared when the backend confirms a terminal state, when the user
// explicitly resumes, and on unmount.
let optimisticExpired = false
let warned5min = false
let warned1min = false
let scenarioSyncInterval: ReturnType<typeof setInterval> | null = null

// Recording notice dismissal
const RECORDING_NOTICE_KEY = 'recording-notice-dismissed'
const recordingNoticeDismissed = ref(localStorage.getItem(RECORDING_NOTICE_KEY) === '1')

function dismissRecordingNotice() {
  recordingNoticeDismissed.value = true
  localStorage.setItem(RECORDING_NOTICE_KEY, '1')
}

// The notice about a machine in the browser, closed once for every run.
const LOCAL_MACHINE_NOTICE_KEY = 'ocf-local-machine-notice-dismissed'
const localMachineNoticeDismissed = ref(localStorage.getItem(LOCAL_MACHINE_NOTICE_KEY) === '1')

// From the launch's answer (runPageRoute): the run went to the browser because
// the plan's containers were all in use.
const quotaNoticeDismissed = ref(false)
const showsQuotaNotice = computed(() => route.query.machine_reason === 'quota' && !quotaNoticeDismissed.value)

function dismissLocalMachineNotice() {
  quotaNoticeDismissed.value = true
  localMachineNoticeDismissed.value = true
  localStorage.setItem(LOCAL_MACHINE_NOTICE_KEY, '1')
}

// Get session ID from route
const sessionId = route.params.sessionId as string

// The run this page shows. Its terminal is this page's address; its machine's
// end is an account's: a machine replaced by an empty one (a reload) has its
// run rebuilt at its step.
const labRun = useLabRun({
  terminal: () => sessionId,
  described: () => sessionInfo.value,
  askedAt: window.history.state?.askedAt,
  page: {
    token: () => useCurrentUserStore().secretToken,
    isActive: () => isSessionActive.value,
    rebuild: rebuildRun,
    reload: loadSession,
    // As Stop does, so the budget is free and the run can be rebuilt from a browser that can run it.
    giveBack: () => { terminalService.deleteSession(sessionId).catch(() => {}) }
  }
})
// Supervisor mode reads the class, never the learner's own session list.
const {
  learnerName: supervisedLearnerName,
  terminalState: supervisedTerminalState,
  progress: supervisedProgress,
  load: loadSupervisedSession
} = useSupervisorSession(supervisorGroup ?? '', sessionId)

async function loadSupervisorMode() {
  isLoading.value = true
  // Any refusal reads as a miss: the backend's wording is not shown.
  if (!await loadSupervisedSession()) error.value = t('sessionView.errorNotFound')
  isLoading.value = false
}

// What the icon and colour say, for a screen reader.
function stepStatusWord(status: string): string {
  if (status === 'completed') return t('sessionView.stepCompleted')
  if (status === 'active' || status === 'in_progress') return t('sessionView.stepActive')
  return t('sessionView.stepLocked')
}

function stepStatusIcon(status: string): Component {
  if (status === 'completed') return CircleCheck
  if (status === 'active' || status === 'in_progress') return CirclePlay
  return Circle
}

// Scenario briefing (modal, opened once at the start of a run)
const scenarioBriefing = ref<ScenarioInfo | null>(null)

// A finished lab run still has its machines until the learner ends it.
const labCompleted = computed(() => !!labRun.lab && labRun.status === 'completed')
const showBriefing = ref(true)
// Once closed, the modal's button says "Close" rather than "Start".
const briefingSeen = ref(false)
const briefingContentRef = ref<HTMLElement | null>(null)

function toggleBriefing() {
  if (showBriefing.value) closeBriefing()
  else openBriefing()
}

function openBriefing() {
  showBriefing.value = true
  if (labRun.id) localStorage.removeItem('briefing-dismissed-' + labRun.id)
}

// The modal's own buttons only ever close it: a second click landing while it
// fades out (a double click) must not open it again.
function closeBriefing() {
  showBriefing.value = false
  briefingSeen.value = true
  if (labRun.id) localStorage.setItem('briefing-dismissed-' + labRun.id, '1')
  startLabClock()
}

// The lab's clock starts when the learner closes the briefing ("Start"), not
// while the run is built or the briefing read — on the page the launch opened
// (runPageRoute marks it). Kept per run in this browser, so a reload shows the
// same time. Anywhere else (another browser, a later visit) the clock counts
// from the run's own start on the server: closing the briefing again must not
// restart it.
const openedByLaunch = !!window.history.state?.launched
const labClockStartedAt = ref<string | null>(null)
const labClockKey = (id: string) => 'lab-clock-start-' + id

function startLabClock() {
  if (!openedByLaunch || labClockStartedAt.value || !labRun.id) return
  labClockStartedAt.value = new Date().toISOString()
  localStorage.setItem(labClockKey(labRun.id), labClockStartedAt.value)
}

// A run a trainer prepared starts its clock on the learner's first console
// attach, which comes after this page read the run and its terminal: read the
// run again until it has, then show the restarted clock and end.
const preparedClockStartedAt = ref<string | null>(null)
const preparedClockTimeouts = new Set<ReturnType<typeof setTimeout>>()

function followPreparedRunClock(attempt = 0) {
  if (attempt >= EXPIRY_REFRESH_DELAYS_MS.length || !labRun.id) return
  const id = setTimeout(async () => {
    preparedClockTimeouts.delete(id)
    try {
      const run = await scenarioSessionService.getSessionInfo(labRun.id!)
      if (run.clock_starts_on_open) return followPreparedRunClock(attempt + 1)
      preparedClockStartedAt.value = run.started_at
      warned5min = false
      warned1min = false
      if (await refreshSessionInfo() === 'running' && sessionInfo.value?.expires_at) {
        startExpirationTimer(sessionInfo.value.expires_at)
      }
    } catch {
      followPreparedRunClock(attempt + 1)
    }
  }, EXPIRY_REFRESH_DELAYS_MS[attempt])
  preparedClockTimeouts.add(id)
}

// For the panel's clock: a time, null to wait (the briefing is still open), or
// undefined for the run's own start (a lab without a briefing).
const clockStartedAt = computed(() => {
  if (preparedClockStartedAt.value) return preparedClockStartedAt.value
  if (!scenarioBriefingText.value) return undefined
  if (labClockStartedAt.value) return labClockStartedAt.value
  return openedByLaunch && showBriefing.value ? null : undefined
})

const scenarioBriefingText = computed(() =>
  scenarioBriefing.value?.intro_text || scenarioBriefing.value?.description || ''
)

const renderedBriefingText = computed(() => {
  if (!scenarioBriefingText.value) return ''
  return renderKillercodaMarkdown(scenarioBriefingText.value)
})

// The modal mounts its content only while open, so images load on each open.
watch([renderedBriefingText, showBriefing], () => {
  nextTick(() => {
    if (briefingContentRef.value && scenarioBriefing.value?.id) {
      loadScenarioImages(briefingContentRef.value, scenarioBriefing.value.id)
    }
  })
})

function handleScenarioInfoLoaded(info: ScenarioInfo) {
  scenarioBriefing.value = info
}

// Scenario session ID: auto-detected from terminal, or manual override via query parameter
const workspaceRef = ref<InstanceType<typeof RunWorkspace> | null>(null)
const runTools = ref<HTMLElement | null>(null)
// Beside its instructions' window the page is narrow: its bar keeps to one line.
const shortBar = computed(() => !!workspaceRef.value?.instructionsAway)

// Restore briefing dismissed state from localStorage when scenario session is known
watch(() => labRun.id, (id) => {
  if (id && localStorage.getItem('briefing-dismissed-' + id)) {
    showBriefing.value = false
    briefingSeen.value = true
  }
  labClockStartedAt.value = id ? localStorage.getItem(labClockKey(id)) : null
})

function handleBriefingExecClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (target.classList.contains('exec-command')) {
    const command = target.textContent?.trim()
    if (command) {
      workspaceRef.value?.pasteText(command)
    }
  }
  if (target.classList.contains('copy-command')) {
    const text = target.textContent?.trim()
    if (text) {
      navigator.clipboard.writeText(text)
      target.classList.add('copied')
      setTimeout(() => target.classList.remove('copied'), 1500)
    }
  }
}

// Allow manual override via query parameter for testing
const queryScenarioSession = route.query.scenario_session as string | undefined
if (queryScenarioSession) {
  labRun.id = queryScenarioSession
}

function startScenarioSync() {
  if (labRun.id || scenarioSyncInterval) return

  scenarioSyncInterval = setInterval(async () => {
    if (labRun.id || !isSessionActive.value) {
      stopScenarioSync()
      return
    }
    await detectScenarioSession()
    if (labRun.id) stopScenarioSync()
  }, 10000)
}

function stopScenarioSync() {
  if (scenarioSyncInterval) {
    clearInterval(scenarioSyncInterval)
    scenarioSyncInterval = null
  }
}

const effectiveState = computed(() => getEffectiveSessionState(sessionInfo.value))

// SSOT for the persistent-vs-ephemeral gate. Mirrors the backend's
// persistence_mode field (set at launch time by TerminalStarter's
// persistence-toggle, gated on the plan's data_persistence_enabled).
// Used to hide the Stop button for ephemeral sessions (they only support
// Destroy) and to gate the "Session arrêtée" Resume banner.
const isPersistent = computed(() => sessionInfo.value?.persistence_mode === 'persistent')

const isSessionActive = computed(() => {
  if (!sessionInfo.value) return false
  if (effectiveState.value !== 'running') return false
  // timeRemaining is a UI-only countdown; if it underflows, treat as inactive.
  // (effectiveState already covers the expires_at invariant, but countdown
  // may run for a bit before the next fetch — keep this as a belt-and-suspenders.)
  return timeRemaining.value > 0
})

// True while a console is on screen — the scenario layout or the standalone
// terminal. It is what switches the page from "document that scrolls" to
// "workspace that doesn't", so the console keeps one position for the whole
// session. Every other state (loading, error, ended) still scrolls normally.
const showsConsole = computed(() => !!labRun.id || isSessionActive.value)

// Determine the end-of-session reason using priority resolution
const terminalEndReason = computed<'completed' | 'abandoned' | 'expired' | 'stopped' | 'revoked' | 'setup_failed' | ''>(() => {
  // Scenario end-states take priority (may fire before terminal status updates)
  if (labRun.status === 'completed') return 'completed'
  if (labRun.status === 'abandoned') return 'abandoned'
  if (labRun.status === 'setup_failed') return 'setup_failed'

  // Terminal end-states only when session is no longer active
  if (isSessionActive.value) return ''

  // Map effective state -> end reason. 'deleted' here means "TTL or trash" —
  // display as expired for the banner to preserve existing user-facing copy.
  // 'revoked' is a billing/entitlement stop, kept distinct from a TTL expiry
  // so the banner can show honest copy instead of "time limit reached".
  if (effectiveState.value === 'stopped') return 'stopped'
  if (effectiveState.value === 'revoked') return 'revoked'
  if (effectiveState.value === 'deleted') return 'expired'

  // Fallback: no specific end reason (keep existing reconnect behavior)
  return ''
})

// End banner config (shared composable)
const { getEndStateConfig } = useEndStateConfig()

// Refused resume: same handling as "My sessions".
const { handleResumeRejection } = useResumeRejection()

const activeEndBanner = computed(() => {
  const reason = terminalEndReason.value
  if (!reason) return null
  return getEndStateConfig(reason as EndStateReason, { hasScenario: !!labRun.id })
})

// Stopped persistent terminal: Resume starts it again with its disk. Ephemeral
// sessions are destroyed at expiry — if one ever reaches state='stopped'
// (stale row, backend bug) Resume must NOT be offered; the end banner shows.
// For a scenario run the run itself stays open: it is paused, not over.
const showsPausedBanner = computed(() => terminalEndReason.value === 'stopped' && isPersistent.value)

// The terminal is gone but the run is not over: ocf-core rebuilds it on a new
// terminal at the learner's step.
const scenarioResumeMode = computed(() => labRun.info?.resume_mode)
// A crash-trap run is its container, and a preview is never rebuilt: taking
// the terminal away ends either run.
const scenarioIsPreview = computed(() => !!labRun.info?.is_preview)

// Who assigned the run, and its deadline, when an assignment brought it:
// "BTS SIO 1 · Groupe B", the group alone, or the organisation for an
// organisation-wide assignment; "4 déc. à 18:00".
const runGroup = computed(() => {
  const { group_name: group, parent_group_name: parent, organization_name: organization } = labRun.info ?? {}
  return group ? [parent, group].filter(Boolean).join(' · ') : organization ?? ''
})
const runDueAt = computed(() => formatDayAtTime(labRun.info?.due_at ?? '', locale.value))
const runEndsHere = computed(() => !!scenarioBriefing.value?.crash_traps || scenarioIsPreview.value)
const labRunStop = useLabRunStop(() => labRun.lab && sessionInfo.value && labRun.id
  ? {
      runId: labRun.id,
      terminalSessionId: sessionInfo.value.session_id,
      machines: labRun.machineNames,
      completed: labCompleted.value,
      endsHere: runEndsHere.value
    }
  : null)
const showsRebuildBanner = computed(() => effectiveState.value === 'deleted' && scenarioResumeMode.value === 'rebuild')
const pause = computed(() => showsPausedBanner.value || showsRebuildBanner.value
  ? { kind: showsPausedBanner.value ? 'paused' as const : 'rebuild' as const, isResuming: isResuming.value }
  : null)
const { rebuild, relaunch, continueOnServers: moveToServers, launchAskedAt, isAskingLaunch } = useScenarioRunRecovery()
// The same lines from the start, while Retry asks for a new launch. Kept from
// the click: the failed run is abandoned meanwhile, and has no preparation then.
const relaunched = shallowRef<Omit<AskedLaunch, 'startedAt'> | null>(null)
const relaunchPreparation = useLaunchPreparation(computed(() => launchAskedAt.value !== null && relaunched.value
  ? { ...relaunched.value, startedAt: launchAskedAt.value }
  : null))
function retryLaunch() {
  if (isAskingLaunch.value || !labRun.id || !labRun.preparation) return
  const { labTitle, estimateSeconds } = labRun.preparation
  relaunched.value = { labTitle, estimateSeconds, parts: relaunchParts(labRun.info as PreparedRun) }
  relaunch(labRun.id, returnTo.value ? { returnTo: returnTo.value } : {})
}

async function cancelLaunch() {
  // Best effort: the run may have ended by itself.
  await scenarioSessionService.abandonSession(labRun.id!).catch(() => {})
  stopMachineOf(sessionId)
  router.push(returnTo.value ?? { name: 'ScenarioLauncher' })
}

// A browser run that could not start here goes on on the servers, in the same attempt.
async function continueOnServers() {
  if (isResuming.value || !labRun.id) return
  isResuming.value = true
  try {
    await moveToServers(labRun.id, returnTo.value ? { returnTo: returnTo.value } : {})
  } finally {
    isResuming.value = false
  }
}

// The old terminal is gone: replace it in history, so Back does not lead to
// it. The new terminal's page shows the replay.
async function rebuildRun() {
  if (isResuming.value || !labRun.id) return
  isResuming.value = true
  try {
    if (!await rebuild(labRun.id, { replace: true })) await detectScenarioSession()
  } finally {
    isResuming.value = false
  }
}

// A non-persistent terminal cannot pause: tt-backend's /stop keeps its
// container (ocf-core #529). On a scenario run Stop takes the terminal away
// instead, behind the delete confirm: the run is rebuilt at its step on
// resume, or ends here.
const confirmingStop = ref(false)

async function stopSession() {
  // Stopping a run mid-setup fails the setup: Stop waits for it to finish.
  if (!sessionInfo.value || isStopping.value || labRun.isProvisioning) return
  // A lab run of several machines has no pause either: stopping one machine
  // deletes them all (ocf-core rebuilds the lab from the start on resume).
  if ((!isPersistent.value || labRun.lab) && labRun.id) {
    askDelete(true)
    return
  }

  isStopping.value = true
  try {
    await axios.post(`/terminals/${sessionInfo.value.session_id}/stop`)
    // Refetch — backend has updated state='stopped' and may have other side effects.
    // loadSession() does not call startExpirationTimer when status is 'stopped',
    // so we still clear the stale countdown interval locally here.
    await loadSession()
    timeRemaining.value = 0
    stopExpirationTimer()
  } catch (err: any) {
    console.error('Error stopping session:', err)
    showErrorNotification(
      err.response?.data?.error_message || err.message || t('sessionView.stopError')
    )
  } finally {
    isStopping.value = false
  }
}

// Resume + delete (shown in the "stopped" end-state UI)
const isResuming = ref(false)
const showDeleteConfirm = ref(false)
const deleteError = ref('')
const isDeleting = ref(false)

async function resumeSession() {
  if (!sessionInfo.value || isResuming.value) return
  isResuming.value = true
  try {
    await terminalService.startSession(sessionInfo.value.session_id)
    // User explicitly resumed — drop the post-expiry guard so the next
    // refresh accepts 'running' from the backend (that IS the truth now).
    optimisticExpired = false
    // Refetch — backend has updated status='active', new expires_at, possibly new IP.
    // After loadSession() resolves, isSessionActive flips back to true and the
    // terminal panel re-mounts (WebSocket reconnects naturally).
    await loadSession()
    // The run the terminal belongs to may have moved on while it was paused
    // (or been paused from elsewhere) — read it again rather than trust the
    // state this page loaded with.
    await detectScenarioSession()
  } catch (err: any) {
    console.error('Error resuming session:', err)
    await handleResumeRejection(err, {
      organizationId: sessionInfo.value?.organization_id,
      fallbackMessage: t('sessionView.resumeFailed')
    })
  } finally {
    isResuming.value = false
  }
}

// What deleting does to the run: none linked, rebuilt on resume, or ended.
const deleteConfirmBody = computed(() => {
  if (!labRun.id) return t('sessionView.deleteConfirmBody')
  if (labRun.lab) return labRunStop.body.value
  if (confirmingStop.value) {
    return t(runEndsHere.value ? 'sessionView.stopConfirmBodyEnds' : 'sessionView.stopConfirmBodyRebuild')
  }
  return t(runEndsHere.value ? 'sessionView.deleteConfirmBodyEnds' : 'sessionView.deleteConfirmBodyRebuild')
})

function askDelete(stop = false) {
  confirmingStop.value = stop
  deleteError.value = ''
  showDeleteConfirm.value = true
}

function cancelDelete() {
  if (isDeleting.value) return
  showDeleteConfirm.value = false
}

async function deleteSession() {
  if (!sessionInfo.value || isDeleting.value) return
  isDeleting.value = true
  try {
    // The abandon endpoint deletes the run's terminal itself.
    if (confirmingStop.value && labRun.lab) {
      await labRunStop.stop()
    } else if (confirmingStop.value && runEndsHere.value) {
      await scenarioSessionService.abandonSession(labRun.id!)
    } else {
      await terminalService.deleteSession(sessionInfo.value.session_id)
    }
    showDeleteConfirm.value = false
    if (!confirmingStop.value) {
      router.push(backTarget.value)
      return
    }
    // Stay on the run: the silent refresh finds the terminal deleted and reads
    // the run again, which offers the rebuild or shows it ended.
    await refreshSessionInfo()
    timeRemaining.value = 0
    stopExpirationTimer()
  } catch (err: any) {
    console.error('Error deleting session:', err)
    // Said in the dialog, which stays open over the page.
    deleteError.value = err.response?.data?.error_message || err.message || t(confirmingStop.value ? 'sessionView.stopError' : 'sessionView.deleteFailed')
  } finally {
    isDeleting.value = false
  }
}

async function loadSession() {
  isLoading.value = true
  error.value = ''

  try {
    // NOTE: We fetch all user sessions and find the target by ID because no
    // single-session GET endpoint exists on the backend yet.
    // TODO: replace with GET /terminals/:id once that endpoint is added.
    const sessions = await axios.get('/terminals/user-sessions')
    const terminal = (sessions.data || []).find((s: any) => s.session_id === sessionId || s.id === sessionId)

    if (!terminal) {
      throw { response: { status: 404 } }
    }

    sessionInfo.value = {
      session_id: terminal.session_id,
      expires_at: terminal.expires_at,
      name: terminal.name,
      instance_type: terminal.instance_type,
      machine_size: terminal.machine_size,
      // SSOT — getEffectiveSessionState() reads `state` (running/stopped/
      // deleted). The legacy parallel `status` field was removed from the
      // API contract; dropping `state` here silently forces every downstream
      // reader (effectiveState, terminalEndReason, the stopped banner) onto
      // the default-deleted branch and hides the Resume + Delete CTAs.
      // Keep this explicit list in sync with the API contract — see
      // src/utils/sessionState.ts.
      state: terminal.state,
      persistence_mode: terminal.persistence_mode,
      idle_until: terminal.idle_until,
      // JSON string of enabled features (e.g. `{"network":true}`) — carried so
      // TerminalViewer's status bar can render the internet-access indicator.
      composed_features: terminal.composed_features,
      // What runs the machine (describeRun).
      runtime: terminal.runtime,
      capabilities: terminal.capabilities
    }

    // Start expiration timer only for running sessions
    const state = terminal.state
    if (terminal.expires_at && state === 'running') {
      startExpirationTimer(terminal.expires_at)
    }

    // Auto-detect linked scenario session (unless already set via query parameter or loading)
    if (!labRun.id) {
      await detectScenarioSession()
    } else {
      await rereadRunIfGone(state)
    }

    // Start polling for scenario if none was detected yet
    if (!labRun.id && state === 'running') {
      startScenarioSync()
    }
  } catch (err: any) {
    console.error('Failed to load session:', err)
    if (err.response?.status === 404) {
      error.value = t('sessionView.errorNotFound')
    } else {
      error.value = err.response?.data?.error_message ||
                    err.response?.data?.message ||
                    t('sessionView.errorLoading')
    }
  } finally {
    isLoading.value = false
  }
}

async function detectScenarioSession() {
  try {
    let scenarioSession = await scenarioSessionService.getSessionByTerminal(sessionId)
    // A replay that fails deletes this terminal and puts the run back,
    // still rebuildable, on its old one: find the run by its id — a lookup
    // that merely failed finds it here still — and say so.
    let replayFailed = false
    const replaying = labRun.isBuilding && labRun.phase === 'replay'
    if (replaying && scenarioSession?.terminal_session_id !== sessionId) {
      scenarioSession = await scenarioSessionService.getSessionInfo(labRun.id!)
      replayFailed = scenarioSession.terminal_session_id !== sessionId
      if (replayFailed) showErrorNotification(t('sessionView.rebuildFailed'))
    }
    if (scenarioSession) {
      const taken = labRun.take(scenarioSession)
      if (scenarioSession.clock_starts_on_open && !preparedClockTimeouts.size) followPreparedRunClock()
      await taken
    }
    if (replayFailed) await refreshSessionInfo()
  } catch {
    // Silently ignore - no scenario linked is fine
  } finally {
    // Whatever this read gave, keep looking while the run is being set up: a
    // single failed lookup must not leave the build overlay up for good.
    if (labRun.isProvisioning) labRun.readAgainIn(labRun.preparation ? PREPARATION_RECHECK_MS : PROVISIONING_RECHECK_MS, detectScenarioSession)
  }
}

// A terminal found gone — deleted, expired — may leave its run rebuildable:
// read the run again. Only once the backend says so: the page's own flip at
// the end of the countdown comes before ocf-core has caught up.
async function rereadRunIfGone(state?: string) {
  if (state === 'deleted' && labRun.id) await detectScenarioSession()
}

// A run opened mid-setup keeps Stop disabled until the setup is over; the
// status is only read on load, so look again until it has moved on.
const PROVISIONING_RECHECK_MS = 5000
// Closer while the learner watches the preparation.
const PREPARATION_RECHECK_MS = 2000

// The console closed because the platform stopped the terminal (close code
// 4300: the learner's Stop elsewhere, an idle or TTL auto-stop). Read the
// terminal again so the page offers Resume instead of a dead console.
async function handleSessionStopped() {
  // No expiry is coming any more: its warnings and optimistic flip would lie.
  stopExpirationTimer()
  const state = await refreshSessionInfo()
  if (state !== 'stopped' && state !== 'deleted') {
    // ocf-core has not caught up with tt-backend yet, or the read failed —
    // keep reading, with the bounded backoff.
    cancelExpiryRefreshTimeouts()
    scheduleExpiryRefresh(0)
  }
}

// Silent refresh: re-fetch sessionInfo from the backend WITHOUT touching
// isLoading or error. Used by the post-expiry polling so the page does not
// flash the loading spinner over the existing content. Skips the scenario
// auto-detect side effects — only the canonical session state matters here,
// and a failure during silent refresh should be invisible to the user (the
// next poll attempt will try again, and at worst the existing UI stays).
async function refreshSessionInfo(): Promise<string | null> {
  try {
    const sessions = await axios.get('/terminals/user-sessions')
    const terminal = (sessions.data || []).find(
      (s: any) => s.session_id === sessionId || s.id === sessionId
    )
    if (!terminal) return null

    // Guard against regression: if we've already applied the optimistic
    // post-expiry state and the backend hasn't caught up (still reports
    // 'running'), keep the optimistic state. Otherwise the page would
    // flash the wrong banner each time a poll lands while the auto-stop /
    // auto-sync race is still in flight. We still refresh the other
    // fields (expires_at, idle_until) since those are advisory.
    const optimisticState =
      optimisticExpired && terminal.state === 'running'
        ? sessionInfo.value?.state ?? terminal.state
        : terminal.state

    sessionInfo.value = {
      session_id: terminal.session_id,
      expires_at: terminal.expires_at,
      name: terminal.name,
      instance_type: terminal.instance_type,
      machine_size: terminal.machine_size,
      state: optimisticState,
      persistence_mode: terminal.persistence_mode,
      idle_until: terminal.idle_until,
      composed_features: terminal.composed_features,
      runtime: terminal.runtime,
      capabilities: terminal.capabilities
    }

    // Backend has confirmed a terminal state — the optimistic guard is
    // no longer needed. (A later regression to 'running' from the BE
    // would be a real change, not a stale-cache artifact.)
    if (terminal.state === 'stopped' || terminal.state === 'deleted') {
      optimisticExpired = false
    }
    await rereadRunIfGone(terminal.state)

    return terminal.state || null
  } catch (err) {
    // Silent — surfacing this would defeat the purpose. Caller decides
    // whether to keep polling.
    console.warn('Silent session refresh failed:', err)
    return null
  }
}

// Backoff schedule for post-expiry polling. Reasoning: BE persistent
// auto-stop fires immediately, but ocf-core's auto-sync to surface
// state='stopped' on a subsequent GET can take 5+ seconds (observed
// during manual testing). A single 2s tick lands too early. We back off
// to 8s by the last attempt so the worst-case race is well covered, with
// a total cap of ~28s — beyond that the user can manually refresh, and
// we don't want to poll indefinitely.
const EXPIRY_REFRESH_DELAYS_MS = [2000, 3000, 4000, 5000, 6000, 8000]

function cancelExpiryRefreshTimeouts() {
  for (const id of expiryRefreshTimeouts) {
    clearTimeout(id)
  }
  expiryRefreshTimeouts.clear()
}

function scheduleExpiryRefresh(attempt: number) {
  if (attempt >= EXPIRY_REFRESH_DELAYS_MS.length) {
    // Cap reached — stop polling. The UI renders whatever the last
    // refresh produced; the user can manually refresh if needed.
    return
  }
  const delay = EXPIRY_REFRESH_DELAYS_MS[attempt]
  const id = setTimeout(async () => {
    expiryRefreshTimeouts.delete(id)
    const state = await refreshSessionInfo()
    if (state && state !== 'running') {
      // Backend has caught up — done.
      return
    }
    scheduleExpiryRefresh(attempt + 1)
  }, delay)
  expiryRefreshTimeouts.add(id)
}

function stopExpirationTimer() {
  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }
}

function startExpirationTimer(expiresAt: string) {
  const expirationTime = new Date(expiresAt).getTime()

  stopExpirationTimer()

  // Set initial value immediately (don't wait for first interval tick)
  const initialRemaining = Math.max(0, Math.floor((expirationTime - Date.now()) / 1000))
  timeRemaining.value = initialRemaining

  if (initialRemaining <= 0) {
    return
  }

  timerInterval = setInterval(() => {
    const now = Date.now()
    const remaining = Math.max(0, Math.floor((expirationTime - now) / 1000))

    timeRemaining.value = remaining

    if (remaining <= 300 && remaining > 60 && !warned5min) {
      warned5min = true
      showWarning(t('sessionView.expiresIn5min'), t('sessionView.expiryWarningTitle'))
    }

    if (remaining <= 60 && remaining > 0 && !warned1min) {
      warned1min = true
      showErrorNotification(t('sessionView.expiresIn1min'), t('sessionView.expiryWarningTitle'))
    }

    if (remaining <= 0) {
      stopExpirationTimer()
      // Optimistically transition the local state to what the backend WILL
      // be. Without this, getEffectiveSessionState({state:'running',
      // expires_at:past}) falls into its zombie branch and returns 'deleted'
      // — which renders the "Session expirée" banner for ~2s until the
      // first silent poll resolves. For persistent sessions the correct
      // banner is "Session arrêtée — Resume / Delete", so the flash is a
      // visible UX bug. Predict the backend transition based on
      // persistence_mode (persistent → auto-stop → 'stopped'; ephemeral →
      // destroy → 'deleted') and apply it locally now. The silent poll
      // remains as a backstop: if the backend confirms, the UI does not
      // change; if it disagrees, the poll corrects.
      if (sessionInfo.value) {
        sessionInfo.value.state =
          sessionInfo.value.persistence_mode === 'persistent'
            ? 'stopped'
            : 'deleted'
        optimisticExpired = true
      }
      // The in-page countdown is a UI approximation — only the backend knows
      // whether the session was auto-stopped (persistent) or destroyed
      // (ephemeral) at expiry. Poll silently with backoff so downstream
      // computeds (effectiveState, terminalEndReason) read fresh truth
      // instead of the stale state='running' sessionInfo + past expires_at
      // combination, which mis-renders "Session expirée" for persistent
      // sessions that should show "Session arrêtée" with Resume + Delete
      // CTAs. Backoff lets the BE auto-stop + ocf-core auto-sync race
      // settle without flashing the page spinner.
      cancelExpiryRefreshTimeouts()
      scheduleExpiryRefresh(0)
    }
  }, 1000)
}

function handleSessionWarning(level: 'info' | 'warning' | 'danger') {
  const messages: Record<string, () => void> = {
    info: () => showInfo(t('sessionView.warningInfo'), t('sessionView.warningTitle')),
    warning: () => showWarning(t('sessionView.warningWarning'), t('sessionView.warningTitle')),
    danger: () => showErrorNotification(t('sessionView.warningDanger'), t('sessionView.warningTitle'))
  }
  messages[level]?.()
}

function handleSessionExpired() {
  timeRemaining.value = 0
  stopExpirationTimer()
  showWarning(t('sessionView.sessionExpiredNotice'), t('sessionView.sessionExpiredTitle'))
}

function handleScenarioCompleted() {
  showSuccess(t('sessionView.scenarioCompleted'), t('sessionView.scenarioCompletedTitle'))
}

function handleScenarioAbandoned() {
  labRun.status = 'abandoned'
  showInfo(t('sessionView.scenarioAbandoned'), t('sessionView.scenarioAbandonedTitle'))
}

function handleScenarioAbandonFailed() {
  // Revert the optimistic abandon state — session is still active
  labRun.status = 'active'
}

onMounted(() => {
  if (supervisorGroup) loadSupervisorMode()
  else loadSession()
})

onBeforeUnmount(() => {
  stopExpirationTimer()
  cancelExpiryRefreshTimeouts()
  preparedClockTimeouts.forEach(clearTimeout)
  optimisticExpired = false
  stopScenarioSync()
})
</script>

<style scoped src="../Run/runBar.css"></style>
<style scoped>
.terminal-session-view {
  max-width: 100%;
  margin: 0 auto;
  position: relative;
  min-height: 300px;
}

.loading-section {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-2xl);
  color: var(--color-text-muted);
  font-size: var(--font-size-md);
}

.loading-section svg {
  color: var(--color-primary);
  font-size: var(--font-size-lg);
}

.error-section {
  text-align: center;
  padding: var(--spacing-2xl);
  color: var(--color-danger);
}

.error-section svg {
  font-size: var(--font-size-3xl);
  margin-bottom: var(--spacing-md);
}

.error-section p {
  margin-bottom: var(--spacing-lg);
  font-size: var(--font-size-md);
}

.error-actions {
  display: flex;
  justify-content: center;
  gap: var(--spacing-md);
}

/* Supervisor mode: the learner's screen, with their run's steps beside it.
   The progress box is the shared .card; only the layout is set here. */
.supervisor-learner-name {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin: 16px 16px 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-lg);
}

.supervisor-layout {
  padding: 16px;
  display: flex;
  gap: var(--spacing-md);
  align-items: flex-start;
}

.supervisor-viewer {
  flex: 1;
  min-width: 0;
  height: 70vh;
}

.supervisor-progress {
  width: 320px;
  flex-shrink: 0;
}

.supervisor-steps {
  list-style: none;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.supervisor-step {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-sm);
  color: var(--color-text-muted);
}

.supervisor-step-completed svg { color: var(--color-success); }
.supervisor-step-active,
.supervisor-step-in_progress { color: var(--color-text-primary); font-weight: var(--font-weight-semibold); }
.supervisor-step-active svg,
.supervisor-step-in_progress svg { color: var(--color-primary); }

@media (max-width: 768px) {
  .supervisor-layout { flex-direction: column; align-items: stretch; }
  .supervisor-progress { width: auto; }
  .supervisor-viewer { height: 60vh; }
}

/* Its own band between the app bar and the content, with the controls centred
   in it — flush against the app bar they read as part of it. The padding is the
   whole band: a bottom margin on top of it put half again as much space under
   the controls as over them, which is what made the row look bottom-heavy. */
/* The lab's top bar (the boards): a full-width band, the way back, the class
   chip and the deadline, then the tools and the account at the far end. */
.session-view-nav {
  position: relative;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 18px;
  padding: 10px 20px;
  background: var(--color-bg-primary);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-lab-group {
  padding: 5px 12px;
  border-radius: var(--border-radius-pill);
  background: var(--color-primary-bg);
  color: var(--color-link);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.ocf-lab-deadline {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

/* Beside the instructions' window, one line at any width: the names give way
   to their icon, with the name as its title. */
.labinux-bar-icon {
  display: none;
}

.labinux-bar--one-line,
.labinux-bar--one-line .ocf-lab-bar-tools {
  flex-wrap: nowrap;
}

.labinux-bar--one-line .ocf-lab-bar-tools {
  flex: 0 0 auto;
  margin-left: auto;
}

.labinux-bar--one-line .back-link {
  flex-shrink: 0;
}

.labinux-bar--one-line .ocf-lab-group,
.labinux-bar--one-line .ocf-lab-deadline {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 1600px) {
  .labinux-bar--one-line .labinux-bar-icon {
    display: block;
  }

  .labinux-bar--one-line button .labinux-bar-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

@media (max-width: 1000px) {
  .labinux-bar--one-line {
    gap: 10px;
    padding: 10px 12px;
  }

  .labinux-bar--one-line .back-link .labinux-bar-label {
    display: none;
  }
}

/* The run's workspace puts its button there. */
.labinux-run-tools {
  display: contents;
}

.ocf-lab-bar-tools {
  flex: 1 1 200px;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  color: var(--color-link);
  text-decoration: none;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
}

.back-link:hover {
  color: var(--color-link);
  text-decoration: underline;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  border: var(--border-width-medium) solid transparent;
  border-radius: var(--border-radius-md);
  text-decoration: none;
  cursor: pointer;
  transition: all var(--transition-base);
}

.btn-secondary {
  background-color: var(--color-secondary);
  border-color: var(--color-secondary);
  color: var(--color-white);
}

.btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.session-expired-notice {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-md) var(--spacing-lg);
  margin-bottom: var(--spacing-md);
  background-color: var(--color-warning-bg, var(--color-bg-secondary));
  border: var(--border-width-medium) solid var(--color-warning, var(--color-border));
  border-radius: var(--border-radius-md);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.session-expired-notice svg {
  color: var(--color-warning, var(--color-text-muted));
}

.recording-info-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  margin: 16px 16px 0;
  background-color: var(--color-info-bg, var(--color-bg-secondary));
  border: var(--border-width-thin) solid var(--color-info, var(--color-border));
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-sm);
}

.recording-notice-content {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  color: var(--color-text-secondary);
}

.recording-notice-content svg {
  color: var(--color-info, var(--color-primary));
  flex-shrink: 0;
}

.recording-notice-link {
  color: var(--color-primary);
  text-decoration: underline;
  white-space: nowrap;
}

.recording-notice-link:hover {
  color: var(--color-primary-hover);
}

.recording-notice-dismiss {
  background: none;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-sm);
  padding: var(--spacing-xs) var(--spacing-sm);
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  white-space: nowrap;
  transition: all var(--transition-fast);
}

.recording-notice-dismiss:hover {
  background-color: var(--color-surface-hover);
  color: var(--color-text-primary);
  border-color: var(--color-border-medium);
}

.command-history-panel {
  margin-top: var(--spacing-md);
}

/* While a console is on screen the page itself stops scrolling.
 *
 * A RogueLite level carries objectives, hints and a deadly-trap warning, so the
 * scenario panel is routinely taller than the screen. Left unbounded it grows,
 * the PAGE becomes the thing that scrolls, and reading the instructions carries
 * the console off the top — the learner loses sight of what they are working in.
 *
 * The panel already owns an internal scroller (`.step-content`); it just never
 * ran, because nothing gave the panel a definite height to overflow. Bounding
 * this view to its scroll container supplies that height, so each column
 * scrolls inside itself and the console keeps the exact box it was given for
 * the whole session.
 *
 * `.content-area` in Layout.vue is a flex item with its own overflow, so its
 * height is resolved by flex layout — which is what makes `height: 100%`
 * definite here. */
.terminal-session-view.console-pinned {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.console-pinned > .session-view-nav,
.console-pinned > .recording-info-notice {
  flex-shrink: 0;
}

/* The console region takes whatever is left. `.terminal-session-layout` already
   declares the same pair below — it was inert until this view became a flex
   column. */
.terminal-standalone-area {
  padding: 16px;
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

/* Scenario briefing: a reading column, not a panel. The modal scrolls; the
   text keeps a line length that reads at a glance. */
.briefing-duration {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin: 0 0 var(--spacing-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.briefing-content {
  max-width: 68ch;
  font-size: var(--font-size-md);
  line-height: var(--line-height-relaxed);
  color: var(--color-text-primary);
}

/* Markdown content styles (v-html requires :deep for scoped styles) */
.markdown-content :deep(p) {
  margin: var(--spacing-xs) 0;
}

.markdown-content :deep(p:first-child) {
  margin-top: 0;
}

.markdown-content :deep(p:last-child) {
  margin-bottom: 0;
}

.markdown-content :deep(pre) {
  background: var(--color-bg-tertiary, rgba(0, 0, 0, 0.2));
  border-radius: var(--border-radius-md);
  padding: var(--spacing-sm) var(--spacing-md);
  overflow-x: auto;
  margin: var(--spacing-sm) 0;
}

.markdown-content :deep(code) {
  font-family: var(--font-family-monospace, monospace);
  font-size: var(--font-size-xs);
}

.markdown-content :deep(.exec-command) {
  cursor: pointer;
  border-bottom: 1px dashed var(--color-primary);
  transition: background-color var(--transition-fast), color var(--transition-fast);
}

.markdown-content :deep(.exec-command:hover) {
  background-color: var(--color-primary-light, rgba(0, 123, 255, 0.15));
  color: var(--color-primary);
}

.markdown-content :deep(p code),
.markdown-content :deep(li code) {
  background: var(--color-bg-tertiary, rgba(0, 0, 0, 0.2));
  padding: 2px 6px;
  border-radius: var(--border-radius-sm);
}

.markdown-content :deep(pre code) {
  background: none;
  padding: 0;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4) {
  margin: var(--spacing-sm) 0 var(--spacing-xs);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.markdown-content :deep(h1) { font-size: var(--font-size-lg); }
.markdown-content :deep(h2) { font-size: var(--font-size-md); }
.markdown-content :deep(h3) { font-size: var(--font-size-sm); }
.markdown-content :deep(h4) { font-size: var(--font-size-sm); }

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  margin: var(--spacing-xs) 0;
  padding-left: var(--spacing-lg);
}

.markdown-content :deep(li) {
  margin: var(--spacing-xs) 0;
}

.markdown-content :deep(a) {
  color: var(--color-primary);
  text-decoration: underline;
}

.markdown-content :deep(a:hover) {
  color: var(--color-primary-hover);
}

.markdown-content :deep(strong) {
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.markdown-content :deep(em) {
  font-style: italic;
}

.markdown-content :deep(blockquote) {
  margin: var(--spacing-sm) 0;
  padding: var(--spacing-xs) var(--spacing-md);
  border-left: 3px solid var(--color-primary);
  background: var(--color-bg-tertiary, rgba(0, 0, 0, 0.1));
  border-radius: 0 var(--border-radius-sm) var(--border-radius-sm) 0;
}

.markdown-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: var(--spacing-sm) 0;
  font-size: var(--font-size-xs);
}

.markdown-content :deep(th),
.markdown-content :deep(td) {
  padding: var(--spacing-xs) var(--spacing-sm);
  border: var(--border-width-thin) solid var(--color-border-light);
  text-align: left;
}

.markdown-content :deep(th) {
  background: var(--color-bg-secondary);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.markdown-content :deep(hr) {
  border: none;
  border-top: var(--border-width-thin) solid var(--color-border-light);
  margin: var(--spacing-sm) 0;
}

.markdown-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: var(--border-radius-sm);
}

</style>
