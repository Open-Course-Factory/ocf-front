<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Collapsible right sidebar panel for scenario interaction during terminal sessions.
 * Displays step content, hints, verify button, flag input, and progress indicator.
 */
-->

<template>
  <!-- The lab panel of the design boards, for a class lab and a challenge:
       a page's banner, the step (header and body) or the state that replaces
       it, the step's actions always in the same place, and the progress. -->
  <div class="scenario-panel" :class="{ collapsed: isCollapsed, 'quiz-step': isQuizStep, 'is-foldable': collapsible, 'is-review': isReviewMode }">
    <!-- Folded from its top right, on the title's line, as a lab run's network
         is from its top left; folded, it is the rail that brings it back. -->
    <div v-if="collapsible" class="labinux-scenario-panel-fold">
      <button
        type="button"
        class="btn btn-sm btn-outline-secondary"
        data-testid="scenario-panel-fold"
        :aria-expanded="!isCollapsed"
        :aria-label="isCollapsed ? t('scenarioPanel.expandPanel') : t('scenarioPanel.collapsePanel')"
        :title="isCollapsed ? t('scenarioPanel.expandPanel') : t('scenarioPanel.collapsePanel')"
        @click="toggleCollapse"
      >
        <i :class="isCollapsed ? 'fas fa-chevron-left' : 'fas fa-chevron-right'" aria-hidden="true"></i>
      </button>
    </div>

    <div v-show="!isCollapsed" class="panel-content">
      <!-- What a page puts above the steps: a challenge's headline and situation. -->
      <slot name="banner" />

      <div v-if="isReviewMode" class="review-mode-banner">
        <component :is="props.sessionStatus === 'completed' ? CircleCheck : CircleX" :size="16" :class="props.sessionStatus === 'completed' ? 'ocf-review-ok' : 'ocf-review-ko'" aria-hidden="true" />
        <span>{{ props.sessionStatus === 'completed' ? t('scenarioPanel.sessionCompleted') : t('scenarioPanel.sessionAbandoned') }}</span>
      </div>

      <!-- A step loading, first or next: in the shape of the one coming. -->
      <ScenarioStepSkeleton
        v-if="panelState === 'loading' || (panelState === 'transitioning' && transitionState === 'loading')"
        :step-type="layoutStepType"
      />

      <div v-else-if="panelState === 'load-error'" class="ocf-lab-state" role="alert" data-testid="scenario-panel-error">
        <span class="ocf-lab-state-mark ocf-lab-state-mark--neutral"><TriangleAlert :size="16" aria-hidden="true" /></span>
        <span class="ocf-lab-state-title">{{ t('scenarioPanel.error') }}</span>
        <button class="ocf-lab-state-btn retry-btn" @click="loadCurrentStep">
          <RotateCw :size="16" aria-hidden="true" />
          {{ t('scenarioPanel.retry') }}
        </button>
      </div>

      <!-- Next-step preparation failed. Drawn as infrastructure, not content:
           in a challenge a broken-looking machine IS the exercise, so this has
           to read as "not a puzzle", or learners keep hunting on a machine
           that cannot be solved. The retry re-runs the setup that failed. -->
      <div v-else-if="panelState === 'provisioning-error'" class="ocf-lab-state" role="alert" data-testid="scenario-step-preparing-error">
        <span class="ocf-lab-state-mark ocf-lab-state-mark--neutral"><Server :size="16" aria-hidden="true" /></span>
        <span class="ocf-lab-state-title">{{ t('scenarioPanel.preparingFailedTitle') }}</span>
        <span class="ocf-lab-state-text">{{ say('preparingFailedBody') }}</span>
        <button
          class="ocf-lab-state-btn retry-btn"
          data-testid="scenario-step-preparing-retry"
          :disabled="isRetryingProvisioning"
          @click="retryStepProvisioning"
        >
          <component :is="isRetryingProvisioning ? Loader2 : RotateCw" :size="16" :class="{ 'ocf-spin': isRetryingProvisioning }" aria-hidden="true" />
          {{ isRetryingProvisioning ? t('scenarioPanel.preparingRetrying') : t('scenarioPanel.preparingRetry') }}
        </button>
      </div>

      <!-- The end of the lab: what the learner did. -->
      <div v-else-if="panelState === 'completed'" class="ocf-lab-done" data-testid="scenario-completed">
        <div class="ocf-lab-done-head">
          <span class="ocf-lab-state-mark ocf-lab-state-mark--warn"><Trophy :size="16" aria-hidden="true" /></span>
          <span class="ocf-lab-done-title">{{ t('scenarioPanel.completed') }}</span>
        </div>
        <div class="ocf-lab-done-stats">
          <div class="ocf-lab-done-stat">
            <span class="ocf-lab-done-label">{{ t('scenarioPanel.stepsCompleted') }}</span>
            <span class="ocf-lab-done-value">{{ totalSteps }} / {{ totalSteps }}</span>
          </div>
          <div v-if="formattedElapsedTime" class="ocf-lab-done-stat">
            <span class="ocf-lab-done-label">{{ t('scenarioPanel.totalTime') }}</span>
            <span class="ocf-lab-done-value ocf-lab-mono">{{ formattedElapsedTime }}</span>
          </div>
        </div>
        <div v-if="renderedFinishText" class="finish-text markdown-content" v-html="renderedFinishText" @click="handleExecClick"></div>
      </div>

      <!-- The step is passed but the teacher holds the class before the next one. -->
      <div v-else-if="panelState === 'waiting'" class="ocf-lab-state" role="status" aria-live="polite" data-testid="scenario-waiting-at-gate">
        <span class="ocf-lab-state-mark ocf-lab-state-mark--success"><Check :size="16" aria-hidden="true" /></span>
        <span class="ocf-lab-state-title">{{ t('scenarioPanel.stepValidatedTitle') }}</span>
        <span class="ocf-lab-state-text">{{ t('scenarioPanel.waitingAtGate') }}</span>
        <span class="ocf-lab-state-chip"><span class="ocf-lab-pulse" aria-hidden="true"></span>{{ t('scenarioPanel.waitingFor', { step: currentPosition + 1 }) }}</span>
      </div>

      <!-- Step transition: validated, then (async) the next step's setup. -->
      <div v-else-if="panelState === 'transitioning'" class="ocf-lab-state panel-transitioning" role="status" aria-live="polite">
        <template v-if="transitionState === 'validated'">
          <span class="ocf-lab-state-mark ocf-lab-state-mark--success"><Check :size="16" aria-hidden="true" /></span>
          <span class="ocf-lab-state-title validated-text" data-testid="scenario-step-validated">{{ currentStep?.step_type === 'survey' ? t('scenarioPanel.surveyRecorded') : t('scenarioPanel.stepValidatedTitle') }}</span>
          <!-- What the check said on success: the step's payoff, read during the pause. -->
          <span v-if="verifyResult?.passed && verifyResult.output" class="ocf-lab-state-text" data-testid="scenario-step-validated-output">{{ verifyResult.output }}</span>
          <span v-if="nextPosition" class="ocf-lab-state-chip">{{ t('scenarioPanel.stepLabel', { step: nextPosition }) }}</span>
        </template>
        <div v-else class="transition-provisioning" data-testid="scenario-step-preparing">
          <span class="ocf-lab-state-mark ocf-lab-state-mark--success"><Check :size="16" aria-hidden="true" /></span>
          <span class="ocf-lab-state-title">{{ t('scenarioPanel.preparingNextStep') }}</span>
          <span class="ocf-lab-state-text">{{ t('scenarioPanel.preparingHint') }}</span>
          <ProvisioningPhaseList :phase="stepProvisioningPhase" :phases="['step_setup']" />
        </div>
      </div>

      <!-- The step -->
      <template v-else-if="panelState === 'step'">
        <div class="ocf-lab-step-header" data-testid="scenario-step-header">
          <span
            v-if="stepTypeMeta"
            class="ocf-lab-step-tile"
            data-testid="scenario-step-type-chip"
            :class="`step-type-chip--${stepTypeMeta.key}`"
            :style="{ '--step-type-color': stepTypeMeta.color, '--step-type-bg': stepTypeMeta.bg } as any"
            :title="stepTypeMeta.label"
          >
            <component :is="stepTypeMeta.icon" :size="18" aria-hidden="true" />
            <span class="ocf-sr-only">{{ stepTypeMeta.label }}</span>
          </span>
          <h3 class="ocf-lab-step-title" data-testid="scenario-step-title" :title="displayedStep!.title">{{ displayedStep!.title }}</h3>
        </div>

        <div v-if="reviewingStep" class="review-banner" data-testid="scenario-review-banner">
          <span class="review-label">
            <Eye :size="16" aria-hidden="true" />
            {{ t('scenarioPanel.reviewingStep', { step: stepPosition(reviewingStep) }) }}
          </span>
          <button class="back-to-current-btn" data-testid="scenario-back-to-current" @click="backToCurrentStep">
            <ArrowLeft :size="16" aria-hidden="true" />
            {{ t('scenarioPanel.backToCurrent') }}
          </button>
        </div>

        <div
          ref="stepContentRef"
          class="step-content ocf-scroll-fade"
          :class="{ 'has-overflow': stepHasOverflow }"
          @click="handleExecClick"
          @scroll="checkStepFade"
        >
          <div v-if="displayedStep!.text" class="step-text markdown-content" v-html="renderedDisplayedStepText"></div>

          <ScenarioHintPanel
            :step="displayedStep"
            :has-progressive-hints="hasProgressiveHints"
            :revealed-hints="revealedHints"
            :is-revealing-hint="isRevealingHint"
            :show-hint="showHint"
            :hint-nudge-active="hintNudgeActive"
            :is-reviewing="!!reviewingStep"
            :audience="audience"
            @reveal-next="handleRevealNextHint"
            @toggle-hint="showHint = !showHint"
          />

          <!-- The step types whose control belongs after the text. -->
          <template v-if="!reviewingStep && !isReviewMode">
            <div v-if="resolvedStepType === 'info'" class="info-step">
              <p class="info-subtitle">
                <BookOpen :size="16" aria-hidden="true" />
                {{ t('scenarioPanel.infoSubtitle') }}
              </p>
              <div class="info-actions">
                <button v-if="currentPosition > 1" class="btn-secondary" @click="goToPreviousStep">
                  <ArrowLeft :size="16" aria-hidden="true" />
                  {{ t('scenarioPanel.previous') }}
                </button>
                <button class="verify-btn" data-testid="scenario-info-ack" :disabled="isVerifying || !canAnswer" @click="ackInfoStep">
                  <component :is="isVerifying ? Loader2 : Check" :size="16" :class="{ 'ocf-spin': isVerifying }" aria-hidden="true" />
                  {{ isVerifying ? t('scenarioPanel.verifying') : t('scenarioPanel.infoAck') }}
                </button>
              </div>
              <div v-if="verifyResult && !verifyResult.passed" class="verify-result failed" role="status" aria-live="polite">
                <div class="verify-result-header">
                  <CircleX :size="16" aria-hidden="true" />
                  <span>{{ verifyResult.output || t('scenarioPanel.failed') }}</span>
                </div>
              </div>
            </div>

            <template v-else-if="resolvedStepType === 'quiz' || resolvedStepType === 'survey'">
              <p v-if="quizTarget" class="ocf-quiz-elsewhere" data-testid="quiz-elsewhere">{{ t(machineHidden ? 'scenarioPanel.quizElsewhereNoMachine' : 'scenarioPanel.quizElsewhere') }}</p>
              <Teleport defer :to="quizTarget || 'body'" :disabled="!quizTarget">
                <ScenarioQuizPanel
                  :step="currentStep!"
                  :scenario-session-id="scenarioSessionId"
                  :is-active="canAnswer"
                  :is-submitting="isSubmittingQuiz"
                  :result="quizResult"
                  :submit-error="quizSubmitError"
                  @submit="handleSubmitQuiz"
                  @advance="advanceFromQuiz"
                  @finish="finishFromQuiz"
                  @retry="onQuizRetry"
                />
              </Teleport>
            </template>
          </template>

          <!-- A submitted quiz, revisited: the answers and the correction. -->
          <ScenarioQuizPanel
            v-else-if="displayedStep?.quiz_result"
            :step="displayedStep"
            :scenario-session-id="scenarioSessionId"
            :is-active="false"
            :is-submitting="false"
            :result="displayedStep.quiz_result"
            replay
          />
        </div>
      </template>

      <div v-else class="ocf-lab-state panel-empty">
        <span class="ocf-lab-state-mark ocf-lab-state-mark--neutral"><Info :size="16" aria-hidden="true" /></span>
        <span class="ocf-lab-state-text">{{ t('scenarioPanel.noScenario') }}</span>
      </div>

      <!-- The step's actions: always in place on a console or flag step, and
           disabled while there is nothing to check (loading, validated, held at
           the gate, broken), so the panel never changes shape around them. -->
      <div v-if="showsActionsBar" class="step-actions-bar">
        <template v-if="actionStepType === 'flag'">
          <ScenarioFlagSubmit
            class="step-action-flag"
            v-model="flagValue"
            :is-active="actionsLive"
            :is-submitting="isSubmittingFlag"
            :result="flagResult"
            @submit="handleSubmitFlag"
          />
        </template>
        <ScenarioVerifyButton
          v-else
          class="step-action-main"
          :is-active="actionsLive"
          :is-verifying="isVerifying"
          @verify="handleVerify"
        />
        <!-- The way out of a step the learner has made unwinnable: only the
             environment is rebuilt, earlier steps stand. Arms first, acts on
             the second click. A step with no setup of its own has nothing to
             rebuild, and no button. -->
        <button
          v-if="currentStep?.resettable !== false"
          class="step-reset-btn"
          :class="{ armed: resetArmed }"
          :disabled="!actionsLive || isResetting"
          data-testid="scenario-reset-step"
          :title="t('scenarioPanel.resetStepTitle')"
          @click="handleResetStep"
        >
          <Loader2 v-if="isResetting" :size="16" class="ocf-spin" aria-hidden="true" />
          {{ isResetting ? t('scenarioPanel.resetting') : resetArmed ? t('scenarioPanel.resetConfirm') : say('resetStep') }}
        </button>
        <!-- Reserved: what the last check found, by its button, where the
             learner looks; it holds its height when empty, so nothing moves. -->
        <div v-if="actionStepType !== 'flag'" class="step-verify-slot" data-testid="scenario-verify-slot">
          <ScenarioVerifyOutcome v-if="!reviewingStep && verifyResult" :result="verifyResult" />
        </div>
        <!-- Reserved: the warning and the error share it, and it holds its
             height when empty, so nothing moves. -->
        <p class="step-reset-note">{{ resetError || (resetArmed ? t('scenarioPanel.resetWarning') : '') }}</p>
      </div>
      <div v-else-if="panelState === 'completed' && audience === 'class'" class="step-actions-bar">
        <!-- A challenge's visitor has no account, so no list of runs: their page shows the result. -->
        <router-link to="/my-labs" class="step-action-main verify-btn view-results-link">{{ t('scenarioPanel.viewMyScenarios') }}</router-link>
      </div>

      <!-- Progress: a status line at the foot of the panel. -->
      <div v-if="totalSteps > 0" class="progress-bar">
        <span class="progress-label">{{ stepCountLabel }}</span>
        <div class="progress-dots" data-testid="scenario-progress-dots" role="status" :aria-label="stepCountLabel">
          <span
            v-for="n in totalSteps"
            :key="n"
            class="progress-dot"
            data-testid="scenario-progress-dot"
            :class="{
              completed: n < currentPosition || panelState === 'completed',
              active: n === currentPosition && panelState !== 'completed',
              locked: n > currentPosition,
              clickable: panelState === 'step' && (n <= currentPosition || canSkip),
              reviewing: reviewingStep && n === stepPosition(reviewingStep)
            }"
            :title="canSkip && n > currentPosition ? t('scenarioPanel.skipToStepTitle', { step: n }) : undefined"
            @click="panelState === 'step' && onDotClick(n)"
          ></span>
        </div>
        <!-- A challenge has its one clock in its page header. -->
        <!-- A run that is over has no running clock; a finished one's summary gives its time. -->
        <ScenarioElapsedTimer v-if="audience === 'class' && panelState !== 'completed' && !isReviewMode" :started-at="clockStart" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, BookOpen, Check, CircleCheck, CircleHelp, CircleX, ClipboardList, Eye, Flag, Info, Loader2, RotateCw, Server, Terminal, TriangleAlert, Trophy } from 'lucide-vue-next'
import { ref, computed, onMounted, onBeforeUnmount, watch, type Ref, type Component } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useNotification } from '../../composables/useNotification'
import { useScenarioSession } from '../../composables/useScenarioSession'
import { scenarioSessionService, quizResultAwaitsReview } from '../../services/domain/scenario'
import ScenarioElapsedTimer from './ScenarioElapsedTimer.vue'
import ScenarioVerifyButton from './ScenarioVerifyButton.vue'
// Shared panel styles, unscoped on purpose (children's roots, every selector
// prefixed with `.scenario-panel `). Imported as a stylesheet rather than as
// a <style src>: vite-plugin-vue lost the descriptor of that block.
import './scenarioPanel.shared.css'
import ScenarioVerifyOutcome from './ScenarioVerifyOutcome.vue'
import ScenarioFlagSubmit from './ScenarioFlagSubmit.vue'
import ScenarioQuizPanel from './ScenarioQuizPanel.vue'
import ScenarioHintPanel from './ScenarioHintPanel.vue'
import ProvisioningPhaseList from './ProvisioningPhaseList.vue'
import ScenarioStepSkeleton from './ScenarioStepSkeleton.vue'
import type { ScenarioAudience } from './scenarioAudience'
import { formatClock } from '../../utils/formatClock'
import type {
  VerifyStepResponse,
  SubmitFlagResponse,
  SubmitQuizResponse,
  ScenarioInfo,
  CurrentStepResponse
} from '../../services/domain/scenario'

interface Props {
  scenarioSessionId: string
  isActive: boolean
  sessionStatus?: string | null
  // Who runs the lab: a class (an account, a trainer behind it) or the public
  // (a challenge's visitor, with neither). It sets the wording, never the rules.
  audience?: ScenarioAudience
  // The class page lets the learner fold the panel away; a challenge's
  // player has no room it would give back.
  collapsible?: boolean
  // Where the page wants a live quiz drawn: a selector for an element in its
  // main area. The panel then keeps the step header and a line pointing there.
  quizTarget?: string
  // The run shows no machine (a lab of quizzes only): never point at a terminal.
  machineHidden?: boolean
  // A lab run of several machines: their names, which the abandon deletes.
  labMachines?: string[]
  // When the clock starts, if not at the run's own start: null waits.
  clockStartedAt?: string | null
}

const props = withDefaults(defineProps<Props>(), {
  sessionStatus: null,
  audience: 'class',
  collapsible: true
})

const emit = defineEmits<{
  'session-completed': []
  'session-abandoned': []
  'session-abandon-failed': []
  'paste-command': [command: string]
  'scenario-info-loaded': [info: ScenarioInfo]
  'collapsed': [collapsed: boolean]
  'flag-validated': []
  // The run went into, or came out of, a step's setup. The page gates Stop on
  // it: stopping the terminal mid-setup fails the setup.
  'session-status': [status: string]
  // A hint was revealed: a challenge's page counts its penalty.
  'hint-revealed': [level: number]
  // The machine the current step runs on ('' for the main one), in a lab of
  // several: the page opens that machine's terminal.
  'step-machine': [machine: string]
}>()

const isReviewMode = computed(() =>
  props.sessionStatus === 'completed' || props.sessionStatus === 'abandoned'
)

// While the run is being set up (a launch's setup, a rebuild's replay) the
// backend refuses verify with 409: do not offer it.
const canAnswer = computed(() => props.isActive && props.sessionStatus !== 'provisioning')

const { showConfirm, showError } = useNotification()

const { t } = useTranslations({
  en: {
    scenarioPanel: {
      step: 'Step',
      verifying: 'Verifying...',
      failed: 'Not quite right. Check the output and try again.',
      abandonConfirm: 'This attempt ends and cannot be resumed. You can start a new attempt later.',
      abandonConfirmLab: 'This attempt ends and cannot be resumed: the {n} machines of the lab ({names}) and everything you did on them will be deleted. You can start a new attempt later.',
      abandonTitle: 'Abandon the attempt?',
      confirmButtonText: 'Yes, abandon',
      abandonError: 'Failed to abandon lab. The session is still active.',
      cancelButtonText: 'Cancel',
      completed: 'Lab completed',
      error: 'The lab could not be loaded.',
      retry: 'Retry',
      noScenario: 'No lab running',
      collapsePanel: 'Collapse panel',
      expandPanel: 'Expand panel',
      viewMyScenarios: 'Back to my labs',
      stepValidated: 'Step validated!',
      surveyRecorded: 'Thank you, your answers have been sent.',
      preparingNextStep: 'Preparing the next step…',
      preparingHint: 'Installing what the next step needs. This usually takes a few seconds.',
      // Scenario-neutral on purpose: this panel serves every scenario, so the
      // copy says "step", never "level".
      preparingFailedTitle: 'The step could not be prepared',
      preparingFailedBody: 'This is not a puzzle: the machine could not be prepared. If it fails again, tell your trainer.',
      preparingRetry: 'Try again',
      preparingRetrying: 'Preparing…',
      stepsCompleted: 'Steps passed',
      totalTime: 'Time spent',
      resetStep: 'Reset step',
      stepValidatedTitle: 'Step validated',
      stepLabel: 'Step {step}',
      waitingFor: 'Waiting for step {step}',
      resetConfirm: 'Reset — are you sure?',
      resetting: 'Rebuilding...',
      resetWarning: 'This rebuilds this step only. Earlier steps are kept.',
      resetFailed: 'Could not rebuild this step. Try again in a moment.',
      resetStepTitle: 'Rebuild this step if you have made it impossible to finish',
      reviewingStep: 'Reviewing step {step}',
      backToCurrent: 'Back to current step',
      sessionCompleted: 'Lab Completed',
      sessionAbandoned: 'Lab Abandoned',
      // Step type chips
      typeTerminal: 'Terminal',
      typeFlag: 'Flag',
      typeInfo: 'Reading',
      typeQuiz: 'Quiz',
      typeSurvey: 'Survey',
      // Info step
      infoSubtitle: 'Reading — no exercise',
      quizElsewhere: 'Answer the quiz in the main area. The terminal stays available underneath.',
      quizElsewhereNoMachine: 'Answer the quiz in the main area.',
      infoAck: "I've read this, next",
      previous: 'Previous',
      // Quiz step
      quizSubmitError: 'Failed to submit your answers. Please try again.',
      // Trainer skipping their own run
      skipToStepTitle: 'Go to step {step} (trainer)',
      skipConfirmTitle: 'Go to step {step}',
      skipConfirm: 'Your run moves straight to step {step}: the steps in between are marked skipped and only the setup of step {step} runs.',
      skipFailed: 'Could not move to that step.',
      waitingAtGate: 'Your trainer opens the next step for the whole class at the same time.'
    },
    scenarioPanelPublic: {
      preparingFailedBody: 'This is not a puzzle: the machine could not be prepared.',
      resetStep: 'Restart the step'
    }
  },
  fr: {
    scenarioPanel: {
      step: 'Étape',
      verifying: 'Vérification...',
      failed: 'Pas tout à fait. Vérifiez la sortie et réessayez.',
      abandonConfirm: 'Cette tentative prend fin et ne pourra pas être reprise. Vous pourrez recommencer une nouvelle tentative plus tard.',
      abandonConfirmLab: 'Cette tentative prend fin et ne pourra pas être reprise : les {n} machines du lab ({names}) et tout ce que vous y avez fait seront supprimés. Vous pourrez recommencer une nouvelle tentative plus tard.',
      abandonTitle: 'Abandonner la tentative ?',
      confirmButtonText: 'Oui, abandonner',
      abandonError: 'Échec de l\'abandon du lab. La session est toujours active.',
      cancelButtonText: 'Annuler',
      completed: 'Lab terminé',
      error: 'Le lab n\'a pas pu être chargé.',
      retry: 'Réessayer',
      noScenario: 'Aucun lab en cours',
      collapsePanel: 'Replier le panneau',
      expandPanel: 'Déplier le panneau',
      viewMyScenarios: 'Retour à mes labs',
      stepValidated: 'Étape validée !',
      surveyRecorded: 'Merci, vos réponses ont été envoyées.',
      preparingNextStep: 'Préparation de l\'étape suivante…',
      preparingHint: 'Installation des éléments nécessaires à l\'étape suivante. Cela prend généralement quelques secondes.',
      preparingFailedTitle: 'La préparation de l\'étape a échoué',
      preparingFailedBody: 'Ce n\'est pas une énigme\u00a0: la machine n\'a pas pu être préparée. Si l\'erreur revient, prévenez votre formateur.',
      preparingRetry: 'Réessayer',
      preparingRetrying: 'Préparation…',
      stepsCompleted: 'Étapes réussies',
      totalTime: 'Temps passé',
      resetStep: 'Réinitialiser l\'étape',
      stepValidatedTitle: 'Étape validée',
      stepLabel: 'Étape {step}',
      waitingFor: 'En attente de l\'étape {step}',
      resetConfirm: 'Réinitialiser — c\'est sûr ?',
      resetting: 'Reconstruction...',
      resetWarning: 'Seule cette étape est reconstruite. Les précédentes sont conservées.',
      resetFailed: 'Reconstruction impossible. Réessayez dans un instant.',
      resetStepTitle: 'Reconstruire cette étape si vous l\'avez rendue impossible à terminer',
      reviewingStep: 'Révision de l\'étape {step}',
      backToCurrent: 'Retour à l\'étape en cours',
      sessionCompleted: 'Lab terminé',
      sessionAbandoned: 'Lab abandonné',
      // Step type chips
      typeTerminal: 'Terminal',
      typeFlag: 'Drapeau',
      typeInfo: 'Lecture',
      typeQuiz: 'Quiz',
      typeSurvey: 'Questionnaire',
      // Info step
      infoSubtitle: 'Lecture — pas d\'exercice',
      quizElsewhere: 'Répondez au quiz dans la zone principale. Le terminal reste disponible en dessous.',
      quizElsewhereNoMachine: 'Répondez au quiz dans la zone principale.',
      infoAck: 'J\'ai lu, suivant',
      previous: 'Précédent',
      // Quiz step
      quizSubmitError: 'Échec de l\'envoi de vos réponses. Réessayez.',
      // Trainer skipping their own run
      skipToStepTitle: 'Aller à l\'étape {step} (formateur)',
      skipConfirmTitle: 'Aller à l\'étape {step}',
      skipConfirm: 'Votre session passe directement à l\'étape {step} : les étapes intermédiaires sont marquées comme sautées et seule la préparation de l\'étape {step} s\'exécute.',
      skipFailed: 'Impossible de passer à cette étape.',
      waitingAtGate: 'Votre formateur ouvre l\'étape suivante pour toute la classe en même temps.'
    },
    // A challenge's visitor: "lab", never "scénario", and no trainer to turn to.
    scenarioPanelPublic: {
      preparingFailedBody: 'Ce n\'est pas une énigme\u00a0: la machine n\'a pas pu être préparée.',
      resetStep: 'Recommencer l\'étape'
    }
  }
})

// The lines a challenge's visitor reads differently: no trainer to report to.
function say(key: 'preparingFailedBody' | 'resetStep'): string {
  return t(`${props.audience === 'public' ? 'scenarioPanelPublic' : 'scenarioPanel'}.${key}`)
}

// Session/step DATA, loading, review-navigation and DOM helpers live in the
// composable; transient interaction state (verify/flag/quiz/hint) stays here.
const session = useScenarioSession(
  () => props.scenarioSessionId,
  {
    paste: (cmd) => emit('paste-command', cmd),
    scenarioInfoLoaded: (info) => emit('scenario-info-loaded', info)
  }
)
const {
  isLoading,
  loadError,
  isSessionCompleted,
  currentStep,
  totalSteps,
  scenarioInfo,
  sessionStartedAt,
  sessionCompletedAt,
  reviewingStep,
  stepHasOverflow,
  checkStepFade,
  displayedStep,
  renderedDisplayedStepText,
  resolvedStepType,
  hasProgressiveHints,
  renderedFinishText,
  navigateToStep,
  backToCurrentStep,
  goToPreviousStep,
  handleExecClick
} = session

// State
const isCollapsed = ref(false)
const showHint = ref(false)

// Progressive hints state
type RevealedHint = { level: number; content: string }
// Revealed hints belong to their step: the current step's and a reviewed past
// step's are kept apart, so a review never overwrites the hints the learner
// returns to.
const currentHints = ref<RevealedHint[]>([])
const reviewedHints = ref<RevealedHint[]>([])
// Each new step, not a review of a past one (that is reviewingStep).
watch(
  () => currentStep.value && `${currentStep.value.step_order}:${currentStep.value.machine ?? ''}`,
  key => { if (key !== null) emit('step-machine', currentStep.value?.machine ?? '') }
)

const revealedHints = computed(() => (reviewingStep.value ? reviewedHints.value : currentHints.value))

// A step's already-revealed hints, fetched level by level. The caller keeps them
// only if that step is still the one it loaded them for: a slow fetch must not
// land on the step that replaced it.
async function fetchRevealedHints(step: CurrentStepResponse): Promise<RevealedHint[]> {
  const hints: RevealedHint[] = []
  for (let level = 1; level <= step.hints_revealed; level++) {
    try {
      const hint = await scenarioSessionService.revealHint(props.scenarioSessionId, step.step_order, level)
      hints.push({ level: hint.level, content: hint.content })
    } catch {
      break
    }
  }
  return hints
}
const isRevealingHint = ref(false)


// Verify state
const isVerifying = ref(false)
const resetError = ref('')
const verifyResult = ref<VerifyStepResponse | null>(null)

// Flag state
const flagValue = ref('')
const isSubmittingFlag = ref(false)
const flagResult = ref<SubmitFlagResponse | null>(null)

// ---- Step transition ----
//
// One variable, not three. The advance moves through a small sequence — the
// validated check, then either an environment wait or straight to the next
// step — and 'failed' is one of its outcomes rather than a separate flag. Three
// booleans to describe one position meant every transition had to write all of
// them, and the failure path in particular had to remember to clear two.
type TransitionState = 'idle' | 'validated' | 'provisioning' | 'loading' | 'failed'
const transitionState = ref<TransitionState>('idle')

// The full-panel transition covers everything except the terminal states.
const isTransitioning = computed(
  () => transitionState.value !== 'idle' && transitionState.value !== 'failed'
)
const provisioningError = computed(() => transitionState.value === 'failed')

// The type of the step being moved to, from the moment the move starts until
// it is loaded. Left unknown, the page fell back to the terminal layout for
// every transition and the learner saw a console between two quizzes.
const incomingStepType = ref<string | undefined>()

// The type of the step with this order, from the list the current step carries.
// No order means the next step in display order.
function stepTypeAt(order: number | undefined): string | undefined {
  const step = currentStep.value
  if (!step?.step_types || !step.step_orders) return undefined
  const index = order === undefined ? stepPosition(step) : step.step_orders.indexOf(order)
  return step.step_types[index]
}

// ---- Per-step provisioning (async next-step preparation) ----
const STEP_PROVISION_POLL_MS = 2_000
// Poll ceiling when the backend states no timeout of its own. It must sit above
// whatever the backend allows a step script, so that the backend reaches
// setup_failed — an honest error — before the panel gives up on its own.
//
// It is a floor for that rule, not a statement of it: a step can declare
// background_timeout_seconds freely, so no constant here can be guaranteed
// above it. When the backend states its timeout we use that plus a margin,
// which is the case that actually holds the invariant; this value only covers
// a response that carried none.
const STEP_PROVISION_FALLBACK_CEILING_MS = 120_000
// Margin added on top of a backend-stated timeout for the same reason.
const STEP_PROVISION_MARGIN_MS = 30_000

const stepProvisioningPhase = ref('')
let stepProvisioningTimer: ReturnType<typeof setInterval> | null = null
let validatedHoldTimer: ReturnType<typeof setTimeout> | null = null

function stopStepProvisioningPoll() {
  if (stepProvisioningTimer) {
    clearInterval(stepProvisioningTimer)
    stepProvisioningTimer = null
  }
  if (validatedHoldTimer) {
    clearTimeout(validatedHoldTimer)
    validatedHoldTimer = null
  }
}

function startStepProvisioningPoll(timeoutSeconds?: number) {
  transitionState.value = 'provisioning'
  emit('session-status', 'provisioning')
  stepProvisioningPhase.value = 'step_setup'
  const ceiling = timeoutSeconds
    ? timeoutSeconds * 1000 + STEP_PROVISION_MARGIN_MS
    : STEP_PROVISION_FALLBACK_CEILING_MS
  const deadline = Date.now() + ceiling
  stopStepProvisioningPoll()
  stepProvisioningTimer = setInterval(async () => {
    let status: string | null = null
    try {
      const info = await scenarioSessionService.getSessionInfo(props.scenarioSessionId)
      status = info?.status ?? null
      if (info?.provisioning_phase) {
        stepProvisioningPhase.value = info.provisioning_phase
      }
    } catch {
      // Transient poll failure — the deadline below bounds retries
    }
    if (status === 'active') {
      stopStepProvisioningPoll()
      emit('session-status', 'active')
      transitionState.value = 'loading'
      loadCurrentStep()
    } else if (status === 'setup_failed' || Date.now() > deadline) {
      stopStepProvisioningPoll()
      if (status) emit('session-status', status)
      transitionState.value = 'failed'
    }
  }, STEP_PROVISION_POLL_MS)
}

// Shared success path for verify / flag / quiz: show the full-panel check,
// then either load the next step directly or enter the provisioning wait when
// the backend left it running async.
//
// The hold is tracked so it can be cancelled. Untracked, leaving the scenario
// during those two seconds still fired the callback afterwards and started a
// polling interval on a torn-down component, which nothing was then left to
// stop.
function advanceAfterSuccess(
  result: {
    next_step?: number
    next_step_provisioning?: boolean
    provisioning_timeout_seconds?: number
    next_step_provisioning_failed?: boolean
  },
  validatedMs = 2000
) {
  stopStepProvisioningPoll()
  incomingStepType.value = stepTypeAt(result.next_step)
  transitionState.value = 'validated'
  validatedHoldTimer = setTimeout(() => {
    validatedHoldTimer = null
    // The two flags are the backend's two failure shapes and never both true:
    // preparation left running reports next_step_provisioning and fails later
    // through the poll, while preparation that ran inline and failed reports
    // next_step_provisioning_failed on this very response and leaves the
    // session 'active'. That second case has nothing to poll, so reading the
    // flag here is the only way it can ever surface — without it the learner
    // lands on a step whose environment was never built and nothing says so.
    enterStep(result)
  }, validatedMs)
}

// Shows the step the run moved to, or waits for its setup, or offers the retry
// when that setup failed inline.
function enterStep(result: {
  next_step_provisioning?: boolean
  provisioning_timeout_seconds?: number
  next_step_provisioning_failed?: boolean
}) {
  if (result.next_step_provisioning_failed) {
    transitionState.value = 'failed'
  } else if (result.next_step_provisioning) {
    startStepProvisioningPoll(result.provisioning_timeout_seconds)
  } else {
    transitionState.value = 'loading'
    loadCurrentStep()
  }
}

// Shared outcome of a passed step (verify, flag, the gate's release): wait at
// the teacher's gate, move to the next step, or finish the scenario.
function proceedAfterPass(result: VerifyStepResponse | SubmitFlagResponse) {
  if (result.waiting_at_gate) {
    waitingAtGate.value = true
  } else if (result.next_step !== undefined && result.next_step !== null) {
    advanceAfterSuccess(result)
  } else {
    finishAfterValidated()
  }
}

// The last step passed: say so, as for any step, then show the end. The lab
// ended at the pass, not after the pause.
function finishAfterValidated() {
  seenEndedAt.value = Date.now()
  transitionState.value = 'validated'
  validatedHoldTimer = setTimeout(() => {
    validatedHoldTimer = null
    transitionState.value = 'idle'
    isSessionCompleted.value = true
    emit('session-completed')
  }, 2000)
}

// ---- Waiting at the teacher's gate ----
//
// The run stays on a passed step until the teacher releases the class. The
// panel reads the current step every 5 s, plus up to 3 s of jitter so a class
// released at once does not hit the server in one burst, and only while the
// page is on screen. It reads GET current-step rather than POST /continue:
// /continue shares the learner's rate limit with verify, quiz and flag, so it
// is called once, when the gate has opened.
const GATE_POLL_MS = 5_000
const GATE_POLL_JITTER_MS = 3_000
const waitingAtGate = ref(false)
let gatePollTimer: ReturnType<typeof setTimeout> | null = null

function stopGatePoll() {
  if (gatePollTimer) {
    clearTimeout(gatePollTimer)
    gatePollTimer = null
  }
}

function scheduleGatePoll() {
  stopGatePoll()
  gatePollTimer = setTimeout(pollGate, GATE_POLL_MS + Math.random() * GATE_POLL_JITTER_MS)
}

async function pollGate() {
  gatePollTimer = null
  if (document.hidden) {
    scheduleGatePoll()
    return
  }
  try {
    const step = await scenarioSessionService.getCurrentStep(props.scenarioSessionId)
    // Unmounted or reloaded meanwhile: this answer is for nobody.
    if (!waitingAtGate.value) return
    if (!step.waiting_at_gate) {
      const result = await scenarioSessionService.continueAfterGate(props.scenarioSessionId)
      if (!waitingAtGate.value) return
      // Closed again between the two calls: keep waiting.
      if (!result.waiting_at_gate) {
        waitingAtGate.value = false
        proceedAfterPass(result)
        return
      }
    }
  } catch (err: any) {
    // 409: the step is not done after all — the run moved under us, so show
    // where it really is rather than wait forever.
    if (err?.response?.status === 409 && waitingAtGate.value) {
      waitingAtGate.value = false
      loadCurrentStep()
      return
    }
    // Anything else is transient; the next poll retries.
  }
  if (waitingAtGate.value) scheduleGatePoll()
}

watch(waitingAtGate, (waiting) => (waiting ? scheduleGatePoll() : stopGatePoll()))

// A trainer running the lab themselves may jump ahead, as they can from the
// class view for a learner. Learners never see it: can_run is the backend's
// verdict, and the backend refuses the skip on the same rule.
const canSkip = computed(() => scenarioInfo.value?.can_run === true && canAnswer.value && !isReviewMode.value)

async function onDotClick(position: number) {
  if (position <= currentPosition.value) {
    navigateToStep(orderForPosition(position))
    return
  }
  if (!canSkip.value) return
  const confirmed = await showConfirm(
    t('scenarioPanel.skipConfirm', { step: position }),
    t('scenarioPanel.skipConfirmTitle', { step: position })
  )
  if (!confirmed) return
  try {
    const target = orderForPosition(position)
    const result = await scenarioSessionService.skipToStep(props.scenarioSessionId, target)
    incomingStepType.value = stepTypeAt(target)
    enterStep(result)
  } catch (err: any) {
    showError(err.response?.data?.error_message || t('scenarioPanel.skipFailed'))
  }
}

// The retry offered on a provisioning failure. Reloading the step was never a
// retry: it re-fetched the description of a step whose environment was never
// built, so the learner landed on an unsolvable level with no way out.
// reprovision-step re-runs the setup that failed, which is the only thing that
// can put the session back into a playable state.
const isRetryingProvisioning = ref(false)

async function retryStepProvisioning() {
  if (isRetryingProvisioning.value) return
  isRetryingProvisioning.value = true
  try {
    const result = await scenarioSessionService.reprovisionStep(props.scenarioSessionId)
    // The backend decides whether the retry runs inline or in the background;
    // 'provisioning' means poll again, anything else means it is already done.
    if (result.status === 'provisioning') {
      startStepProvisioningPoll()
    } else {
      emit('session-status', 'active')
      transitionState.value = 'loading'
      await loadCurrentStep()
    }
  } catch (err) {
    console.error('Failed to reprovision step:', err)
    transitionState.value = 'failed'
  } finally {
    isRetryingProvisioning.value = false
  }
}

// Quiz state (submit orchestration; answer state lives in ScenarioQuizPanel)
const isSubmittingQuiz = ref(false)
const quizResult = ref<SubmitQuizResponse | null>(null)
const quizSubmitError = ref<string>('')

// Hint-nudge state (terminal step only): pulse hint button after 90s idle
const HINT_NUDGE_DELAY_MS = 90000
const hintNudgeActive = ref(false)
const hintNudgeTimer: Ref<ReturnType<typeof setTimeout> | null> = ref(null)
const hintNudgeDismissed = ref(false)

function startHintNudgeTimer() {
  stopHintNudgeTimer()
  hintNudgeActive.value = false
  if (hintNudgeDismissed.value) return
  hintNudgeTimer.value = setTimeout(() => {
    // Only pulse if a hint is still available and the user has not revealed any
    if (
      !hintNudgeDismissed.value &&
      hasProgressiveHints.value &&
      revealedHints.value.length === 0
    ) {
      hintNudgeActive.value = true
    }
  }, HINT_NUDGE_DELAY_MS)
}

function stopHintNudgeTimer() {
  if (hintNudgeTimer.value) {
    clearTimeout(hintNudgeTimer.value)
    hintNudgeTimer.value = null
  }
  hintNudgeActive.value = false
}

// Display position of a step (1-based). Orders are data-driven (0- or
// 1-based by authoring path), so `step_order + 1` reads "Étape 3 / 2" on
// 1-based scenarios — always prefer the backend-provided position and only
// fall back to the old arithmetic against an older backend.
function stepPosition(step: { position?: number; step_order: number } | null | undefined): number {
  if (!step) return 0
  return step.position || step.step_order + 1
}

// Display position of the current step; drives the counter and the dots.
const currentPosition = computed(() => stepPosition(currentStep.value))

// Maps a display position (1-based) back to the step order to navigate to.
function orderForPosition(position: number): number {
  const orders = currentStep.value?.step_orders
  return orders && orders.length >= position ? orders[position - 1] : position - 1
}

// Step counter label (e.g. "Step 2 / 5" or "Étape 2 / 5")
const stepCountLabel = computed(() => {
  if (!currentStep.value) return ''
  return `${t('scenarioPanel.step')} ${currentPosition.value} / ${totalSteps.value}`
})

// The lab's clock: from the page's start (the briefing closed), else the run's.
const clockStart = computed(() => props.clockStartedAt === undefined ? sessionStartedAt.value : props.clockStartedAt)

// When the lab ended: the server's time once read, else the moment this page
// saw it finish.
const seenEndedAt = ref<number | null>(null)
watch(isSessionCompleted, completed => {
  if (completed && seenEndedAt.value === null) seenEndedAt.value = Date.now()
}, { immediate: true })
const endedAt = computed(() =>
  sessionCompletedAt.value ? new Date(sessionCompletedAt.value).getTime() : seenEndedAt.value)

// The completion summary's time: the clock, stopped when the lab ended.
const formattedElapsedTime = computed(() => {
  if (!clockStart.value || endedAt.value === null) return null
  return formatClock(endedAt.value - new Date(clockStart.value).getTime())
})

// The step a validated one leads to, for the "Step N" chip: the next in order.
const nextPosition = computed(() => (currentPosition.value < totalSteps.value ? currentPosition.value + 1 : null))

// The type of step the actions bar serves: the one on screen, or coming.
// No type yet (the first load) is a console step, the common case.
const actionStepType = computed(() => layoutStepType.value || currentStep.value?.step_type || 'terminal')

const showsActionsBar = computed(() =>
  !isReviewMode.value && !reviewingStep.value &&
  (actionStepType.value === 'terminal' || actionStepType.value === 'flag') &&
  !['completed', 'load-error', 'empty'].includes(panelState.value))

// The actions answer only on a step that can be answered.
const actionsLive = computed(() => panelState.value === 'step' && canAnswer.value)


interface StepTypeMeta {
  key: 'terminal' | 'flag' | 'info' | 'quiz' | 'survey'
  icon: Component
  label: string
  color: string
  bg: string
}

// Which of the panel's mutually exclusive views is on screen, in priority
// order. One expression, because the header has to agree with it: a step title
// in the header while a preparation failure is showing would tell the learner
// they are on a level they never reached.
type PanelState = 'loading' | 'load-error' | 'provisioning-error' | 'completed' | 'waiting' | 'transitioning' | 'step' | 'empty'

const panelState = computed<PanelState>(() => {
  // ocf-core's "Setting up environment..." placeholder is not a step to show.
  if (isLoading.value || currentStep.value?.status === 'provisioning') return 'loading'
  if (loadError.value) return 'load-error'
  if (provisioningError.value) return 'provisioning-error'
  if (isSessionCompleted.value) return 'completed'
  if (waitingAtGate.value) return 'waiting'
  if (isTransitioning.value) return 'transitioning'
  if (currentStep.value) return 'step'
  return 'empty'
})

const stepTypeMeta = computed<StepTypeMeta | null>(() => {
  if (!displayedStep.value) return null
  const map: Record<StepTypeMeta['key'], StepTypeMeta> = {
    terminal: {
      key: 'terminal',
      icon: Terminal,
      label: t('scenarioPanel.typeTerminal'),
      color: 'var(--scenario-node-terminal)',
      bg: 'var(--scenario-node-terminal-bg)'
    },
    flag: {
      key: 'flag',
      icon: Flag,
      label: t('scenarioPanel.typeFlag'),
      color: 'var(--scenario-node-flag)',
      bg: 'var(--scenario-node-flag-bg)'
    },
    info: {
      key: 'info',
      icon: BookOpen,
      label: t('scenarioPanel.typeInfo'),
      color: 'var(--scenario-node-info)',
      bg: 'var(--scenario-node-info-bg)'
    },
    quiz: {
      key: 'quiz',
      icon: CircleHelp,
      label: t('scenarioPanel.typeQuiz'),
      color: 'var(--scenario-node-quiz)',
      bg: 'var(--scenario-node-quiz-bg)'
    },
    survey: {
      key: 'survey',
      icon: ClipboardList,
      label: t('scenarioPanel.typeSurvey'),
      color: 'var(--scenario-node-survey)',
      bg: 'var(--scenario-node-survey-bg)'
    }
  }
  return map[resolvedStepType.value]
})

async function handleRevealNextHint() {
  if (isRevealingHint.value || !displayedStep.value) return
  isRevealingHint.value = true
  try {
    const nextLevel = revealedHints.value.length + 1
    const result = await scenarioSessionService.revealHint(
      props.scenarioSessionId,
      displayedStep.value.step_order,
      nextLevel
    )
    ;(reviewingStep.value ? reviewedHints : currentHints).value.push({ level: result.level, content: result.content })
    emit('hint-revealed', result.level)
    // Dismiss the hint-nudge for the rest of the session once a hint has been revealed
    hintNudgeDismissed.value = true
    stopHintNudgeTimer()
  } catch (err: any) {
    console.error('Failed to reveal hint:', err)
  } finally {
    isRevealingHint.value = false
  }
}

// When entering review of a past step, reset the hint UI and load that step's
// already-revealed hints (the composable owns the step fetch + DOM refresh;
// hint state stays here). Clearing review (back to current) just hides the hint.
watch(reviewingStep, async (step) => {
  showHint.value = false
  reviewedHints.value = []
  if (!step) return
  const hints = await fetchRevealedHints(step)
  if (reviewingStep.value === step) reviewedHints.value = hints
})

// Load collapse state from localStorage
const COLLAPSE_KEY = 'scenario_panel_collapsed'
const savedCollapsed = localStorage.getItem(COLLAPSE_KEY)
if (savedCollapsed !== null) {
  isCollapsed.value = savedCollapsed === 'true'
}

function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value
  localStorage.setItem(COLLAPSE_KEY, String(isCollapsed.value))
  emit('collapsed', isCollapsed.value)
}


async function loadCurrentStep() {
  // Transient interaction state lives in the component — reset it here.
  verifyResult.value = null
  flagResult.value = null
  flagValue.value = ''
  showHint.value = false
  currentHints.value = []
  reviewingStep.value = null
  quizResult.value = null
  quizSubmitError.value = ''
  hintNudgeDismissed.value = false
  waitingAtGate.value = false
  stopHintNudgeTimer()
  stopStepProvisioningPoll()

  // The composable owns the step DATA load + DOM refresh and returns the step.
  const step = await session.loadStepData({ skipSpinner: isTransitioning.value })
  transitionState.value = 'idle'
  incomingStepType.value = undefined

  // Reloaded while held at the gate: back to the waiting state. A finished
  // step on a run still going is held too, or was until the gate opened while
  // the page was closed: the backend refuses its answer, so wait, and the gate
  // poll calls /continue on its next read if the gate is already open.
  waitingAtGate.value = !!step?.waiting_at_gate || (step?.status === 'completed' && !isReviewMode.value)

  if (step) {
    const hints = await fetchRevealedHints(step)
    if (currentStep.value?.step_order !== step.step_order) return
    currentHints.value = hints

    // Start the hint-nudge timer for terminal steps that still have an unrevealed hint
    if (resolvedStepType.value === 'terminal' && hasProgressiveHints.value && revealedHints.value.length === 0) {
      startHintNudgeTimer()
    }
  }
}

// Resetting destroys whatever the learner built in this step, so the button
// arms first and acts on the second click. A modal for something this small
// would be heavier than the mistake it prevents.
const isResetting = ref(false)
const resetArmed = ref(false)
let resetDisarmTimer: ReturnType<typeof setTimeout> | null = null

function disarmReset() {
  resetArmed.value = false
  if (resetDisarmTimer) {
    clearTimeout(resetDisarmTimer)
    resetDisarmTimer = null
  }
}

async function handleResetStep() {
  if (isResetting.value || !props.isActive) return

  if (!resetArmed.value) {
    resetArmed.value = true
    resetDisarmTimer = setTimeout(disarmReset, 5000)
    return
  }
  disarmReset()

  isResetting.value = true
  try {
    await scenarioSessionService.reprovisionStep(props.scenarioSessionId)
    // loadCurrentStep already clears every transient bit of interaction state,
    // so a stale "Not quite right" cannot outlive the world it judged.
    await loadCurrentStep()
  } catch (err) {
    resetError.value = t('scenarioPanel.resetFailed')
    console.error('Failed to reset step:', err)
  } finally {
    isResetting.value = false
  }
}

async function handleVerify() {
  // A passed check on hold before the next step has nothing left to check.
  if (isVerifying.value || !canAnswer.value || validatedHoldTimer) return

  isVerifying.value = true
  verifyResult.value = null

  try {
    const result = await scenarioSessionService.verifyStep(props.scenarioSessionId)
    verifyResult.value = result

    // A failed check does not open a hint. Revealing one is the learner's
    // decision: it is recorded server-side, so spending it for them both
    // takes the choice away and scores them as having asked. The hint button
    // still pulses after 90s of no progress — a nudge, not a reveal.

    // What a passed check says shows in the validated pause (scenario-step-validated-output).
    if (result.passed) proceedAfterPass(result)
  } catch (err: any) {
    console.error('Verify step failed:', err)
    verifyResult.value = {
      passed: false,
      output: err.response?.data?.error_message || err.message
    }
  } finally {
    isVerifying.value = false
  }
}

async function handleSubmitFlag() {
  if (!flagValue.value.trim() || isSubmittingFlag.value || !canAnswer.value) return

  isSubmittingFlag.value = true
  flagResult.value = null

  try {
    const result = await scenarioSessionService.submitFlag(props.scenarioSessionId, flagValue.value.trim())
    flagResult.value = result

    if (result.correct) {
      emit('flag-validated')
      proceedAfterPass(result)
    }
  } catch (err: any) {
    console.error('Submit flag failed:', err)
    flagResult.value = {
      correct: false,
      message: err.response?.data?.error_message || err.message
    }
  } finally {
    isSubmittingFlag.value = false
  }
}

// Single owner of "can this scenario still be abandoned". The button itself
// lives in the page's nav row; the rule and the API call stay here, with the
// session state they describe.
const canAbandon = computed(() =>
  props.isActive && !isReviewMode.value && !isSessionCompleted.value
)

async function handleAbandon() {
  if (!props.isActive) return

  const machines = props.labMachines ?? []
  const confirmed = await showConfirm(
    machines.length > 1
      ? t('scenarioPanel.abandonConfirmLab', { n: machines.length, names: machines.join(', ') })
      : t('scenarioPanel.abandonConfirm'),
    t('scenarioPanel.abandonTitle'),
    {
      type: 'warning',
      confirmButtonText: t('scenarioPanel.confirmButtonText'),
      cancelButtonText: t('scenarioPanel.cancelButtonText')
    }
  )

  if (!confirmed) return

  try {
    // Emit before the API call so the parent sets the end-state before
    // the backend stops the terminal (which closes the WebSocket)
    emit('session-abandoned')
    await scenarioSessionService.abandonSession(props.scenarioSessionId)
  } catch (err: any) {
    // Revert: re-emit to restore active state since abandon failed
    emit('session-abandon-failed')
    showError(err.response?.data?.error_message || err.message || t('scenarioPanel.abandonError'))
  }
}

// Info step: acknowledgement is handled by the existing verify endpoint —
// the backend now auto-advances info steps on verify.
async function ackInfoStep() {
  if (isVerifying.value || !canAnswer.value) return
  await handleVerify()
}

async function handleSubmitQuiz(payload: Record<string, string>) {
  if (isSubmittingQuiz.value || !canAnswer.value) return
  isSubmittingQuiz.value = true
  quizSubmitError.value = ''
  try {
    const result = await scenarioSessionService.submitQuiz(props.scenarioSessionId, payload)
    quizResult.value = result

    // A learner's exam run gets no grade back and advances on its own. When
    // there is a breakdown to read (learning mode, teacher preview) the
    // learner stays on the results and moves on with Next step / Finish.
    if (quizResultAwaitsReview(currentStep.value, result)) {
      return
    }

    if (result.waiting_at_gate) {
      waitingAtGate.value = true
    } else if (result.next_step !== undefined && result.next_step !== null) {
      advanceAfterSuccess(result)
    } else {
      // Last step submitted in exam mode — show completion after a brief
      // pause so the student can read that their answers were recorded.
      setTimeout(() => {
        isSessionCompleted.value = true
        emit('session-completed')
      }, 2000)
    }
  } catch (err: any) {
    console.error('Submit quiz failed:', err)
    quizSubmitError.value =
      err.response?.data?.error_message ||
      err.response?.data?.message ||
      err.message ||
      t('scenarioPanel.quizSubmitError')
  } finally {
    isSubmittingQuiz.value = false
  }
}

// Learning-mode quiz: student retakes the quiz (child resets its own answer
// state + storage on retry); the parent just clears the graded result.
function onQuizRetry() {
  quizResult.value = null
  quizSubmitError.value = ''
}

// Learning-mode quiz: student manually advances after reading the breakdown.
function advanceFromQuiz() {
  if (!quizResult.value) return
  if (quizResult.value.waiting_at_gate) {
    waitingAtGate.value = true
    return
  }
  advanceAfterSuccess(quizResult.value, 600)
}

function finishFromQuiz() {
  isSessionCompleted.value = true
  emit('session-completed')
}

// Opened while the environment was still being set up, the panel read
// ocf-core's "Setting up environment..." placeholder in place of a step. The
// page notices when the setup ends; read the real step then, or the panel stays
// on the placeholder until a manual reload.
watch(() => props.sessionStatus, (status) => {
  if (status !== 'provisioning' && currentStep.value?.status === 'provisioning') {
    loadCurrentStep()
  }
})

// Watch for session ID changes to reload
watch(() => props.scenarioSessionId, () => {
  if (props.scenarioSessionId) {
    loadCurrentStep()
  }
})

onMounted(() => {
  if (props.scenarioSessionId) {
    loadCurrentStep()
  }
})

onBeforeUnmount(() => {
  stopHintNudgeTimer()
  stopStepProvisioningPoll()
  // Also tells a poll still in flight that nobody is waiting any more.
  waitingAtGate.value = false
  stopGatePoll()
})

// A quiz being answered takes the main area of the page; the console steps
// aside. Not in review mode: the quiz is not shown there, and the console
// carries the end-of-run controls.
//
// The layout follows the step being moved to while it loads, so the page takes
// its final shape once and the console is not resized — and redrawn — twice.
const layoutStepType = computed<string | undefined>(() => {
  if (panelState.value === 'step') return resolvedStepType.value
  if (panelState.value === 'transitioning') return incomingStepType.value
  if (panelState.value === 'loading') return incomingStepType.value ?? currentStep.value?.step_type
  return undefined
})
const isQuizStep = computed(() =>
  (layoutStepType.value === 'quiz' || layoutStepType.value === 'survey') && !isReviewMode.value
)
// The author asked for the console beside this quiz: it asks about what the
// terminal just showed.
const dockTerminalBesideQuiz = computed(() => isQuizStep.value && !!currentStep.value?.show_terminal)

defineExpose({
  toggleCollapse,
  isCollapsed,
  isQuizStep,
  dockTerminalBesideQuiz,
  // The abandon button lives in the page's nav row now; the confirm flow and
  // the API call stay here, with the session state they belong to.
  abandon: handleAbandon,
  canAbandon
})
</script>

<style scoped src="./scenarioPanel.css"></style>
<style scoped src="./scenarioMarkdown.css"></style>

