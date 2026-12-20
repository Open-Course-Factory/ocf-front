<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */
-->

<template>
  <div class="session-composer">
    <span id="session-composer-size" class="config-label">{{ t('sessionComposer.size') }}</span>

    <div v-if="loadingOptions || loadingDistributions" class="skeleton-sizes">
      <div v-for="i in 5" :key="i" class="skeleton-pill" />
    </div>
    <div v-else-if="sessionOptions" class="size-strip">
      <div class="size-pills" role="group" aria-labelledby="session-composer-size">
        <button
          v-for="size in visibleSizes"
          :key="size.key"
          type="button"
          class="size-pill"
          :class="{
            selected: selectedSize?.key === size.key,
            disabled: !size.allowed,
            exhausted: isExhausted(size),
            launchable: isLaunchable(size)
          }"
          :disabled="disabled"
          :aria-pressed="selectedSize?.key === size.key"
          :aria-disabled="!size.allowed || isExhausted(size)"
          :title="getSizeUseCase(size.key) + ' — ' + getEffectiveCpuLabel(size) + ', ' + size.memory + (!size.allowed ? ' — ' + reasonText(size.reason) : '')"
          @click="selectSize(size)"
        >
          {{ size.key.toUpperCase() }}
          <Lock v-if="!size.allowed" :size="9" class="pill-lock" aria-hidden="true" />
          <!-- No badge when the budget is unknown: "×0" would read as
               exhausted, which is precisely what it does not mean. -->
          <span
            v-if="!budgetUnknown"
            class="pill-badge"
            :title="t('sessionComposer.remainingBadge', { n: size.remaining_count })"
          >×{{ size.remaining_count }}</span>
        </button>
      </div>
      <span v-if="selectedSize" class="size-detail">
        {{ getSizeUseCase(selectedSize.key) }} · {{ getEffectiveCpuLabel(selectedSize) }}, {{ selectedSize.memory }}
      </span>
      <!-- Shown when the selected size can't be launched (plan-locked or out
           of budget), so the user knows they are only reading its specs. -->
      <span v-if="selectedSizeBlockedReason" class="size-unavailable-hint" data-test="size-unavailable-hint">
        <Eye :size="14" aria-hidden="true" />
        {{ selectedSizeBlockedReason === 'plan' ? reasonText(selectedSize?.reason) : reasonText('budget_cpu_exceeded') }}
        {{ t('sessionComposer.specsOnly') }}
      </span>
      <!-- No budget could be computed: say so instead of a misleading count. -->
      <p v-if="budgetUnknown" class="budget-summary">
        <CircleHelp :size="14" aria-hidden="true" />
        {{ t('sessionComposer.budgetUnknown') }}
      </p>
      <p v-else-if="budgetExhausted" class="budget-summary budget-summary-exhausted">
        <TriangleAlert :size="14" aria-hidden="true" />
        {{ t('sessionComposer.budgetAllExhausted') }}
      </p>
    </div>

    <!-- Only for a plan of one's own: a learner cannot change theirs. -->
    <router-link v-if="planLocksSomething && !isAssignedSubscription" :to="plansFor('servers')" class="unlock-link">
      <Zap :size="14" aria-hidden="true" />
      {{ t('sessionComposer.seePlans') }}
    </router-link>
  </div>
</template>

<script setup lang="ts">
import { CircleHelp, Eye, Lock, TriangleAlert, Zap } from 'lucide-vue-next'
import { ref, computed, onMounted, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { liftedByPlan, useSessionOptionReason } from '../../composables/useSessionOptionReason'
import { plansFor } from '../../router/accountRoutes'
import { terminalService } from '../../services/domain/terminal'
import { capacityRank, formatMemoryMb, pickLargestSelectableSize } from '../../utils/quotaFormatters'
import { formatMcpuAsVcpu, effectiveCpuMcpu } from '../../utils/formatters'
import type { Distribution, SessionOptionSize, SessionOptionFeature, SessionOptionsResponse } from '../../types/terminal'

const props = defineProps<{
  backendId?: string
  organizationId?: string
  disabled?: boolean
  isAssignedSubscription?: boolean
}>()

const { t } = useTranslations({
  en: {
    sessionComposer: {
      size: 'Size',
      useCaseXS: 'Light practice, basic CLI',
      useCaseS: 'Standard exercises',
      useCaseM: 'Development environment',
      useCaseL: 'Multi-service, Docker',
      useCaseXL: 'Heavy workloads, clusters',
      seePlans: 'See the plans',
      remainingResources: 'You have {cpu} and {mem} of RAM remaining',
      remainingBadge: '{n} remaining',
      budgetUnknown: 'Remaining capacity unavailable right now — you can still start a machine.',
      budgetAllExhausted: 'No capacity left — stop a machine to free up resources.',
      specsOnly: 'You can only read its specs.',
    }
  },
  fr: {
    sessionComposer: {
      size: 'Taille',
      useCaseXS: 'Pratique l\u00e9g\u00e8re, CLI basique',
      useCaseS: 'Exercices standards',
      useCaseM: 'Environnement de d\u00e9veloppement',
      useCaseL: 'Multi-service, Docker',
      useCaseXL: 'Charges lourdes, clusters',
      seePlans: 'Voir les offres',
      remainingResources: 'Il vous reste {cpu} et {mem} de RAM',
      remainingBadge: '{n} restant(s)',
      budgetUnknown: 'Capacit\u00e9 restante indisponible pour le moment \u2014 vous pouvez tout de m\u00eame démarrer une machine.',
      budgetAllExhausted: 'Plus de capacit\u00e9 disponible \u2014 arrêtez une machine pour lib\u00e9rer des ressources.',
      specsOnly: 'Vous pouvez seulement lire ses caract\u00e9ristiques.',
    }
  }
})
const { reasonText } = useSessionOptionReason()

// Last session config persistence
const LAST_CONFIG_KEY = 'ocf-last-session-config'

interface LastSessionConfig {
  distribution: string
  size: string
  features: Record<string, boolean>
}

// State
const distributions = ref<Distribution[]>([])
const selectedDistribution = ref<Distribution | null>(null)
const sessionOptions = ref<SessionOptionsResponse | null>(null)
const selectedSize = ref<SessionOptionSize | null>(null)
const enabledFeatures = ref<Record<string, boolean>>({})
const loadingDistributions = ref(false)
const loadingOptions = ref(false)
const lastConfig = ref<LastSessionConfig | null>(null)

// Sort: dedicated (backend-specific) distributions grouped together at the end
const sortedDistributions = computed(() =>
  [...distributions.value].sort((a, b) => {
    if (a.is_global === b.is_global) return 0
    return a.is_global ? -1 : 1
  })
)

// Computed
// Features the learner has no business choosing when starting a terminal:
//  - `persistence` and `network` are surfaced as dedicated launcher toggles
//    (a radio each), so a chip would render the same concept twice;
//  - `effects` is the terminal-effects capability the scenario engine drives.
//    It is always_available and nothing about a plain session depends on the
//    learner's opinion of it, so offering it as an option is just noise.
// These three are also the features a plain session must never opt into on
// its own: two have dedicated controls, and `effects` costs a package install
// inside the container. The auto-enable pass below reads the same list, so
// what is hidden and what is auto-enabled can no longer drift apart.
const HIDDEN_FEATURE_KEYS = ['persistence', 'network', 'effects']

const availableFeatures = computed<SessionOptionFeature[]>(
  () => (sessionOptions.value?.allowed_features ?? []).filter(
    f => !HIDDEN_FEATURE_KEYS.includes(f.key)
  )
)

// Whether the active plan allows network (internet egress) access. Drives the
// launcher's network toggle visibility. Mirrors how persistence plan-gating is
// derived, but sourced here because the per-distribution session-options carry
// the authoritative `network` feature `allowed` flag.
const networkAllowed = computed<boolean>(
  () => (sessionOptions.value?.allowed_features ?? []).some(f => f.key === 'network' && f.allowed)
)

// The backend sends `quota.scope === 'unknown'` when it could not compute a
// budget at all — the quota service was unreachable, or no plan resolved. The
// per-size counts are then meaningless zeros, NOT "exhausted". Consume the
// backend flag directly (SSOT) rather than inferring from max_cpu.
//
// Being optimistic here is deliberate and safe: the start request is enforced
// server-side regardless, so a transient read failure must not freeze the
// launcher for everyone.
const budgetUnknown = computed(() => sessionOptions.value?.quota?.scope === 'unknown')

// A size is exhausted only when the budget is actually known. An uncomputed 0
// must not lock the pill.
function isExhausted(size: SessionOptionSize): boolean {
  return !budgetUnknown.value && size.remaining_count === 0
}

// A size can actually be launched only when the plan allows it AND it isn't
// exhausted. The user may still *select* an unavailable size to inspect its
// specs (see template) — but `isReady` gates the parent's Start button on this.
function isLaunchable(size: SessionOptionSize): boolean {
  return size.allowed && !isExhausted(size)
}

// True when a size is selected but cannot be launched (locked by plan or out of
// budget). Drives the inline "specs only" hint near the start area.
const selectedSizeBlockedReason = computed<'plan' | 'exhausted' | null>(() => {
  const size = selectedSize.value
  if (!size || isLaunchable(size)) return null
  return size.allowed ? 'exhausted' : 'plan'
})

const visibleSizes = computed(() => {
  if (!sessionOptions.value) return []
  // Always exclude sizes below distribution minimum — they don't exist for this distro
  let sizes = sessionOptions.value.allowed_sizes.filter(s => s.reason !== 'min_size')
  if (props.isAssignedSubscription) {
    // Hide locked sizes for org-managed plans (students can't upgrade)
    sizes = sizes.filter(s => s.allowed)
  }
  // Smallest first, as sizes are read (XS, S, M, L, XL).
  return [...sizes].sort((a, b) => capacityRank(b.key) - capacityRank(a.key))
})

// The plan allows no size at all (a free plan's needs_paid_plan): why, in
// words, for the start button. '' when some size is allowed.
const lockedMessage = computed(() => {
  const sizes = sessionOptions.value?.allowed_sizes ?? []
  return sizes.length && sizes.every(s => !s.allowed) ? reasonText(sizes[0].reason) : ''
})

// No size can be started any more, whatever the plan allows. Not a budget
// matter when the plan allows none (lockedMessage).
const budgetExhausted = computed(() =>
  !!sessionOptions.value && !budgetUnknown.value && !lockedMessage.value && sessionOptions.value.allowed_sizes.every(s => !s.remaining_count)
)

// Raw remaining CPU/RAM the user still has against the plan budget.
// The page shows it, so they can see why a size is exhausted.
const remainingResourcesLabel = computed(() => {
  const quota = sessionOptions.value?.quota
  if (!quota) return ''
  // Nothing to state when the budget could not be computed.
  if (budgetUnknown.value) return ''
  const cpuPart = `${formatMcpuAsVcpu(quota.remaining_cpu)} vCPU`
  const memPart = formatMemoryMb(quota.remaining_memory_mb)
  return t('sessionComposer.remainingResources', { cpu: cpuPart, mem: memPart })
})

// A larger plan would unlock a size or an option: the plans are worth a look.
const planLocksSomething = computed(() =>
  [...(sessionOptions.value?.allowed_sizes ?? []), ...availableFeatures.value].some(item => !item.allowed && liftedByPlan(item.reason))
)

// Methods
// Order the defaulting walk prefers when nothing is remembered. Debian is the
// teaching baseline, and it is the smallest-footprint general-purpose image of
// the three, so it is the one most plans can actually run. Anything not named
// here is still eligible — it just comes after, in display order.
const DEFAULT_DISTRIBUTION_PREFERENCE = ['Debian', 'Ubuntu', 'Alpine']

function defaultDistributionCandidates(): Distribution[] {
  // Case-insensitively: the names come from the backend catalogue, where the
  // same image is `Debian` on one deployment and `debian` on another. A
  // case-sensitive match does not fail loudly, it just stops preferring
  // anything and quietly falls back to display order.
  const ranked = DEFAULT_DISTRIBUTION_PREFERENCE.map(name => name.toLowerCase())
  const byPreference = (d: Distribution) => {
    const rank = ranked.indexOf((d.name ?? '').toLowerCase())
    return rank === -1 ? ranked.length : rank
  }
  return [...sortedDistributions.value].sort((a, b) => byPreference(a) - byPreference(b))
}

// Land the user on something they can actually start.
//
// Nothing used to be selected until they clicked, and the obvious click was
// not always a valid one: on the free plan only XS is allowed, while Ubuntu
// needs S at minimum. Picking it led to a screen with every size locked and no
// hint that another image would have worked.
//
// Whether a distribution is launchable is only knowable from its session
// options, so walk the candidates and keep the first that yields a launchable
// size. In practice the first candidate answers, and the loop costs one call.
async function selectDefaultDistribution() {
  for (const dist of defaultDistributionCandidates()) {
    await selectDistribution(dist)
    if (selectedSize.value) return
  }
  // Nothing is launchable under this plan. Leave the last attempt showing so
  // the locked sizes and the "unlock more power" CTA explain why.
}

// Bumped on every load, so a slow answer for a server the user has since left
// cannot overwrite the list of the one they are on now.
let distributionsRequest = 0

async function loadDistributions() {
  const request = ++distributionsRequest
  loadingDistributions.value = true
  try {
    const loaded = await terminalService.getDistributions(props.backendId)
    if (request !== distributionsRequest) return
    distributions.value = loaded
    // A choice made on another server may not exist on this one.
    if (selectedDistribution.value && !loaded.some(d => d.name === selectedDistribution.value!.name)) {
      selectedDistribution.value = null
      selectedSize.value = null
      sessionOptions.value = null
      loadingOptions.value = false
    }
    if (distributions.value.length === 0) return
    // Auto-restore last used config if available
    if (lastConfig.value) {
      await restoreLastConfig()
    }
    // Nothing restored, or what was restored cannot start under the plan in
    // force now — a remembered Ubuntu still shows up on an account on the free
    // plan, where the budget buys one XS and Ubuntu's floor is S.
    //
    // The test is launchability, not merely that something is selected: the
    // backend reports a plan limit as `allowed: true` with `remaining_count: 0`,
    // so a selected size can be perfectly `allowed` and still impossible to
    // start. Checking only for a selection left the user parked on an
    // environment whose every size was out of budget.
    if (!selectedDistribution.value || !selectedSize.value || !isLaunchable(selectedSize.value)) {
      await selectDefaultDistribution()
    }
  } catch (e) {
    console.error('Failed to load distributions:', e)
    if (request === distributionsRequest) distributions.value = []
  } finally {
    if (request === distributionsRequest) loadingDistributions.value = false
  }
}

// Bumped on every choice: an answer for another distribution, or for the
// organization the user just left, must not overwrite the current one.
// Whoever waited for the overtaken one waits for the newest instead.
let optionsRequest = 0
let newestOptions: Promise<void> = Promise.resolve()

function selectDistribution(dist: Distribution): Promise<void> {
  newestOptions = loadOptions(dist, ++optionsRequest)
  return newestOptions
}

async function loadOptions(dist: Distribution, request: number): Promise<void> {
  selectedDistribution.value = dist
  selectedSize.value = null
  enabledFeatures.value = {}
  sessionOptions.value = null

  loadingOptions.value = true
  try {
    const options = await terminalService.getSessionOptions(dist.name, props.backendId, props.organizationId)
    if (request !== optionsRequest) return newestOptions
    sessionOptions.value = options
    // Auto-select only a *launchable* size (plan-allowed AND not exhausted).
    // When the budget is unknown remaining_count is 0 but the size is still
    // launchable, so `isLaunchable` (which honors quota.scope) is the gate.
    if (dist.default_size_key && sessionOptions.value) {
      const defaultSize = sessionOptions.value.allowed_sizes.find(
        s => s.key === dist.default_size_key && isLaunchable(s)
      )
      if (defaultSize) selectedSize.value = defaultSize
    }
    // Fallback: auto-select the LARGEST launchable size if nothing selected.
    // (Not the first in backend order — that lands on M when XS/S are locked.)
    if (!selectedSize.value && sessionOptions.value) {
      const largestAllowed = pickLargestSelectableSize(sessionOptions.value.allowed_sizes, isLaunchable)
      if (largestAllowed) selectedSize.value = largestAllowed
    }
    // Auto-enable the allowed features the learner is actually offered, which
    // is exactly the ones this composer renders as chips. HIDDEN_FEATURE_KEYS
    // is the single owner of that distinction: `persistence` and `network` are
    // driven by the launcher's dedicated toggles, and `effects` is the scenario
    // engine's capability — a plain terminal that silently switched it on paid
    // an apt-get inside the container for a banner it never asked for.
    if (sessionOptions.value) {
      const defaults: Record<string, boolean> = {}
      for (const f of sessionOptions.value.allowed_features) {
        if (f.allowed && !HIDDEN_FEATURE_KEYS.includes(f.key)) {
          defaults[f.key] = true
        }
      }
      enabledFeatures.value = defaults
    }
  } catch (e) {
    console.error('Failed to load session options:', e)
  } finally {
    if (request === optionsRequest) loadingOptions.value = false
  }
}

// Reads what is left to start again, keeping the user's choices: for after a
// machine was started, paused or deleted.
async function refreshBudget() {
  const dist = selectedDistribution.value
  const request = optionsRequest
  if (!dist) return
  try {
    const options = await terminalService.getSessionOptions(dist.name, props.backendId, props.organizationId)
    if (request !== optionsRequest) return
    sessionOptions.value = options
    selectedSize.value = options.allowed_sizes.find(s => s.key === selectedSize.value?.key) ?? null
  } catch (e) {
    // The counts stay as they were; ocf-core still decides on the start.
    console.error('Failed to refresh session options:', e)
  }
}

// How many more machines of a size the budget holds; undefined when unknown.
function remainingOf(sizeKey: string): number | undefined {
  if (budgetUnknown.value) return undefined
  return sessionOptions.value?.allowed_sizes.find(s => s.key.toLowerCase() === sizeKey.toLowerCase())?.remaining_count
}

function selectSize(size: SessionOptionSize) {
  selectedSize.value = size
}

function toggleFeature(key: string, enabled: boolean) {
  enabledFeatures.value = { ...enabledFeatures.value, [key]: enabled }
}

function getSizeUseCase(key: string): string {
  const useCases: Record<string, string> = {
    xs: t('sessionComposer.useCaseXS'),
    s: t('sessionComposer.useCaseS'),
    m: t('sessionComposer.useCaseM'),
    l: t('sessionComposer.useCaseL'),
    xl: t('sessionComposer.useCaseXL'),
  }
  return useCases[key.toLowerCase()] || ''
}

// Effective vCPU per size from the mCPU SSOT, formatted as a float.
// tt-backend's raw `size.cpu` is the cpuset count BEFORE applying cpu_allowance
// (XS reports `cpu=1, cpu_allowance='50%'` — the effective limit is 0.5 vCPU).
// The budget engine charges the effective value (500 mCPU for XS), so the
// picker must surface the same number, not the raw cpuset count.
// Prefers the backend `cpu_mcpu` field; falls back to CANONICAL_SIZE_CATALOG
// when the backend didn't populate it (via `effectiveCpuMcpu`).
function getEffectiveCpuLabel(size: { key: string; cpu_mcpu?: number }): string {
  const mcpu = effectiveCpuMcpu(size)
  if (mcpu === 0) return ''
  return `${formatMcpuAsVcpu(mcpu)} vCPU`
}

function saveLastConfig() {
  if (selectedDistribution.value && selectedSize.value) {
    // Merge with any existing fields so we don't clobber user preferences from
    // sibling controls. `persistence_mode` is intentionally stripped — the
    // launcher no longer persists that choice across mounts (any value written
    // by older builds is a stale artefact we clean up here).
    let existing: Record<string, unknown> = {}
    try {
      const stored = localStorage.getItem(LAST_CONFIG_KEY)
      if (stored) existing = JSON.parse(stored) || {}
    } catch { existing = {} }
    delete existing.persistence_mode
    const config = {
      ...existing,
      distribution: selectedDistribution.value.name,
      size: selectedSize.value.key,
      features: { ...enabledFeatures.value }
    }
    localStorage.setItem(LAST_CONFIG_KEY, JSON.stringify(config))
  }
}

async function restoreLastConfig() {
  if (!lastConfig.value) return
  const dist = distributions.value.find(d => d.name === lastConfig.value!.distribution)
  if (!dist) {
    // Distribution no longer available — silently clear
    localStorage.removeItem(LAST_CONFIG_KEY)
    lastConfig.value = null
    return
  }
  await selectDistribution(dist)
  // The user picked another one meanwhile.
  if (selectedDistribution.value?.name !== dist.name) return
  // Restore the size only if it can still be started. `allowed` alone is not
  // that question — every size above the distribution's floor carries
  // `allowed: true`, and the budget appears as `remaining_count`. Matching on
  // `allowed` restored sizes the plan could not afford.
  if (sessionOptions.value && lastConfig.value) {
    const size = sessionOptions.value.allowed_sizes.find(
      s => s.key === lastConfig.value!.size && isLaunchable(s)
    )
    if (size) selectedSize.value = size
  }
  // Restore features, minus the ones a session must never carry on its own.
  // A config remembered before those became hidden can still hold them, and a
  // stored `effects: true` would keep charging every start an in-container
  // package install for a banner nobody asked for.
  if (lastConfig.value?.features) {
    const restored: Record<string, boolean> = {}
    for (const [key, enabled] of Object.entries(lastConfig.value.features)) {
      if (!HIDDEN_FEATURE_KEYS.includes(key)) restored[key] = enabled
    }
    enabledFeatures.value = restored
  }
}

// Expose for parent
defineExpose({
  distributions: sortedDistributions,
  loadingDistributions,
  selectDistribution,
  selectedDistribution,
  selectedSize,
  availableFeatures,
  enabledFeatures,
  toggleFeature,
  networkAllowed,
  remainingResourcesLabel,
  lockedMessage,
  remainingOf,
  refreshBudget,
  // Ready to launch only when a *launchable* size is selected. An exhausted or
  // plan-locked size can be selected (to view its specs) but must keep the
  // parent's Start button disabled.
  isReady: computed(() =>
    !!selectedDistribution.value &&
    !!selectedSize.value &&
    isLaunchable(selectedSize.value)
  ),
  loadingOptions,
  loadDistributions,
  saveLastConfig
})

onMounted(() => {
  // Load last config from localStorage
  try {
    const stored = localStorage.getItem(LAST_CONFIG_KEY)
    if (stored) lastConfig.value = JSON.parse(stored)
  } catch (e) { /* ignore invalid stored data */ }
  loadDistributions()
})

// Each server has its own catalogue. Watching the prop here, rather than in
// the parent, guarantees the reload sees the new server.
watch(() => props.backendId, () => loadDistributions())

// Re-fetch session options when org context changes (different plan)
watch(() => props.organizationId, () => {
  if (selectedDistribution.value) {
    selectDistribution(selectedDistribution.value)
  }
})
</script>

<style scoped>
.session-composer,
.size-strip {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.config-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* The skeleton and the pills share one grid, so the answer moves nothing. */
.skeleton-sizes,
.size-pills {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.skeleton-pill {
  height: 52px;
  background: var(--color-bg-tertiary);
  border-radius: var(--border-radius-lg);
  animation: skeleton-pulse 1.5s ease-in-out infinite;
}

@keyframes skeleton-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.size-pill {
  position: relative;
  min-height: 52px;
  padding: 0;
  border: 2px solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  cursor: pointer;
}

.size-pill:hover:not(.disabled):not(.exhausted):not(:disabled) {
  border-color: var(--color-border-medium);
}

.size-pill.selected,
.size-pill.selected:hover:not(:disabled) {
  border-color: var(--color-primary);
  background: var(--color-primary-bg);
}

.size-pill:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* The same accent as a machine one can start (MachineTile). */
.size-pill.launchable {
  box-shadow: inset 0 -4px 0 var(--color-success);
}

/* Locked and exhausted sizes stay clickable, so their specs can be read, but
   look as unavailable as they are. */
.size-pill.disabled,
.size-pill.exhausted {
  background: var(--color-bg-tertiary);
  color: var(--color-text-muted);
}

.pill-badge {
  display: block;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
}

.pill-lock {
  position: absolute;
  top: 4px;
  right: 4px;
}

.size-detail {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.size-unavailable-hint,
.budget-summary {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.size-unavailable-hint,
.budget-summary-exhausted {
  color: var(--color-warning-text);
}

.unlock-link {
  align-self: flex-start;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-link);
  text-decoration: none;
}

.unlock-link:hover {
  text-decoration: underline;
}

/* The icons sit in the line of text they lead. */
.size-unavailable-hint svg,
.budget-summary svg,
.unlock-link svg {
  vertical-align: -2px;
}
</style>
