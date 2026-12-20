<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Refactored version - split into smaller components
 */
-->

<template>
  <MachineSettingsPanel
    :title="composerRef?.selectedDistribution?.name"
    :description="t('terminalStarter.blankMachine', { system: composerRef?.selectedDistribution?.description || composerRef?.selectedDistribution?.name || '' })"
    :loading="isStarting || !!composerRef?.loadingOptions"
    :disabled="!isFormValid || busy"
    :remaining="composerRef?.selectedSize?.remaining_count"
    :message="composerRef?.lockedMessage || capacityMessage"
    @start="startNewSession"
    @back="emit('back')"
  >
    <SessionComposer
      ref="composerRef"
      :backend-id="selectedBackendId || undefined"
      :organization-id="selectedOrganizationId || undefined"
      :disabled="isStarting"
      :is-assigned-subscription="isAssigned"
    />

    <TerminalAdvancedOptions
      v-model="nameInput"
      :exercise-ref="exerciseRef"
      :hostname="hostnameInput"
      :packages="packagesInput"
      :default-packages="selectedInstanceDefaultPackages"
      :disabled="isStarting"
      :show-backend-selector="backendsStore.hasMultipleBackends"
      :backends="backends"
      :selected-backend-id="selectedBackendId"
      :name-placeholder="prefilledName"
      :network-plan-enabled="!!composerRef?.networkAllowed"
      :network-enabled="networkEnabled"
      :persistence-plan-enabled="persistentSessionsEnabled"
      :persistence-mode="persistenceMode"
      :forced-ephemeral="forcedEphemeral"
      @update:exercise-ref="exerciseRef = $event"
      @update:hostname="handleHostnameUpdate($event)"
      @update:packages="packagesInput = $event"
      @update:selected-backend-id="selectedBackendId = $event"
      @update:network-enabled="setNetworkEnabled($event)"
      @update:persistence-mode="setPersistenceMode($event)"
      @reset="resetForm"
    >
      <template #features>
        <SessionFeatureChips
          v-if="composerRef?.availableFeatures?.length"
          :features="composerRef.availableFeatures"
          :enabled="composerRef.enabledFeatures"
          :disabled="isStarting"
          @toggle="composerRef.toggleFeature"
        />
      </template>
    </TerminalAdvancedOptions>

    <RecordingAcknowledgementModal
      :visible="showRecordingAcknowledgement"
      @acknowledged="handleRecordingAcknowledgement()"
    />
  </MachineSettingsPanel>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { storeToRefs } from 'pinia'

import axios from 'axios'
import { terminalService } from '../../services/domain/terminal'
import { useSubscriptionsStore } from '../../stores/subscriptions'

import { useOrganizationsStore } from '../../stores/organizations'
import { useTerminalBackendsStore } from '../../stores/terminalBackends'
import { useUserSettingsStore } from '../../stores/userSettings'
import { useNotification } from '../../composables/useNotification'
import { useTranslations } from '../../composables/useTranslations'
import { useComposedStartRejection } from '../../composables/useComposedStartRejection'

import MachineSettingsPanel from './MachineSettingsPanel.vue'
import SessionFeatureChips from './SessionFeatureChips.vue'
import SessionComposer from './SessionComposer.vue'
import TerminalAdvancedOptions from './TerminalAdvancedOptions.vue'
import RecordingAcknowledgementModal from './RecordingAcknowledgementModal.vue'
import type { Distribution, StartComposedSessionData, StartingMachine } from '../../types/terminal'
import { isAssignedSubscription } from '../../utils/subscriptionHelpers'

// Props
interface ActiveScenarioLike {
  crash_traps?: boolean
}
const props = withDefaults(defineProps<{
  activeScenario?: ActiveScenarioLike | null
  /** Another machine is on its way: one start at a time. */
  busy?: boolean
}>(), {
  activeScenario: null,
  busy: false
})

// Emit events
const emit = defineEmits<{
  starting: [machine: StartingMachine]
  'session-started': [sessionId: string]
  'start-failed': []
  back: []
}>()

// Stores
const subscriptionsStore = useSubscriptionsStore()
const organizationsStore = useOrganizationsStore()
const backendsStore = useTerminalBackendsStore()
const userSettingsStore = useUserSettingsStore()

// i18n setup
const { t } = useTranslations({
  en: {
    terminalStarter: {
      blankMachine: 'A blank {system}. You choose its size and its options.',
      capacityIssue: 'The server is full for this size: the start may fail.',
      capacityTight: 'The server is almost full: the start may fail.',
      errorValidationInstance: 'Please select a machine type',
      errorStarting: 'Startup Error',
      termsAcceptance: "J'accepte les conditions d'utilisation du service terminal.",
    }
  },
  fr: {
    terminalStarter: {
      blankMachine: 'Un {system} vierge. Vous choisissez sa taille et ses options.',
      capacityIssue: 'Le serveur est plein pour cette taille\u00A0: le démarrage peut échouer.',
      capacityTight: 'Le serveur est presque plein\u00A0: le démarrage peut échouer.',
      errorValidationInstance: 'Veuillez sélectionner un type de machine',
      errorStarting: 'Erreur de démarrage',
      termsAcceptance: "J'accepte les conditions d'utilisation du service terminal.",
    }
  }
})

const { showError: showErrorNotification } = useNotification()
const { handleComposedStartRejection } = useComposedStartRejection()

// Application state
const isStarting = ref(false)

// Recording acknowledgement: recording always happens (RGPD Art. 6.1.f — legitimate interest).
// The modal informs the user; it does not gate recording.
const showRecordingAcknowledgement = ref(false)
const recordingAcknowledged = computed(() => !!userSettingsStore.settings.recording_acknowledged_at)

// Session Composer ref
const composerRef = ref<InstanceType<typeof SessionComposer>>()

// Form
const nameInput = ref('')
const exerciseRef = ref('')
const hostnameInput = ref('')
const packagesInput = ref('')
const userManuallySetHostname = ref(false)
const autoGeneratedHostname = ref('')

// Persistence mode toggle
type PersistenceMode = 'ephemeral' | 'persistent'
const persistenceMode = ref<PersistenceMode>('ephemeral')

// Network (internet egress) toggle. Defaults ON when the active plan allows
// network (see the networkAllowed watcher below) and forced OFF otherwise.
// Custom startup packages require this ON (enforced server-side), so the
// packages input is gated on it in TerminalAdvancedOptions.
const networkEnabled = ref(false)

// Whether the active plan allows network. Sourced from the composer's
// per-distribution session-options resolution.
const networkAllowed = computed<boolean>(() => !!composerRef.value?.networkAllowed)

/**
 * Default name suggestion when the user leaves the name input empty.
 * Format: `<distroSlug>-<sizeKey>-<YYMMDD>` (e.g. `alpine-m-260528`). Shown as
 * the placeholder and used as the `name` payload when the field is blank, so
 * the persisted session label carries the size + creation day without
 * forcing the user to type anything.
 *
 * Returns an empty string until both distribution and size are selected, so
 * the child component falls back to the generic localized placeholder.
 */
const prefilledName = computed<string>(() => {
  const distName = composerRef.value?.selectedDistribution?.name
  const sizeKey = composerRef.value?.selectedSize?.key
  if (!distName || !sizeKey) return ''
  const distroSlug = distName.toLowerCase().replace(/[^a-z0-9]/g, '')
  const shortSize = sizeKey.toLowerCase()
  const shortDate = new Date().toISOString().slice(2, 10).replace(/-/g, '')
  return `${distroSlug}-${shortSize}-${shortDate}`
})
// Organizations & Backends
const { currentOrganizationId: storeOrgId } = storeToRefs(organizationsStore)
const selectedOrganizationId = computed(() => organizationsStore.currentOrganization?.id || '')
const backends = computed(() => backendsStore.backends)
const selectedBackendId = computed({
  get: () => backendsStore.selectedBackendId || '',
  set: (val: string) => backendsStore.selectBackend(val)
})

// Default packages (not used with composer, kept for backward compat in TerminalAdvancedOptions)
const selectedInstanceDefaultPackages = computed(() => [] as string[])

// Subscription and usage state
const currentSubscription = computed(() => subscriptionsStore.currentSubscription)
const isAssigned = computed(() => isAssignedSubscription(currentSubscription.value))

// Note: there is no front-end slot-count gate. The CPU/RAM budget engine on
// the backend is the sole authoritative cap for terminals. The launcher lets
// the user click and surfaces the backend's structured 403 (`source=budget`)
// via the budget confirm dialog wired below.

// Usage panel state is owned by TerminalUsagePanel itself — it fetches and
// auto-refreshes /terminals/my-usage internally. The starter only needs to
// keep `syncAllSessions()` available so the launch path can flush stale
// session state before submitting (see startNewSession() below).

// Capacity check — single source of truth is the backend.
// We call GET /terminals/capacity-check whenever distribution, size, server or
// organization changes (debounced 300ms) and render whatever the backend says.
// It chooses the host the way the launch does, so the indicator can never
// disagree with the real launch decision.
const capacityCheck = ref<{ status: 'ok' | 'warning' | 'critical' | 'unknown', reason: string } | null>(null)
const isCheckingCapacity = ref(false)
let capacityCheckTimer: ReturnType<typeof setTimeout> | null = null

function scheduleCapacityCheck(distribution: string, size: string) {
  if (capacityCheckTimer) clearTimeout(capacityCheckTimer)
  capacityCheckTimer = setTimeout(async () => {
    isCheckingCapacity.value = true
    try {
      capacityCheck.value = await terminalService.checkCapacity(
        distribution,
        size,
        backendsStore.selectedBackendId || undefined,
        selectedOrganizationId.value || undefined
      )
    } catch {
      // Hint only — don't bother the user with a toast. The real verdict comes
      // from the launch endpoint.
      capacityCheck.value = { status: 'unknown', reason: 'check_failed' }
    } finally {
      isCheckingCapacity.value = false
    }
  }, 300)
}

// The server and organization decide which host is checked, so a change to
// either re-asks too.
watch(
  () => [
    composerRef.value?.selectedDistribution?.name,
    composerRef.value?.selectedSize?.key,
    backendsStore.selectedBackendId,
    selectedOrganizationId.value
  ] as const,
  ([dist, size]) => {
    if (!dist || !size) {
      capacityCheck.value = null
      if (capacityCheckTimer) {
        clearTimeout(capacityCheckTimer)
        capacityCheckTimer = null
      }
      return
    }
    scheduleCapacityCheck(dist, size)
  }
)

const capacityHint = computed<'ok' | 'warning' | 'critical' | 'unknown'>(() => {
  if (!composerRef.value?.selectedDistribution) return 'unknown'
  if (isCheckingCapacity.value) return 'unknown'
  return capacityCheck.value?.status ?? 'unknown'
})

// The host is full, or nearly: the launch may still go through, so the button
// stays live.
const capacityMessage = computed(() => {
  if (capacityHint.value === 'critical') return t('terminalStarter.capacityIssue')
  if (capacityHint.value === 'warning') return t('terminalStarter.capacityTight')
  return ''
})

// Persistence toggle: visible only when the user's plan supports persistent sessions.
// Free tier (Découverte) and unknown plans → toggle hidden entirely.
const persistentSessionsEnabled = computed<boolean>(() => {
  return currentSubscription.value?.subscription_plan?.data_persistence_enabled === true
})

// When the active scenario has crash_traps=true, persistence is meaningless
// (the run is the point) — force ephemeral and disable the toggle.
const forcedEphemeral = computed<boolean>(() => {
  return props.activeScenario?.crash_traps === true
})

// Persistence mode is intentionally NOT persisted to localStorage.
// We always start each launcher mount from the plan-aware default
// ('persistent' when the plan allows it, 'ephemeral' otherwise) so a
// one-off 'ephemeral' choice never silently carries over to the next run.
function setPersistenceMode(mode: PersistenceMode) {
  if (forcedEphemeral.value) {
    persistenceMode.value = 'ephemeral'
    return
  }
  persistenceMode.value = mode
}

// Network toggle handler. When the user turns internet off, clear any startup
// packages they had typed — the packages input is hidden while network is off,
// and the server rejects packages without network. Clearing here keeps the
// payload consistent with what the user can see.
function setNetworkEnabled(enabled: boolean) {
  networkEnabled.value = enabled
  if (!enabled) {
    packagesInput.value = ''
  }
}

// Apply the plan-aware network default: ON when the plan allows network, OFF
// (forced) otherwise. Mirrors the persistence default. The watcher fires only
// when networkAllowed actually changes value (e.g. switching distribution or
// the plan resolving on mount), so a manual toggle the user made for the
// current distribution survives unrelated re-renders.
watch(networkAllowed, (allowed) => {
  networkEnabled.value = allowed
  if (!allowed) {
    packagesInput.value = ''
  }
}, { immediate: true })

// Watch forcedEphemeral: if it flips to true, reset the choice to ephemeral.
watch(forcedEphemeral, (forced) => {
  if (forced && persistenceMode.value !== 'ephemeral') {
    persistenceMode.value = 'ephemeral'
  }
})

// Form validation
// The composer must be ready (distribution + size selected, options loaded).
// We deliberately do NOT gate the form on capacity-check status or any derived
// slot limit: the backend's launch endpoint owns the final decision (budget
// engine + plan validity) and surfaces structured rejections that the catch
// block below turns into actionable copy (the `budgetExhausted` confirm
// dialog, the plan-restriction toast, etc.).
const isFormValid = computed(() => {
  if (!composerRef.value?.isReady) return false
  return true
})

async function syncAllSessions() {
  try {
    const response = await axios.post('/terminals/sync-all')
    return response.data
  } catch (error) {
    console.error('Failed to sync sessions:', error)
    throw error
  }
}

function sanitizeHostname(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63)
}

function resetForm() {
  nameInput.value = ''
  exerciseRef.value = ''
  hostnameInput.value = ''
  packagesInput.value = ''
  // Restore the plan-aware default: ON when the plan allows network, OFF otherwise.
  networkEnabled.value = networkAllowed.value
  userManuallySetHostname.value = false
  autoGeneratedHostname.value = ''
}

// Auto-fill hostname when distribution changes in the composer
watch(() => composerRef.value?.selectedDistribution, (dist) => {
  if (dist && !userManuallySetHostname.value) {
    const hostname = sanitizeHostname(dist.name || dist.prefix)
    autoGeneratedHostname.value = hostname
    hostnameInput.value = hostname
  }
})

function handleHostnameUpdate(value: string) {
  hostnameInput.value = value
  if (value === '') {
    userManuallySetHostname.value = false
  } else if (value !== autoGeneratedHostname.value) {
    userManuallySetHostname.value = true
  }
}

function handleRecordingAcknowledgement() {
  showRecordingAcknowledgement.value = false
  startNewSession()
}

// Watch for global organization changes — reload org-dependent data
watch(storeOrgId, async (newOrgId) => {
  if (newOrgId) {
    await backendsStore.fetchBackends(newOrgId).catch(() => {})
  }
  // Reload distributions in composer (backend may have changed)
  composerRef.value?.loadDistributions()
})

async function startNewSession() {
  const composer = composerRef.value
  if (!composer?.selectedDistribution || !composer?.selectedSize) {
    showErrorNotification(t('terminalStarter.errorValidationInstance'), t('terminalStarter.errorStarting'))
    return
  }

  // Show recording acknowledgement if user hasn't seen it yet
  if (!recordingAcknowledged.value) {
    showRecordingAcknowledgement.value = true
    return // Wait for user acknowledgement
  }

  // Sync sessions first to ensure finished sessions are updated
  try {
    await syncAllSessions()
  } catch (syncError) {
    console.error('Failed to sync sessions before launch:', syncError)
    // Continue anyway - this is a best-effort sync
  }

  isStarting.value = true
  const name = nameInput.value.trim() || prefilledName.value
  emit('starting', { name, system: composer.selectedDistribution.name, size: composer.selectedSize.key })

  try {
    // Packages require network ON (server-enforced). When network is off the
    // input is hidden and already cleared, but guard here too so a stale value
    // can never produce a 4xx.
    const parsedPackages = networkEnabled.value && packagesInput.value.trim()
      ? packagesInput.value.split(',').map(p => p.trim()).filter(Boolean)
      : []

    // Resolve persistence mode for the payload:
    // - Hidden toggle (free tier) → omit entirely (backend default applies).
    // - Crash-traps scenario → force ephemeral regardless of UI state.
    // - Otherwise → user's chosen mode.
    const effectivePersistenceMode: PersistenceMode | undefined = persistentSessionsEnabled.value
      ? (forcedEphemeral.value ? 'ephemeral' : persistenceMode.value)
      : undefined

    const sessionData: StartComposedSessionData = {
      distribution: composer.selectedDistribution.name,
      size: composer.selectedSize.key,
      // Merge the composer's chip features with the dedicated network toggle.
      // network is opt-in and owned by the launcher, not the composer chips.
      features: { ...composer.enabledFeatures, network: networkEnabled.value },
      terms: t('terminalStarter.termsAcceptance'),
      recording_enabled: 1,
      ...(name && { name }),
      ...(hostnameInput.value.trim() && { hostname: hostnameInput.value.trim() }),
      ...(backendsStore.selectedBackendId && { backend: backendsStore.selectedBackendId }),
      ...(selectedOrganizationId.value && { organization_id: selectedOrganizationId.value }),
      ...(parsedPackages.length > 0 && { packages: parsedPackages }),
      ...(effectivePersistenceMode && { persistence_mode: effectivePersistenceMode })
    }

    const response = await terminalService.startComposedSession(sessionData)

    // Save last config for "repeat last session" feature
    composerRef.value?.saveLastConfig()

    emit('session-started', response.session_id)
  } catch (error: any) {
    console.error('Error starting session:', error)
    emit('start-failed')
    await handleComposedStartRejection(error, {
      distribution: composer.selectedDistribution?.name,
      backendId: backendsStore.selectedBackendId || undefined,
      backendName: backendsStore.selectedBackend?.name,
      organizationId: selectedOrganizationId.value || undefined
    })
  } finally {
    isStarting.value = false
  }
}

function cleanup() {
  if (capacityCheckTimer) {
    clearTimeout(capacityCheckTimer)
    capacityCheckTimer = null
  }
}

onMounted(async () => {
  // If the scenario forces ephemeral, normalize immediately so the radio
  // doesn't flash 'persistent' before the subscription loads.
  if (forcedEphemeral.value) {
    persistenceMode.value = 'ephemeral'
  }

  await Promise.all([
    subscriptionsStore.getCurrentSubscription(),
    userSettingsStore.loadSettings()
  ])

  // Plan-aware default applied every mount — we deliberately do NOT remember
  // the last-used mode, so a one-off 'ephemeral' choice never carries over to
  // the next session. crash_traps still wins (and the watcher below keeps it
  // normalised if the prop flips later).
  if (!forcedEphemeral.value) {
    persistenceMode.value = persistentSessionsEnabled.value ? 'persistent' : 'ephemeral'
  }

  // Graceful migration: if user had the legacy localStorage flag but no server-side record yet,
  // persist it server-side and clear the local key.
  const legacyAck = localStorage.getItem('terminal-recording-acknowledged')
  if (legacyAck === '1' && !userSettingsStore.settings.recording_acknowledged_at) {
    try {
      await userSettingsStore.updateSettings({ recording_acknowledged_at: new Date().toISOString() })
      localStorage.removeItem('terminal-recording-acknowledged')
    } catch { /* silently retry next time */ }
  }

  // Load organizations separately (must not break Promise.all if it fails)
  try {
    await organizationsStore.loadOrganizations()
  } catch {
    // Non-critical: org loading failure should not block terminal creation
  }

  // Fetch backends for the current org (selected globally via store)
  if (selectedOrganizationId.value) {
    try {
      await backendsStore.fetchBackends(selectedOrganizationId.value)
    } catch {
      // Non-critical: backend loading failure should not block terminal creation
    }
  }

  // SessionComposer loads distributions on its own mount (via onMounted)
})

onBeforeUnmount(() => {
  cleanup()
})

defineExpose({
  distributions: computed(() => composerRef.value?.distributions ?? []),
  loadingDistributions: computed(() => composerRef.value?.loadingDistributions ?? true),
  selectedDistribution: computed(() => composerRef.value?.selectedDistribution ?? null),
  selectDistribution: (distribution: Distribution) => composerRef.value?.selectDistribution(distribution),
  reloadDistributions: () => composerRef.value?.loadDistributions(),
  remainingResourcesLabel: computed(() => composerRef.value?.remainingResourcesLabel ?? ''),
  remainingOf: (sizeKey: string) => composerRef.value?.remainingOf(sizeKey),
  refreshBudget: () => composerRef.value?.refreshBudget()
})
</script>
