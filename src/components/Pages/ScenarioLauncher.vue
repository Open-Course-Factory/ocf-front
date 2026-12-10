<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Scenario launcher page: browse and launch available scenarios.
 */
-->

<template>
  <div class="scenario-launcher">
    <div class="page-header ocf-launcher-header">
      <div>
        <h2>{{ t('launcher.title') }}</h2>
        <p class="page-subtitle">{{ t('launcher.subtitle') }}</p>
      </div>
      <!-- Same rule as the editor's menu entry: whoever may author scenarios
           may bring one in. Learners see the catalogue unchanged. -->
      <ScenarioImportButton v-if="canAccessScenarioEditor" @imported="handleImported" />
    </div>

    <ClassesElsewhereNotice />

    <div v-if="isLoading" class="loading-section">
      <i class="fas fa-spinner fa-spin"></i>
      <span>{{ t('launcher.loading') }}</span>
    </div>

    <div v-else-if="error" class="error-section">
      <i class="fas fa-exclamation-triangle"></i>
      <p>{{ error }}</p>
      <button class="btn btn-primary" @click="loadScenarios">{{ t('launcher.retry') }}</button>
    </div>

    <div v-else-if="sortedScenarios.length === 0" class="empty-section">
      <i class="fas fa-flask"></i>
      <p>{{ t('launcher.empty') }}</p>
    </div>

    <template v-else>
      <!-- Search bar -->
      <div class="search-bar">
        <div class="search-input-wrapper">
          <i class="fas fa-search"></i>
          <input
            v-model="searchQuery"
            type="text"
            class="search-input"
            :placeholder="t('launcher.searchPlaceholder')"
          />
        </div>
      </div>

      <!-- No results message -->
      <div v-if="filteredScenarios.length === 0" class="empty-section">
        <i class="fas fa-search"></i>
        <p>{{ t('launcher.noMatchingScenarios') }}</p>
      </div>

      <div v-else class="scenario-grid">
        <div
          v-for="scenario in filteredScenarios"
          :key="scenario.id"
        class="scenario-card"
        data-testid="scenario-card"
        :data-scenario-name="scenario.name || scenario.title"
        :data-scenario-id="scenario.id"
        :class="{ 'scenario-card--focused': scenario.id === focusedScenarioId, 'scenario-card--unavailable': isBlocked(scenario) && !getExistingSession(scenario), 'scenario-card--active': !!getExistingSession(scenario) }"
      >
        <div class="card-header">
          <div class="card-title-row">
            <h3 class="card-title">{{ cardTitle(scenario) }}</h3>
            <AdminBadge v-if="scenario.admin_only" icon-only />
          </div>
          <span v-if="scenario.difficulty" class="difficulty-badge" :class="'difficulty-' + scenario.difficulty">
            {{ translateDifficulty(scenario.difficulty) }}
          </span>
        </div>
        <p v-if="cardDescription(scenario)" class="card-description">{{ cardDescription(scenario) }}</p>
        <div class="card-meta">
          <span v-if="formatMinutes(scenario.estimated_time_minutes, uiLocale)" class="meta-item">
            <i class="fas fa-clock"></i> {{ formatMinutes(scenario.estimated_time_minutes, uiLocale) }}
          </span>
          <!-- A lab of several machines: how many, not its main machine's image and size. -->
          <span v-if="(scenario.machine_count ?? 1) > 1" class="os-badge" data-testid="lab-machine-count">
            <i class="fas fa-network-wired os-badge-icon" aria-hidden="true"></i>
            {{ t('launcher.machineCount', { n: scenario.machine_count }) }}
          </span>
          <template v-else>
            <span v-if="scenario.os_type" class="os-badge">
              <i class="fas fa-linux os-badge-icon"></i>
              {{ scenario.os_type }}
            </span>
            <span
              v-if="scenario.resolved_distribution"
              :class="['os-badge', { 'os-badge--muted': isBlocked(scenario) }]"
              :title="t('launcher.imageTitle')"
            >
              <i class="fas fa-compact-disc os-badge-icon" aria-hidden="true"></i>
              {{ scenario.resolved_distribution }}
            </span>
            <span
              v-if="scenario.resolved_size"
              :class="['os-badge', { 'os-badge--warning': isSizeSubstituted(scenario), 'os-badge--muted': isBlocked(scenario) }]"
              :title="isSizeSubstituted(scenario)
                ? t('launcher.sizeSubstituted', { declared: scenario.instance_type, resolved: scenario.resolved_size })
                : t('launcher.sizeTitle')"
            >
              <i
                :class="isSizeSubstituted(scenario) ? 'fas fa-exclamation-triangle os-badge-icon' : 'fas fa-microchip os-badge-icon'"
                aria-hidden="true"
              ></i>
              {{ scenario.resolved_size }}
            </span>
            <!-- Degraded mode: the backend could not resolve a launch (or predates
                 resolved_*). Show what the scenario asked for, with no verdict on
                 it — the unavailability notice below carries the explanation. -->
            <span v-else-if="scenario.instance_type" :class="['os-badge', { 'os-badge--muted': isBlocked(scenario) }]">
              <i class="fas fa-microchip os-badge-icon" aria-hidden="true"></i>
              {{ scenario.instance_type }}
            </span>
          </template>
          <!-- A machine in the browser above 2 GiB: say how much RAM the
               computer needs, before the learner starts. -->
          <span
            v-if="(scenario.local_machine_memory_mib ?? 0) > LOCAL_MACHINE_PLAIN_MIB"
            class="os-badge os-badge--warning"
            data-testid="scenario-ram-badge"
            :title="t('launcher.ramTitle')"
          >
            <i class="fas fa-memory os-badge-icon" aria-hidden="true"></i>
            {{ t('launcher.ramNeeded', { gb: computerGiBNeeded(scenario.local_machine_memory_mib) }) }}
          </span>
          <!-- A machine in a browser that cannot isolate the page (Safari)
               runs on one CPU: point to Firefox. Not when it cannot run at
               all: the notice below says which browsers can. -->
          <span
            v-if="scenario.local_machine_memory_mib && !scenario.local_machine_unavailable && oneCpuOnly()"
            class="os-badge os-badge--warning"
            data-testid="scenario-one-cpu-badge"
            :title="t('launcher.oneCpuTitle')"
          >
            <i class="fab fa-firefox-browser os-badge-icon" aria-hidden="true"></i>
            {{ t('launcher.oneCpu') }}
          </span>
        </div>

        <!-- A By account lab whose containers are all in use runs in the
             browser: said before the learner starts it. -->
        <p v-if="!isBlocked(scenario) && scenario.machine_reason === 'quota'" class="ocf-machine-hint" data-testid="scenario-quota-hint">
          <i class="fas fa-laptop" aria-hidden="true"></i>
          {{ t('launcher.quotaFallback') }}
        </p>

        <!-- Unavailability explanation -->
        <div v-if="isBlocked(scenario)" class="unavailable-notice" data-testid="scenario-unavailable-notice">
          <div class="unavailable-notice-content">
            <i :class="getBlockReasonIcon(scenario)" class="unavailable-notice-icon"></i>
            <div class="unavailable-notice-text">
              <span class="unavailable-notice-title">{{ t('launcher.unavailableTitle') }}</span>
              <span class="unavailable-notice-detail">{{ getUnavailableReason(scenario) }}</span>
            </div>
          </div>
          <span v-if="getUnavailableHint(scenario)" class="unavailable-notice-hint">{{ getUnavailableHint(scenario) }}</span>
        </div>

        <!-- Existing session notice -->
        <div v-if="getExistingSession(scenario)" class="existing-session-notice">
          <div class="existing-session-content">
            <i :class="existingSessionIcon(scenario)" class="existing-session-icon"></i>
            <span
              class="existing-session-text"
              :data-testid="isPaused(scenario) ? 'scenario-paused-badge' : undefined"
            >{{ getExistingSessionLabel(scenario) }}</span>
          </div>
        </div>

        <div class="card-actions">
          <!-- A scenario offered in more than one language lets the learner pick
               before starting. The world is built in that language and cannot be
               rebuilt afterwards, so this is a decision rather than a
               preference — which is why it sits next to the button that commits
               to it, and disappears once a run is under way.

               Above the branch chain rather than inside it: the choice belongs
               to the card, and threading it through each branch would put the
               same select in three places. -->
          <label
            v-if="showsLanguageChoice(scenario)"
            class="ocf-language-choice"
            :title="t('launcher.languageHint')"
          >
            <span class="ocf-language-label">{{ t('launcher.language') }}</span>
            <select
              class="ocf-language-select"
              data-testid="scenario-language-select"
              :value="localeFor(scenario)"
              :disabled="isLaunching"
              @change="selectedLocales[scenario.id] = ($event.target as HTMLSelectElement).value"
            >
              <option v-for="code in scenario.available_locales" :key="code" :value="code">
                {{ languageName(code) }}
              </option>
            </select>
          </label>

          <!-- A run to go back to: resume it — rebuilding its environment when
               the container is gone — or, when it is paused or lost, start
               over. -->
          <div v-if="canResume(scenario)" class="card-actions-row">
            <button
              v-if="isRebuild(scenario)"
              class="btn btn-primary launch-btn"
              data-testid="scenario-rebuild-btn"
              :disabled="isLaunching"
              @click="handleRebuild(scenario)"
            >
              <i :class="isLaunching && launchingScenarioId === scenario.id ? 'fas fa-spinner fa-spin' : 'fas fa-play'"></i>
              {{ t('launcher.rebuild') }}
            </button>
            <router-link
              v-else-if="getExistingSession(scenario).terminal_session_id"
              :to="{ name: 'TerminalSessionView', params: { sessionId: getExistingSession(scenario).terminal_session_id } }"
              class="btn btn-primary launch-btn"
              data-testid="scenario-resume-btn"
            >
              <i class="fas fa-play"></i>
              {{ t('launcher.resume') }}
            </router-link>
            <!-- A submitted exam takes no new attempt: the note holds the
                 Start over slot so the row keeps its shape. -->
            <span
              v-if="(isPaused(scenario) || isRebuild(scenario)) && isExamLocked(scenario)"
              class="launch-btn launch-btn-disabled"
              data-testid="exam-locked-note"
              :title="t('launcher.examLockedHint')"
            >
              <i class="fas fa-lock"></i>
              {{ t('launcher.examLocked') }}
            </span>
            <button
              v-else-if="isPaused(scenario) || isRebuild(scenario)"
              class="btn btn-secondary launch-btn"
              data-testid="scenario-start-over-btn"
              :disabled="isLaunching"
              @click="handleStartOver(scenario)"
            >
              <i class="fas fa-redo"></i>
              {{ t('launcher.startOver') }}
            </button>
          </div>
          <!-- A past run: review it, and start another. The relaunch button is
               disabled rather than removed when something blocks it — a button
               that disappears leaves the card with no way forward and moves
               everything below it. -->
          <div v-else-if="getExistingSession(scenario)" class="card-actions-row">
            <router-link
              v-if="getExistingSession(scenario).terminal_session_id"
              :to="{ name: 'TerminalSessionView', params: { sessionId: getExistingSession(scenario).terminal_session_id } }"
              class="btn btn-secondary launch-btn"
              data-testid="scenario-review-btn"
            >
              <i class="fas fa-eye"></i>
              {{ t('launcher.review') }}
            </router-link>
            <span
              v-if="isExamLocked(scenario)"
              class="launch-btn launch-btn-disabled"
              data-testid="exam-locked-note"
              :title="t('launcher.examLockedHint')"
            >
              <i class="fas fa-lock"></i>
              {{ t('launcher.examLocked') }}
            </span>
            <button
              v-else
              class="btn btn-primary launch-btn"
              data-testid="scenario-relaunch-btn"
              :disabled="isLaunching || !scenario.launchable"
              :title="scenario.launchable ? '' : getUnavailableReason(scenario)"
              @click="handleLaunchScenario(scenario)"
            >
              <i :class="isLaunching && launchingScenarioId === scenario.id ? 'fas fa-spinner fa-spin' : 'fas fa-redo'"></i>
              {{ t('launcher.relaunch') }}
            </button>
          </div>
          <!-- No run listed (history filtered out) but the exam is handed in. -->
          <div
            v-else-if="isExamLocked(scenario)"
            class="launch-btn-disabled"
            data-testid="exam-locked-note"
            :title="t('launcher.examLockedHint')"
          >
            <i class="fas fa-lock"></i>
            {{ t('launcher.examLocked') }}
          </div>
          <!-- No session + launchable -->
          <button
            v-else-if="scenario.launchable"
            class="btn btn-primary launch-btn"
            data-testid="scenario-launch-btn"
            :disabled="isLaunching"
            @click="handleLaunchScenario(scenario)"
          >
            <i :class="isLaunching && launchingScenarioId === scenario.id ? 'fas fa-spinner fa-spin' : 'fas fa-rocket'"></i>
            {{ t('launcher.launch') }}
          </button>
          <!-- No session + not launchable -->
          <div v-else class="launch-btn-disabled" :title="t('launcher.unavailableTitle')">
            <i class="fas fa-ban"></i>
            {{ t('launcher.unavailable') }}
          </div>

          <!-- can_run arrives with the card (can_manage on a backend that
               predates it), so the row never pops in later. -->
          <div v-if="scenario.can_run ?? scenario.can_manage" class="ocf-card-manage-row">
            <ScenarioExportMenu @export="format => exportScenario(scenario, format)" />
          </div>
        </div>
      </div>
    </div>
    </template>

    <!-- Provisioning overlay -->
    <ScenarioProvisioningOverlay
      v-if="provisioningMessage"
      :phase="provisioningPhase"
      :cancellable="!!provisioningSessionId"
      fullscreen
      @cancel="handleCancelProvisioning"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { scenarioSessionService, pollProvisioningStatus } from '../../services/domain/scenario'
import { runPageRoute } from '../../utils/runPageRoute'
import type { AvailableScenario } from '../../services/domain/scenario'
import { computerGiBNeeded, localMachineUnavailable, LOCAL_MACHINE_PLAIN_MIB } from '../../services/domain/terminal/localMachineFit'
import { describeRun } from '../../services/domain/terminal/runDescriptor'
import { useOrganizationsStore } from '../../stores/organizations'
import { useSubscriptionsStore } from '../../stores/subscriptions'
import { useTranslations } from '../../composables/useTranslations'
import { languageName } from '../../composables/useScenarioLexicon'
import { useScenarioRunLabel, isPausedRun, isRebuildRun } from '../../composables/useScenarioRunLabel'
import { useScenarioRunRecovery } from '../../composables/useScenarioRunRecovery'
import AdminBadge from '../Common/AdminBadge.vue'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import ScenarioImportButton from '../ScenarioEditor/ScenarioImportButton.vue'
import ScenarioExportMenu from '../ScenarioEditor/ScenarioExportMenu.vue'
import { useScenarioEditorAccess } from '../../composables/useScenarioEditorAccess'
import { useScenarioExport } from '../../composables/useScenarioExport'
import { useNotification } from '../../composables/useNotification'
import ScenarioProvisioningOverlay from '../Terminal/ScenarioProvisioningOverlay.vue'
import ClassesElsewhereNotice from '../Common/ClassesElsewhereNotice.vue'
import { isAssignedSubscription } from '../../utils/subscriptionHelpers'
import { getSavedLocale } from '../../services/core/storage'
import { formatMinutes } from '../../utils/formatters'

// A machine in the browser runs on several CPUs only in an isolated page
// (nginx.conf: COOP/COEP); Safari cannot isolate it.
const oneCpuOnly = () => !globalThis.crossOriginIsolated


const router = useRouter()
const route = useRoute()
const runLabel = useScenarioRunLabel()
const { rebuild, startOver, explainRefusal } = useScenarioRunRecovery()
const organizationsStore = useOrganizationsStore()
const subscriptionsStore = useSubscriptionsStore()
const currentOrgId = computed(() => organizationsStore.currentOrganization?.id || '')

const { canAccessScenarioEditor } = useScenarioEditorAccess()
const { exportScenario } = useScenarioExport()
const notification = useNotification()

const isAssigned = computed(() => isAssignedSubscription(subscriptionsStore.currentSubscription))

const { t } = useTranslations({
  en: {
    launcher: {
      title: 'Labs',
      subtitle: 'Browse and launch available labs',
      loading: 'Loading labs...',
      empty: 'No labs available yet. Labs will appear here once they are assigned to you.',
      retry: 'Retry',
      launch: 'Launch',
      resume: 'Resume',
      rebuild: 'Rebuild and resume',
      startOver: 'Start over',
      review: 'Review',
      relaunch: 'Relaunch',
      examLocked: 'Exam already submitted',
      examLockedHint: 'You have handed in this exam. Your trainer can allow another attempt.',
      unavailable: 'Unavailable',
      language: 'Language',
      languageHint: 'The lab runs in this language. It cannot be changed once started.',
      sessionActive: 'Lab in progress',
      sessionCompleted: 'Lab completed',
      sessionAbandoned: 'Lab abandoned',
      sessionExists: 'Lab already started',
      unavailableTitle: 'Lab unavailable',
      unavailableNoDistribution: 'No compatible machine available for this lab.',
      unavailableOffline: 'The required server is currently offline.',
      unavailableExamSubmitted: 'You have already handed in this exam.',
      unavailableImage: 'The machine image this lab needs is not available.',
      unavailablePlan: 'The required machine size is not included in your current plan.',
      unavailablePlanHint: 'Upgrade your plan to access larger machines.',
      unavailableOfflineHint: 'The required machines may be temporarily offline. Try again later.',
      unavailableNoDistributionHint: 'Contact your administrator to configure compatible machines.',
      unavailableServerNotAllowed: 'The server chosen for this lab is not available to you.',
      unavailableServerNotAllowedHint: 'Ask your trainer to choose another server, or Automatic.',
      unavailableComputer: 'This lab runs in your browser and needs a computer with at least {gb} GB of RAM. Your computer has less.',
      unavailableComputerHint: 'Use a computer with more memory.',
      unavailableBrowser: 'This lab runs in your browser, which cannot start its machine.',
      unavailableBrowserHint: 'Use Chrome or Edge 137 or later, or Firefox 153 or later.',
      unavailableDevice: 'This lab runs in your browser, and the browser on this phone or tablet cannot start its machine.',
      unavailableDeviceHint: 'Use a computer.',
      unavailableNeedsContainer: 'This lab must run on a server, and it is set to run in the browser.',
      unavailableDesktop: 'This lab uses a graphical desktop, which the platform cannot show with the current settings.',
      unavailableAskTrainer: 'Ask your trainer.',
      quotaFallback: 'Your machine quota is full: this lab will run in your browser. For a more reliable machine, stop another session first.',
      ramNeeded: 'Computer with {gb} GB of RAM required',
      ramTitle: 'This lab runs in your browser: your computer needs at least this much memory.',
      oneCpu: 'Faster in Firefox',
      oneCpuTitle: 'This lab runs in your browser. Here it gets only one processor; in Firefox, Chrome or Edge it gets several and runs faster.',
      unavailableBudget: 'Your resource budget is fully used by your current sessions.',
      unavailableBudgetHint: 'Stop a running session to free capacity, or upgrade your plan.',
      unavailableSize: 'This lab\'s machines together need more than your plan allows.',
      unavailableSizeHint: 'Upgrade your plan to run it — stopping a session will not free enough capacity.',
      provisioning: 'Setting up your environment...',
      provisioningDetail: 'Creating terminal and preparing lab. This may take a few minutes.',
      provisioningSetup: 'Running lab setup scripts... This may take a few minutes.',
      difficultyBeginner: 'Beginner',
      difficultyIntermediate: 'Intermediate',
      difficultyAdvanced: 'Advanced',
      searchPlaceholder: 'Search labs...',
      imported: 'Lab imported',
      noMatchingScenarios: 'No matching labs',
      imageTitle: 'Image this lab will run on',
      machineCount: '{n} machines',
      sizeTitle: 'Machine size this lab will run at',
      sizeSubstituted: 'This lab asks for size "{declared}", which is not a machine size the platform offers. It will start at size "{resolved}".'
    }
  },
  fr: {
    launcher: {
      title: 'Labs',
      subtitle: 'Parcourir et lancer les labs disponibles',
      loading: 'Chargement des labs...',
      empty: 'Aucun lab disponible pour le moment. Les labs apparaîtront ici une fois qu\'ils vous seront assignés.',
      retry: 'Réessayer',
      launch: 'Lancer',
      resume: 'Reprendre',
      rebuild: 'Reconstruire et reprendre',
      startOver: 'Recommencer',
      review: 'Revoir',
      relaunch: 'Relancer',
      examLocked: 'Examen déjà rendu',
      examLockedHint: 'Vous avez rendu cet examen. Votre formateur peut autoriser une nouvelle tentative.',
      unavailable: 'Indisponible',
      language: 'Langue',
      languageHint: 'Le lab se déroule dans cette langue. Elle ne peut plus être changée une fois lancé.',
      sessionActive: 'Lab en cours',
      sessionCompleted: 'Lab terminé',
      sessionAbandoned: 'Lab abandonné',
      sessionExists: 'Lab déjà lancé',
      unavailableTitle: 'Lab indisponible',
      unavailableNoDistribution: 'Aucune machine compatible disponible pour ce lab.',
      unavailableOffline: 'Le serveur requis est actuellement hors ligne.',
      unavailableExamSubmitted: 'Vous avez déjà rendu cet examen.',
      unavailableImage: 'L\'image de machine dont ce lab a besoin n\'est pas disponible.',
      unavailablePlan: 'La taille de machine requise n\'est pas incluse dans votre plan actuel.',
      unavailablePlanHint: 'Mettez à niveau votre plan pour accéder aux machines plus puissantes.',
      unavailableOfflineHint: 'Les machines requises sont peut-être temporairement hors ligne. Réessayez plus tard.',
      unavailableNoDistributionHint: 'Contactez votre administrateur pour configurer des machines compatibles.',
      unavailableServerNotAllowed: 'Le serveur choisi pour ce lab ne vous est pas accessible.',
      unavailableServerNotAllowedHint: 'Demandez à votre formateur de choisir un autre serveur, ou le mode Automatique.',
      unavailableComputer: 'Ce lab tourne dans votre navigateur et demande un ordinateur avec au moins {gb} Go de mémoire vive. Votre ordinateur en a moins.',
      unavailableComputerHint: 'Utilisez un ordinateur qui a plus de mémoire.',
      unavailableBrowser: 'Ce lab tourne dans votre navigateur, qui ne peut pas lancer sa machine.',
      unavailableBrowserHint: 'Utilisez Chrome ou Edge 137 ou plus récent, ou Firefox 153 ou plus récent.',
      unavailableDevice: 'Ce lab tourne dans votre navigateur, et le navigateur de ce téléphone ou de cette tablette ne peut pas lancer sa machine.',
      unavailableDeviceHint: 'Utilisez un ordinateur.',
      unavailableNeedsContainer: 'Ce lab doit tourner sur un serveur, et il est réglé pour tourner dans le navigateur.',
      unavailableDesktop: 'Ce lab utilise un bureau graphique, et la plateforme ne peut pas l\'afficher avec les réglages actuels.',
      unavailableAskTrainer: 'Demandez à votre formateur.',
      quotaFallback: 'Votre quota de machines est plein : ce lab tournera dans votre navigateur. Pour une machine plus fiable, arrêtez d\'abord une autre session.',
      ramNeeded: 'Ordinateur avec {gb} Go de mémoire vive nécessaire',
      oneCpu: 'Plus rapide dans Firefox',
      oneCpuTitle: 'Ce lab tourne dans votre navigateur. Ici, il n\'a qu\'un processeur ; dans Firefox, Chrome ou Edge, il en a plusieurs et va plus vite.',
      ramTitle: 'Ce lab tourne dans votre navigateur : votre ordinateur doit avoir au moins cette mémoire.',
      unavailableBudget: 'Votre budget de ressources est entièrement utilisé par vos sessions en cours.',
      unavailableBudgetHint: 'Arrêtez une session en cours pour libérer de la capacité, ou mettez à niveau votre plan.',
      unavailableSize: 'Les machines de ce lab demandent ensemble plus que ce que permet votre offre.',
      unavailableSizeHint: 'Passez à une offre supérieure pour le lancer — arrêter une session ne libérera pas assez de capacité.',
      provisioning: 'Préparation de votre environnement...',
      provisioningDetail: 'Création du terminal et préparation du lab. Cela peut prendre quelques minutes.',
      provisioningSetup: 'Exécution des scripts de préparation du lab... Cela peut prendre quelques minutes.',
      difficultyBeginner: 'Débutant',
      difficultyIntermediate: 'Intermédiaire',
      difficultyAdvanced: 'Avancé',
      searchPlaceholder: 'Rechercher des labs...',
      imported: 'Lab importé',
      noMatchingScenarios: 'Aucun lab trouvé',
      imageTitle: 'Image sur laquelle ce lab va démarrer',
      machineCount: '{n} machines',
      sizeTitle: 'Taille de machine sur laquelle ce lab va démarrer',
      sizeSubstituted: 'Ce lab demande la taille « {declared} », qui n\'est pas une taille de machine proposée par la plateforme. Il démarrera en taille « {resolved} ».'
    }
  }
})

const scenarios = ref<any[]>([])

// ?scenario=<id> — the editor's Play, for a scenario it may not preview,
// brings the author to that card: launching stays the catalogue's own flow.
const focusedScenarioId = computed(() => (route.query.scenario as string) || '')
watch(() => scenarios.value, async () => {
  if (!focusedScenarioId.value) return
  await nextTick()
  document.querySelector(`[data-scenario-id="${CSS.escape(focusedScenarioId.value)}"]`)?.scrollIntoView?.({ block: 'center' })
})
const mySessions = ref<any[]>([])

// True when the scenario's declared size is not the one it will run at, which
// happens when the declared value is not a machine size at all. Both values
// come from the backend, which owns the fallback rule — the comparison here is
// only about how to label the badge.
function isSizeSubstituted(scenario: any): boolean {
  const declared = scenario.instance_type
  const resolved = scenario.resolved_size
  if (!declared || !resolved) return false
  return declared.toUpperCase() !== resolved.toUpperCase()
}
const uiLocale = getSavedLocale()

// Which language each card is set to launch in. Keyed by scenario so switching
// one card never moves another.
const selectedLocales = ref<Record<string, string>>({})

/**
 * The language a card will launch in.
 *
 * Defaults to the interface language when the scenario offers it, because a
 * learner reading the app in French almost certainly wants the French world.
 * Otherwise it takes the first language the backend offered, which is the
 * scenario's own.
 *
 * The list itself is never computed here: the backend decides which languages
 * are complete enough to launch, and re-deciding that in a client is how one
 * rule comes to be written twice.
 */
function localeFor(scenario: any): string {
  const offered: string[] = scenario.available_locales || []
  if (!offered.length) return ''
  const chosen = selectedLocales.value[scenario.id]
  if (chosen && offered.includes(chosen)) return chosen
  return offered.includes(uiLocale) ? uiLocale : offered[0]
}

/**
 * Whether this card should offer a language choice.
 *
 * Only when more than one is on offer, and only while a launch is still
 * ahead: a session already running was built in one language and cannot be
 * rebuilt, so showing a picker over it would offer something that cannot
 * happen.
 */
function showsLanguageChoice(scenario: any): boolean {
  if (!scenario.launchable) return false
  if ((scenario.available_locales || []).length < 2) return false
  const session = getExistingSession(scenario)
  return !(session?.terminal_session_id && session.status === 'active')
}

/**
 * The card's words in the language the picker is set to.
 *
 * A learner changing that dropdown is choosing what they are about to read, so
 * the card has to show it — a French title above an English description would
 * make the choice look like it had not taken.
 *
 * The text for every offered language arrives with the card, so switching
 * costs nothing and never blanks while waiting on the server.
 */
function cardText(scenario: any): { title?: string; description?: string } {
  const text = scenario.localised_text || {}
  return text[localeFor(scenario)] || {}
}

function cardTitle(scenario: any): string {
  return cardText(scenario).title || scenario.title
}

function cardDescription(scenario: any): string {
  return cardText(scenario).description || scenario.description || ''
}

const isLoading = ref(false)
const error = ref('')
const isLaunching = ref(false)
const launchingScenarioId = ref('')
const provisioningMessage = ref('')
const provisioningPhase = ref('')
const provisioningSessionId = ref('')
const provisioningAbortController = ref<AbortController | null>(null)
const searchQuery = ref('')

// An administrator viewing as a standard user does not see the labs only the
// role shows (admin_only).
const { shouldFilterAsStandardUser } = useAdminViewMode()
const sortedScenarios = computed(() => {
  const visible = shouldFilterAsStandardUser.value ? scenarios.value.filter(s => !s.admin_only) : scenarios.value
  return [...visible].sort((a, b) => {
    // Score: launchable (2), has session but not launchable (1), neither (0)
    const score = (s: any) => {
      if (s.launchable) return 2
      if (getExistingSession(s)) return 1
      return 0
    }
    return score(b) - score(a)
  })
})

const filteredScenarios = computed(() => {
  if (!searchQuery.value.trim()) return sortedScenarios.value
  const q = searchQuery.value.toLowerCase()
  return sortedScenarios.value.filter(
    s => (s.title || '').toLowerCase().includes(q) || (s.description || '').toLowerCase().includes(q)
  )
})

function translateDifficulty(difficulty: string): string {
  const map: Record<string, string> = {
    beginner: t('launcher.difficultyBeginner'),
    intermediate: t('launcher.difficultyIntermediate'),
    advanced: t('launcher.difficultyAdvanced')
  }
  return map[difficulty] || difficulty
}

// Index mySessions by scenario_id once per reactive change.
// The template calls getExistingSession() several times per card and the
// sort/filter computeds also hit it per scenario, so a linear scan over
// mySessions inside the helper was O(N·M) per render — the dominant cost
// when the launcher has many scenarios.
const existingSessionByScenario = computed(() => {
  const map = new Map<string, any>()
  for (const s of mySessions.value) {
    if (s?.scenario_id) map.set(s.scenario_id, s)
  }
  return map
})

const mySessionById = computed(() => {
  const map = new Map<string, any>()
  for (const s of mySessions.value) {
    if (s?.id) map.set(s.id, s)
  }
  return map
})

function getExistingSession(scenario: AvailableScenario): any | null {
  // The availability response reports the live run using the same rule the
  // launch path applies, in the same request that produced this card. Prefer it
  // over the separately fetched session list, which is a second read of the
  // same fact and can predate the page: a stale list is how a card came to
  // offer Launch for a scenario the learner was already running, and the launch
  // then failed.
  if (scenario.block_reason === 'session_exists' && scenario.active_session_id) {
    // The card carries no progress; the session list does, for the step a
    // paused run goes back to.
    const listed = mySessionById.value.get(scenario.active_session_id)
    return {
      id: scenario.active_session_id,
      scenario_id: scenario.id,
      terminal_session_id: scenario.active_terminal_session_id,
      status: 'active',
      resumable: true,
      resume_mode: scenario.active_session_resume_mode,
      completed_steps: listed?.completed_steps
    }
  }
  return existingSessionByScenario.value.get(scenario.id) || null
}

// Whether the learner can return to a past run — the backend's verdict, never
// re-derived from `status`. A session stays "active" in the database until
// something notices its terminal is gone, so reading the status here offered a
// Resume button into a container deleted the day before, and hid every way to
// start the scenario again.
function canResume(scenario: any): boolean {
  return getExistingSession(scenario)?.resumable === true
}

// A scenario the learner is already running is not unavailable — it is waiting
// for them. Only the reasons that genuinely stop a run should dim the card,
// mute its badges, or raise the unavailability notice.
function isBlocked(scenario: any): boolean {
  return !scenario.launchable && scenario.block_reason !== 'session_exists'
}

// The backend's verdict: this learner handed the exam in and no retake was
// allowed, so it refuses a new run (409 exam_already_submitted).
function isExamLocked(scenario: AvailableScenario): boolean {
  return scenario.exam_locked === true
}

function isPaused(scenario: AvailableScenario): boolean {
  const session = getExistingSession(scenario)
  return !!session && isPausedRun(session)
}

function isRebuild(scenario: AvailableScenario): boolean {
  const session = getExistingSession(scenario)
  return !!session && isRebuildRun(session)
}

function existingSessionIcon(scenario: any): string {
  if (isPaused(scenario)) return 'fas fa-pause-circle'
  if (isRebuild(scenario)) return 'fas fa-exclamation-circle'
  return canResume(scenario) ? 'fas fa-play-circle' : 'fas fa-check-circle'
}

function getExistingSessionLabel(scenario: any): string {
  const session = getExistingSession(scenario)
  if (!session) return ''
  const runState = runLabel(session)
  if (runState) return runState
  switch (session.status) {
    case 'active':
    case 'provisioning':
      return t('launcher.sessionActive')
    case 'completed':
      return t('launcher.sessionCompleted')
    case 'abandoned':
      return t('launcher.sessionAbandoned')
    default:
      return t('launcher.sessionExists')
  }
}

function getScenarioBlockReason(scenario: any): string | null {
  if (scenario.launchable) return null
  return scenario.block_reason || 'offline'
}

function getBlockReasonIcon(scenario: any): string {
  switch (getScenarioBlockReason(scenario)) {
    case 'budget_exhausted':
      return 'fas fa-battery-quarter'
    case 'size_over_plan':
      return 'fas fa-lock'
    case 'local_machine_unavailable':
      return scenario.local_machine_unavailable === 'memory' ? 'fas fa-memory' : 'fas fa-laptop'
    case 'needs_container':
    case 'desktop_unavailable':
      return 'fas fa-server'
    case 'plan':
      return 'fas fa-lock'
    case 'no_distribution':
      return 'fas fa-exclamation-triangle'
    default:
      return 'fas fa-server'
  }
}

// The backend emits block_reason 'no_distribution', 'offline', 'exam_already_submitted', 'declared_image_unavailable',
// 'server_not_allowed', 'budget_exhausted' and 'size_over_plan'
// (scenarioLaunchController). 'plan' is kept as a defensive fallback only —
// without a budget branch, an out-of-budget student used to be told the server
// was down.
//
// 'size_over_plan' exists because the budget message is a lie for it: a machine
// bigger than the plan can ever host does not become available by stopping
// something, and a learner running nothing was told their budget was "fully
// used by your current sessions".
function getUnavailableReason(scenario: any): string {
  const reason = getScenarioBlockReason(scenario)
  switch (reason) {
    case 'budget_exhausted':
      return t('launcher.unavailableBudget')
    case 'size_over_plan':
      return t('launcher.unavailableSize')
    case 'plan':
      return t('launcher.unavailablePlan')
    case 'no_distribution':
      return t('launcher.unavailableNoDistribution')
    case 'server_not_allowed':
      return t('launcher.unavailableServerNotAllowed')
    case 'local_machine_unavailable':
      if (scenario.local_machine_unavailable === 'memory') {
        return t('launcher.unavailableComputer', { gb: computerGiBNeeded(scenario.local_machine_memory_mib) })
      }
      return t(scenario.local_machine_unavailable === 'device' ? 'launcher.unavailableDevice' : 'launcher.unavailableBrowser')
    case 'needs_container':
      return t('launcher.unavailableNeedsContainer')
    case 'desktop_unavailable':
      return t('launcher.unavailableDesktop')
    case 'exam_already_submitted':
      return t('launcher.unavailableExamSubmitted')
    case 'declared_image_unavailable':
      return t('launcher.unavailableImage')
    case 'offline':
    default:
      return t('launcher.unavailableOffline')
  }
}

function getUnavailableHint(scenario: any): string {
  const reason = getScenarioBlockReason(scenario)
  switch (reason) {
    case 'budget_exhausted':
      // Org-managed subscribers can't upgrade — the stop-a-session half of
      // the hint still applies, so keep it either way.
      return t('launcher.unavailableBudgetHint')
    case 'size_over_plan':
      // Stopping a session cannot help here, so the hint must not suggest it.
      if (isAssigned.value) return ''
      return t('launcher.unavailableSizeHint')
    case 'plan':
      // Org-managed subscribers can't upgrade — show nothing
      if (isAssigned.value) return ''
      return t('launcher.unavailablePlanHint')
    case 'no_distribution':
      return t('launcher.unavailableNoDistributionHint')
    case 'server_not_allowed':
      return t('launcher.unavailableServerNotAllowedHint')
    case 'local_machine_unavailable':
      if (scenario.local_machine_unavailable === 'memory') return t('launcher.unavailableComputerHint')
      return t(scenario.local_machine_unavailable === 'device' ? 'launcher.unavailableDeviceHint' : 'launcher.unavailableBrowserHint')
    case 'needs_container':
    case 'desktop_unavailable':
    case 'declared_image_unavailable':
      return t('launcher.unavailableAskTrainer')
    case 'exam_already_submitted':
      return ''
    case 'offline':
    default:
      return t('launcher.unavailableOfflineHint')
  }
}

// Discard out-of-order responses. onMounted + watch(currentOrgId) can both
// fire loadScenarios concurrently; without this guard, a slower earlier
// request can overwrite the result of a newer one, flashing stale data and
// triggering an extra re-render.
let loadGeneration = 0

async function loadScenarios() {
  const gen = ++loadGeneration
  isLoading.value = true
  error.value = ''
  try {
    const [scenarioData] = await Promise.all([
      scenarioSessionService.listScenarios(currentOrgId.value || undefined),
      scenarioSessionService.getMyScenarioSessions()
        .then(sessions => { if (gen === loadGeneration) mySessions.value = sessions })
        .catch(() => {})
    ])
    if (gen !== loadGeneration) return
    scenarios.value = scenarioData.map(withThisBrowser)
  } catch (err: any) {
    if (gen !== loadGeneration) return
    error.value = err.response?.data?.error_message || t('launcher.loading')
  } finally {
    if (gen === loadGeneration) isLoading.value = false
  }
}

// A lab whose machine would run in this browser, judged by this browser
// (plan rule 7: never a silent fallback). A Local lab it cannot run is
// unavailable here, and its card says why. A By account lab goes to a
// container instead: the launch tells ocf-core why (local_machine_unavailable),
// and the card loses what it says of a machine in the browser. Same rule as
// ocf-core's RunMachine with local_machine_unavailable (runMachine.go); a card
// without machine_setting is taken for Local, the safe side.
function withThisBrowser(scenario: AvailableScenario): AvailableScenario {
  if (!scenario.launchable || scenario.machine !== 'local') return scenario
  const unavailable = localMachineUnavailable(scenario.local_machine_memory_mib)
  if (!unavailable) return scenario
  if (scenario.machine_setting === 'by_account') {
    return { ...scenario, machine: 'incus', machine_reason: undefined, local_machine_memory_mib: undefined, local_machine_unavailable: unavailable }
  }
  return { ...scenario, launchable: false, block_reason: 'local_machine_unavailable', local_machine_unavailable: unavailable }
}

async function handleLaunchScenario(scenario: any) {
  isLaunching.value = true
  launchingScenarioId.value = scenario.id
  provisioningMessage.value = t('launcher.provisioningDetail')
  provisioningPhase.value = 'terminal_creation'
  provisioningSessionId.value = ''

  const abortController = new AbortController()
  provisioningAbortController.value = abortController

  try {
    const result = await scenarioSessionService.launchScenario(scenario.id, {
      organization_id: currentOrgId.value || undefined,
      locale: localeFor(scenario) || undefined,
      local_machine_unavailable: scenario.local_machine_unavailable
    })
    provisioningSessionId.value = result.scenario_session_id
    provisioningPhase.value = result.provisioning_phase || ''

    if (abortController.signal.aborted) return

    // Wait for scenario to be ready if still provisioning. Not a run whose
    // console is in its page (a machine in the browser): it is built through
    // the run page, which shows its own provisioning overlay, so that page
    // must open first. The launch's answer names only the runtime.
    const builtInItsPage = describeRun(result.terminal_session_id, { runtime: result.machine }).console.kind === 'in_page'
    if (result.status === 'provisioning' && !builtInItsPage) {
      await pollProvisioningStatus(result.scenario_session_id, (phase) => {
        provisioningPhase.value = phase
      }, abortController.signal, { deadlineSeconds: result.provisioning_timeout_seconds })
    }

    if (abortController.signal.aborted) return

    provisioningMessage.value = ''
    provisioningPhase.value = ''
    provisioningSessionId.value = ''
    router.push(runPageRoute(result))
  } catch (err: any) {
    if (abortController.signal.aborted) return
    provisioningMessage.value = ''
    provisioningPhase.value = ''
    provisioningSessionId.value = ''
    await explainRefusal(err, 'launch')
    // The card may predate a run it did not show (session_exists), or the
    // run may have changed: show what is there now.
    await loadScenarios()
  } finally {
    isLaunching.value = false
    launchingScenarioId.value = ''
    provisioningAbortController.value = null
  }
}

// Rebuild and Start over keep the card busy — and every other card's launch
// disabled — from the first click, the Start over confirm and abandon included.
async function whileBusy(scenario: any, action: () => Promise<unknown>) {
  isLaunching.value = true
  launchingScenarioId.value = scenario.id
  try {
    await action()
  } finally {
    isLaunching.value = false
    launchingScenarioId.value = ''
  }
}

// Opens the new terminal as soon as the resume answers: the session view
// shows the replay.
function handleRebuild(scenario: any) {
  return whileBusy(scenario, async () => {
    if (!await rebuild(getExistingSession(scenario).id)) await loadScenarios()
  })
}

function handleStartOver(scenario: any) {
  return whileBusy(scenario, () => startOver(getExistingSession(scenario).id, () => handleLaunchScenario(scenario)))
}

async function handleCancelProvisioning() {
  const sessionId = provisioningSessionId.value
  // Abort the polling loop
  provisioningAbortController.value?.abort()

  // Reset UI state
  provisioningMessage.value = ''
  provisioningPhase.value = ''
  provisioningSessionId.value = ''
  isLaunching.value = false
  launchingScenarioId.value = ''

  // Abandon the session on the backend
  if (sessionId) {
    try {
      await scenarioSessionService.abandonSession(sessionId)
    } catch {
      // Best-effort — session may already be cleaned up
    }
  }

  // Reload scenarios to refresh session states
  await loadScenarios()
}

function handleImported() {
  notification.showSuccess(t('launcher.imported'))
  loadScenarios()
}

onMounted(() => {
  loadScenarios()
})

// Re-fetch scenarios when org context changes (different plan = different availability)
watch(currentOrgId, () => {
  loadScenarios()
})
</script>

<style scoped>
.scenario-launcher {
  padding: var(--spacing-lg);
  max-width: 1200px;
  margin: 0 auto;
  position: relative;
}

.page-header {
  margin-bottom: var(--spacing-lg);
}

.ocf-launcher-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--spacing-md);
}

.page-header h2 {
  margin: 0;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.page-subtitle {
  margin: var(--spacing-xs) 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

/* Loading, error, empty states */
.loading-section,
.error-section,
.empty-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-md);
  padding: var(--spacing-2xl);
  color: var(--color-text-muted);
  text-align: center;
}

.loading-section i,
.error-section i,
.empty-section i {
  font-size: var(--font-size-2xl);
}

.error-section i {
  color: var(--color-danger);
}

.error-section p {
  color: var(--color-danger-text);
}

/* Scenario grid */
.scenario-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: var(--spacing-md);
}

/* Scenario card */
.scenario-card {
  display: flex;
  flex-direction: column;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  overflow: hidden;
  transition: box-shadow var(--transition-fast), border-color var(--transition-fast);
}

.scenario-card:hover {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-sm);
}

.scenario-card--unavailable {
  opacity: 0.85;
}

.scenario-card--unavailable:hover {
  border-color: var(--color-border-medium);
  box-shadow: none;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--spacing-sm);
  padding: var(--spacing-md);
  background: var(--color-bg-secondary);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

.card-title-row {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  min-width: 0;
}

.card-title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.difficulty-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px var(--spacing-sm);
  border-radius: var(--border-radius-full);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  flex-shrink: 0;
}

.difficulty-beginner {
  background: var(--color-success-bg);
  color: var(--color-success-text);
}

.difficulty-intermediate {
  background: var(--color-warning-bg);
  color: var(--color-warning-text);
}

.difficulty-advanced {
  background: var(--color-danger-bg);
  color: var(--color-danger-text);
}

.card-description {
  padding: var(--spacing-sm) var(--spacing-md) 0;
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  flex: 1;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  flex-wrap: wrap;
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.os-badges {
  display: flex;
  gap: var(--spacing-xs);
  flex-wrap: wrap;
}

/* A badge states what the scenario will run on. That is a fact, not a verdict,
   so it carries no status colour: painting it success-green made an unaffordable
   size read as available, contradicting the unavailability notice on the same
   card. Colour here is reserved for the two cases that genuinely deviate —
   a substituted size (warning) and a scenario the reader cannot launch (muted). */
.os-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px var(--spacing-sm);
  border-radius: var(--border-radius-full);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  background: var(--color-bg-secondary);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border-medium);
}

.os-badge-icon {
  font-size: 9px;
}

/* Applied when the backend says the scenario is not launchable, so the badge
   agrees with the notice below it instead of competing with it. */
.os-badge--muted {
  opacity: 0.6;
}

.os-badge--warning {
  background: var(--color-warning-bg);
  color: var(--color-warning-text);
  border-color: var(--color-warning-border);
}

/* Unavailability notice */
.unavailable-notice {
  margin: var(--spacing-xs) var(--spacing-md) 0;
  padding: var(--spacing-sm);
  background: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
  border-radius: var(--border-radius-sm);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.unavailable-notice-content {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-sm);
}

.unavailable-notice-icon {
  color: var(--color-warning-text);
  font-size: var(--font-size-sm);
  margin-top: 1px;
  flex-shrink: 0;
}

.unavailable-notice-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.unavailable-notice-title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-warning-text);
}

.unavailable-notice-detail {
  font-size: var(--font-size-xs);
  color: var(--color-warning-text);
  line-height: var(--line-height-normal);
}

.ocf-machine-hint {
  margin: var(--spacing-xs) var(--spacing-md) 0;
  padding: var(--spacing-xs) var(--spacing-sm);
  background: var(--color-info-bg);
  border: 1px solid var(--color-info-border);
  border-radius: var(--border-radius-sm);
  color: var(--color-info-text);
  font-size: var(--font-size-xs);
}

.unavailable-notice-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  font-style: italic;
}

/* Active session card */
.scenario-card--focused {
  box-shadow: 0 0 0 3px var(--color-primary);
}

.scenario-card--active {
  border-color: var(--color-primary);
}

/* Existing session notice */
.existing-session-notice {
  margin: var(--spacing-xs) var(--spacing-md) 0;
  padding: var(--spacing-sm);
  background: var(--color-info-bg);
  border: 1px solid var(--color-info-border);
  border-radius: var(--border-radius-sm);
}

.existing-session-content {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.existing-session-icon {
  color: var(--color-info-text);
  font-size: var(--font-size-sm);
  flex-shrink: 0;
}

.existing-session-text {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-info-text);
}

.card-actions-row {
  display: flex;
  gap: var(--spacing-sm);
}

.card-actions-row .launch-btn {
  flex: 1;
}

/* Card actions */
.card-actions {
  padding: var(--spacing-sm) var(--spacing-md) var(--spacing-md);
}

.ocf-card-manage-row {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--spacing-sm);
}

.launch-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  width: 100%;
  justify-content: center;
}

.ocf-language-choice {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.6rem;
  font-size: 0.85rem;
}

.ocf-language-label {
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.ocf-language-select {
  flex: 1;
  min-width: 0;
  padding: 0.3rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-background);
  color: var(--color-text-primary);
  font-size: 0.85rem;
}

.ocf-language-select:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.ocf-language-select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.launch-btn-disabled {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-xs);
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-tertiary);
  color: var(--color-text-disabled);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: not-allowed;
  border: 1px solid var(--color-border-light);
}

/* Search bar */
.search-bar {
  margin-bottom: var(--spacing-lg);
}

.search-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.search-input-wrapper i {
  position: absolute;
  left: var(--spacing-md);
  color: var(--color-text-muted);
}

.search-input {
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md) var(--spacing-sm) var(--spacing-2xl);
  border: 1px solid var(--color-border-medium);
  border-radius: var(--border-radius-md);
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
}

.search-input::placeholder {
  color: var(--color-text-muted);
}

.search-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

/* Responsive */
@media (max-width: 768px) {
  .scenario-launcher {
    padding: var(--spacing-md);
  }

  .scenario-grid {
    grid-template-columns: 1fr;
  }
}
</style>
