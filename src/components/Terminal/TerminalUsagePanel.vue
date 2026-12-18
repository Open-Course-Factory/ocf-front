<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */
-->

<!-- "Ce que vous utilisez maintenant" on Mon abonnement (board 458, Main): the
     plan's CPU and RAM in use, what is left in machine sizes, and the machines
     running now. The board's "machines X sur Y" and "données conservées" need a
     machine count and a storage use that /terminals/my-usage does not give. -->
<template>
  <section class="labinux-panel" aria-labelledby="usage-title" data-testid="terminal-usage-panel">
    <h2 id="usage-title" class="labinux-panel-title">{{ t('terminalUsage.currentUsage') }}</h2>

    <p v-if="!usage && loading" class="labinux-panel-intro">{{ t('terminalUsage.loading') }}</p>

    <template v-else-if="usage">
      <div class="labinux-usage-meters" data-testid="usage-limits">
        <div v-for="meter in meters" :key="meter.key">
          <div class="labinux-usage-meter-head">
            <span class="labinux-usage-meter-label">{{ meter.label }}</span>
            <span>{{ meter.value }}</span>
          </div>
          <div class="labinux-usage-meter" role="meter" :aria-label="meter.label" :aria-valuenow="meter.pct" aria-valuemin="0" aria-valuemax="100">
            <div v-if="!budgetUnknown" class="labinux-usage-meter-fill" :data-test="meter.testId" :style="{ width: `${meter.pct}%` }"></div>
          </div>
        </div>
      </div>

      <p class="labinux-usage-line" :class="{ 'is-exhausted': !budgetUnknown && remainingCapacity.kind === 'exhausted' }" data-testid="remaining-capacity">
        <strong>{{ t('terminalUsage.remainingCapacity') }}</strong>{{ ' ' }}
        <template v-if="budgetUnknown">{{ t('terminalUsage.budgetUnknown') }}</template>
        <template v-else-if="remainingCapacity.kind === 'exhausted'">{{ t('terminalUsage.remainingExhausted') }}</template>
        <template v-else>≈ {{ remainingCapacity.sizes }}</template>
        <span class="labinux-usage-detail">{{ t('terminalUsage.capacityDetail', { capacity: capacityLabel, duration: sessionDurationLabel }) }}</span>
      </p>

      <p v-if="usage.active_sessions.length === 0" class="labinux-panel-intro" data-test="usage-panel-empty">
        {{ t('terminalUsage.budget.noActiveSessions') }}
      </p>
      <table v-else class="labinux-usage-table">
        <thead>
          <tr>
            <th scope="col">{{ t('terminalUsage.columns.machine') }}</th>
            <th scope="col">{{ t('terminalUsage.columns.size') }}</th>
            <th scope="col">{{ t('terminalUsage.columns.timeLeft') }}</th>
            <th scope="col"><span class="ocf-sr-only">{{ t('terminalUsage.columns.actions') }}</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="session in usage.active_sessions" :key="session.session_id" data-test="session-row">
            <td class="is-lead">
              {{ session.name || session.size_key }}
              <span class="labinux-pill is-tag" :class="session.counts_toward_quota ? 'is-success' : ''" data-testid="quota-badge">
                {{ session.counts_toward_quota ? t('terminalUsage.quota.counts') : t('terminalUsage.quota.free') }}
              </span>
            </td>
            <td>
              {{ session.size_key.toUpperCase() }}
              <span class="labinux-usage-detail" data-test="session-specs">{{ formatMcpuAsVcpu(session.size_cpu) }} vCPU · {{ formatMemoryMb(session.size_memory_mb) }}</span>
            </td>
            <td data-testid="session-time-left">{{ formatTimeLeft(session.expires_at) }}</td>
            <td class="is-action">
              <router-link :to="{ name: 'TerminalSessionView', params: { sessionId: session.session_id } }" class="labinux-btn is-small">
                {{ t('terminalUsage.open') }}
              </router-link>
            </td>
          </tr>
        </tbody>
      </table>
      <p class="labinux-usage-detail" data-testid="quota-rule">{{ t('terminalUsage.quotaRule') }}</p>
    </template>

    <p v-else-if="fetchError" class="labinux-panel-intro" role="alert">{{ t('terminalUsage.fetchError') }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { terminalService } from '../../services/domain/terminal'
import {
  formatMemoryMb,
  formatTimeLeft,
  summarizeRemainingBudget,
  CANONICAL_SIZE_CATALOG
} from '../../utils/quotaFormatters'
import { formatMcpuAsVcpu } from '../../utils/formatters'
import type { MyTerminalUsageResponse } from '../../types/terminal'

const { t } = useTranslations({
  en: {
    terminalUsage: {
      currentUsage: 'What you use right now',
      loading: 'Loading your usage…',
      open: 'Open',
      cpu: 'Processor',
      memory: 'Memory',
      columns: { machine: 'Machine', size: 'Size', timeLeft: 'Stops in', actions: 'Actions' },
      capacityDetail: 'Capacity: {capacity}; sessions of {duration} at most',
      unlimited: 'Unlimited',
      fetchError: 'Could not load usage data.',
      remainingCapacity: 'Remaining capacity',
      budgetUnknown: 'capacity unavailable right now — you can still start sessions',
      remainingExhausted: 'No capacity left — stop a running machine to start or resume another',
      quotaRule: 'Only running machines use your quota (their CPU and RAM). Paused machines keep their disk but use none of it — resuming one needs free quota.',
      quota: {
        counts: 'Uses quota',
        free: 'Paused — not using quota (disk kept)',
      },
      or: 'OR',
      budget: {
        noActiveSessions: 'No active sessions',
      },
    }
  },
  fr: {
    terminalUsage: {
      currentUsage: 'Ce que vous utilisez maintenant',
      loading: 'Chargement de votre utilisation…',
      open: 'Ouvrir',
      cpu: 'Processeur',
      memory: 'Mémoire',
      columns: { machine: 'Machine', size: 'Taille', timeLeft: "S'arrête dans", actions: 'Actions' },
      capacityDetail: 'Capacité : {capacity} ; des sessions de {duration} au plus',
      unlimited: 'Illimité',
      fetchError: 'Impossible de charger les données d\'utilisation.',
      remainingCapacity: 'Capacité restante',
      budgetUnknown: 'capacité indisponible pour le moment — vous pouvez tout de même lancer des sessions',
      remainingExhausted: 'Plus de capacité — arrêtez une machine en cours pour en lancer ou en reprendre une autre',
      quotaRule: 'Seules les machines en cours utilisent votre quota (leur CPU et leur RAM). Les machines en pause gardent leur disque mais n\'en utilisent rien — en reprendre une demande du quota libre.',
      quota: {
        counts: 'Compte dans le quota',
        free: 'En pause — hors quota (disque conservé)',
      },
      or: 'OU',
      budget: {
        noActiveSessions: 'Aucune session active',
      },
    }
  }
})

interface Props {
  organizationId?: string
}

const props = withDefaults(defineProps<Props>(), {
  organizationId: undefined
})

const AUTO_REFRESH_MS = 30_000

const loading = ref(false)
const fetchError = ref(false)
const usage = ref<MyTerminalUsageResponse | null>(null)
let refreshTimer: ReturnType<typeof setTimeout> | null = null

async function loadUsage() {
  loading.value = true
  fetchError.value = false
  try {
    usage.value = await terminalService.getMyUsage(props.organizationId || undefined)
  } catch (err) {
    fetchError.value = true
    // Keep prior `usage.value` so the panel doesn't blank out on transient errors.
    console.warn('Failed to load terminal usage:', err)
  } finally {
    loading.value = false
  }
}

function scheduleRefresh() {
  if (refreshTimer) clearTimeout(refreshTimer)
  refreshTimer = setTimeout(async () => {
    await loadUsage()
    scheduleRefresh()
  }, AUTO_REFRESH_MS)
}

function clearRefresh() {
  if (refreshTimer) {
    clearTimeout(refreshTimer)
    refreshTimer = null
  }
}

// Re-fetch when the org context changes — the backend honours the
// organization_id query param to pick the right plan envelope.
watch(() => props.organizationId, async () => {
  await loadUsage()
})

// /terminals/my-usage carries no `quota.scope`. When ocf-core cannot resolve a
// plan it leaves `plan_name` empty and zeroes the envelope (see
// terminalTrainerService.GetUserTerminalUsage); an empty plan name is therefore
// the response's only "no budget could be computed" signal. Mirrors
// OrgTerminalUsagePanel's `quota.scope === 'unknown'` — scope decides whether
// the bars have a cap to draw, the numeric guards below only avoid division by
// zero.
const budgetUnknown = computed(() => !!usage.value && !usage.value.plan_name)

const cpuUsedPct = computed<number>(() => {
  const u = usage.value
  if (!u || u.max_cpu <= 0) return 0
  return Math.min(100, Math.round((u.used_cpu / u.max_cpu) * 100))
})

const memUsedPct = computed<number>(() => {
  const u = usage.value
  if (!u || u.max_memory_mb <= 0) return 0
  return Math.min(100, Math.round((u.used_memory_mb / u.max_memory_mb) * 100))
})

const meters = computed(() => {
  const u = usage.value!
  const show = (used: string, max: string) => budgetUnknown.value ? used : `${used} / ${max}`
  return [
    { key: 'cpu', label: t('terminalUsage.cpu'), testId: 'cpu-bar-fill', pct: cpuUsedPct.value, value: show(`${formatMcpuAsVcpu(u.used_cpu)} vCPU`, `${formatMcpuAsVcpu(u.max_cpu)} vCPU`) },
    { key: 'memory', label: t('terminalUsage.memory'), testId: 'mem-bar-fill', pct: memUsedPct.value, value: show(formatMemoryMb(u.used_memory_mb), formatMemoryMb(u.max_memory_mb)) }
  ]
})

const capacityLabel = computed(() => {
  const u = usage.value
  if (!u || budgetUnknown.value) return '—'
  return `${formatMcpuAsVcpu(u.max_cpu)} vCPU, ${formatMemoryMb(u.max_memory_mb)}`
})

// Primary "how much can I still launch" line, in the customer's size-count
// language (SSOT with the plan cards via summarizeRemainingBudget). Derived from
// the remaining budget (max − used); the raw CPU/RAM bars below stay as detail.
const remainingCapacity = computed(() =>
  summarizeRemainingBudget(usage.value ?? {}, CANONICAL_SIZE_CATALOG, t('terminalUsage.or'))
)

const sessionDurationLabel = computed(() => {
  const minutes = usage.value?.max_session_duration_minutes ?? 0
  if (minutes <= 0) return t('terminalUsage.unlimited')
  if (minutes % 60 === 0) return `${minutes / 60}h`
  return `${minutes}min`
})


onMounted(async () => {
  await loadUsage()
  scheduleRefresh()
})

onBeforeUnmount(() => {
  clearRefresh()
})
</script>

<style scoped>
.labinux-usage-meters {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 32px;
}

.labinux-usage-meter-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: var(--color-text-secondary);
  font-size: var(--font-size-control);
}

.labinux-usage-meter-label {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-usage-meter {
  height: 8px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: var(--border-radius-pill);
  background: var(--color-border-light);
}

.labinux-usage-meter-fill {
  height: 100%;
  background: var(--color-primary);
}

.labinux-usage-line {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-control);
}

.labinux-usage-line strong {
  color: var(--color-text-primary);
}

.labinux-usage-line.is-exhausted {
  color: var(--color-danger-text);
}

.labinux-usage-detail {
  display: block;
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.labinux-usage-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--font-size-control);
}

.labinux-usage-table th {
  padding: 8px 12px;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  text-align: left;
}

.labinux-usage-table td {
  padding: 10px 12px;
  border-bottom: var(--border-width-thin) solid var(--color-bg-tertiary);
  color: var(--color-text-secondary);
}

.labinux-usage-table th:first-child,
.labinux-usage-table td:first-child {
  padding-left: 0;
}

.labinux-usage-table td.is-lead {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-usage-table td.is-action {
  padding: 6px 0 6px 12px;
  text-align: right;
}

.labinux-usage-table .labinux-btn {
  text-decoration: none;
}

@media (max-width: 640px) {
  .labinux-usage-meters {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
