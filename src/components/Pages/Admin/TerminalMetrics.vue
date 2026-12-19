<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The terminal backends, in the Surveillance layout (board 460): one row per
 * backend with one state word, refreshed every 30 s while the tab is shown.
 */
-->

<template>
  <PageFrame>
    <PageHeader :title="t('backendsPage.title')" :intro="intro">
      <RefreshStatus :refreshed-at="refreshedAt" :failed="failed" :refreshing="refreshing" @refresh="refreshAll" />
    </PageHeader>

    <p v-if="!backendsStore.backends.length && failed" class="labinux-backends-notice" role="alert">
      <TriangleAlert :size="18" aria-hidden="true" />
      <span><strong>{{ t('backendsPage.loadError') }}</strong> {{ t('backendsPage.loadErrorHint') }}</span>
    </p>

    <section v-else-if="!backendsStore.backends.length && refreshedAt" class="labinux-panel labinux-backends-empty">
      <p>{{ t('backendsPage.empty') }}</p>
    </section>

    <section v-else-if="backendsStore.backends.length" class="labinux-panel labinux-backends-panel">
      <div class="labinux-table-scroll">
        <table class="labinux-panel-table labinux-backends-table">
          <thead>
            <tr>
              <th scope="col">{{ t('backendsPage.col.backend') }}</th>
              <th scope="col">{{ t('backendsPage.col.state') }}</th>
              <th scope="col">{{ t('backendsPage.col.cpu') }}</th>
              <th scope="col">{{ t('backendsPage.col.ram') }}</th>
              <th scope="col" class="is-number">{{ t('backendsPage.col.free') }}</th>
              <th scope="col">{{ t('backendsPage.col.orgs') }}</th>
              <th scope="col"><span class="ocf-sr-only">{{ t('backendsPage.col.actions') }}</span></th>
            </tr>
          </thead>
          <tbody>
            <template v-for="row in rows" :key="row.backend.id">
              <tr :class="{ 'is-offline': !row.backend.connected }" :data-testid="`backend-row-${row.backend.id}`">
                <td class="is-lead">
                  <span class="labinux-backends-name">
                    <code>{{ row.backend.name || row.backend.id }}</code>
                    <span v-if="row.backend.is_default" class="labinux-pill is-info">{{ t('backendsPage.default') }}</span>
                  </span>
                </td>
                <td><StateLabel :tone="row.tone" data-testid="backend-state">{{ row.state }}</StateLabel></td>
                <td><UsageBar :percent="row.metrics?.cpu_percent" /></td>
                <td><UsageBar :percent="row.metrics?.ram_percent" /></td>
                <td class="is-number">{{ row.metrics ? formatGb(row.metrics.ram_available_gb) : '—' }}</td>
                <td>
                  <button
                    type="button"
                    class="labinux-backends-orgs-toggle"
                    :aria-expanded="expanded === row.backend.id"
                    data-testid="backend-orgs-toggle"
                    @click="expanded = expanded === row.backend.id ? null : row.backend.id"
                  >{{ t('backendsPage.orgCount', { count: row.orgs.length }, row.orgs.length) }}</button>
                </td>
                <td class="labinux-backends-actions">
                  <DropdownMenu class="labinux-menu is-wide">
                    <template #trigger="{ open }">
                      <button
                        type="button"
                        class="labinux-icon-btn"
                        aria-haspopup="menu"
                        :aria-expanded="open"
                        :aria-label="t('backendsPage.moreActions', { name: row.backend.name || row.backend.id })"
                      >
                        <EllipsisVertical :size="20" aria-hidden="true" />
                      </button>
                    </template>
                    <button
                      type="button"
                      role="menuitem"
                      class="labinux-menu-item"
                      :disabled="row.backend.is_default || !row.backend.connected || settingDefault"
                      @click="setAsDefault(row.backend.id)"
                    >{{ t('backendsPage.setDefault') }}</button>
                    <button
                      type="button"
                      role="menuitem"
                      class="labinux-menu-item"
                      :disabled="!row.backend.connected"
                      @click="openInInfrastructure(row.backend.id)"
                    >{{ t('backendsPage.openInInfrastructure') }}</button>
                  </DropdownMenu>
                </td>
              </tr>
              <tr v-if="expanded === row.backend.id" class="labinux-backends-orgs-row">
                <td colspan="7">
                  <div class="labinux-backends-orgs" :data-testid="`backend-orgs-${row.backend.id}`">
                    <FilterChips v-model="orgFilter" :options="orgFilterOptions(row.orgs)" :label="t('backendsPage.orgFilterLabel')" />
                    <ul v-if="shownOrgs(row.orgs).length">
                      <li v-for="entry in shownOrgs(row.orgs)" :key="entry.org.id">
                        <span class="labinux-backends-org-name">{{ entry.org.display_name || entry.org.name }}</span>
                        {{ ' ' }}
                        <span class="labinux-backends-org-how">{{ entry.chosen ? t('backendsPage.chosenOne') : t('backendsPage.byDefaultOne') }}</span>
                      </li>
                    </ul>
                    <p v-else>{{ row.orgs.length ? t('backendsPage.noMatchingOrgs') : t('backendsPage.noOrgs') }}</p>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
      <p class="labinux-backends-rule">{{ t('backendsPage.rule') }}</p>
    </section>

    <p v-else class="labinux-backends-loading">{{ t('backendsPage.loading') }}</p>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, reactive, ref, h, type FunctionalComponent } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { EllipsisVertical, TriangleAlert } from 'lucide-vue-next'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'
import StateLabel from '../../Common/StateLabel.vue'
import ProgressBar from '../../Common/ProgressBar.vue'
import DropdownMenu from '../../Common/DropdownMenu.vue'
import FilterChips from '../../Common/FilterChips.vue'
import RefreshStatus from '../../Admin/RefreshStatus.vue'
import { useTerminalBackendsStore } from '../../../stores/terminalBackends'
import { useOrganizationsStore } from '../../../stores/organizations'
import { useTranslations } from '../../../composables/useTranslations'
import { useLiveRefresh } from '../../../composables/useLiveRefresh'
import { useToast } from '../../../composables/useToast'
import type { Organization } from '../../../types/organization'

/** What tt-backend measures on one backend (GET /terminals/metrics). */
interface BackendMeasures {
  cpu_percent: number
  ram_percent: number
  ram_available_gb: number
}

interface ServedOrg {
  org: Organization
  /** The organisation picked this backend; otherwise it gets it as the platform default. */
  chosen: boolean
}

const { t, locale } = useTranslations({
  en: {
    backendsPage: {
      title: 'Terminal backends',
      intro: '{online} of {total} backends answer. The page refreshes itself every 30 seconds.',
      introNone: 'The page refreshes itself every 30 seconds.',
      loading: 'Loading the backends…',
      loadError: 'The backends could not be loaded.',
      loadErrorHint: 'Check that the API answers, then click "Refresh".',
      empty: 'No backend is configured. Add one in tt-backend, then refresh the page.',
      col: { backend: 'Backend', state: 'State', cpu: 'Processor', ram: 'Memory', free: 'Free memory', orgs: 'Organisations', actions: 'Actions' },
      default: 'Default',
      state: { healthy: 'Good', warning: 'To watch', critical: 'Critical', offline: 'Offline', unmeasured: 'Measures unavailable' },
      orgCount: 'no organisation | 1 organisation | {count} organisations',
      moreActions: 'More actions on {name}',
      setDefault: 'Set as default',
      openInInfrastructure: 'Open in Infrastructure',
      setDefaultDone: '{name} is now the default backend.',
      setDefaultFailed: 'The default backend could not be changed.',
      orgFilterLabel: 'Organisations shown',
      filter: { all: 'All', chosen: 'Chosen', byDefault: 'By default' },
      chosenOne: 'chosen',
      byDefaultOne: 'by default',
      noOrgs: 'No organisation uses this backend.',
      noMatchingOrgs: 'No organisation matches this filter.',
      rule: 'A backend becomes "To watch" when its processor goes above 80 % or it has less than 2 GB of memory left, and "Critical" above 95 % or under 1 GB.'
    }
  },
  fr: {
    backendsPage: {
      title: 'Backends de terminaux',
      intro: '{online} backends sur {total} répondent. La page s\'actualise toute seule toutes les 30 secondes.',
      introNone: 'La page s\'actualise toute seule toutes les 30 secondes.',
      loading: 'Chargement des backends…',
      loadError: 'Impossible de charger les backends.',
      loadErrorHint: 'Vérifiez que l\'API répond, puis cliquez sur "Actualiser".',
      empty: 'Aucun backend n\'est configuré. Ajoutez-en un dans tt-backend, puis actualisez la page.',
      col: { backend: 'Backend', state: 'État', cpu: 'Processeur', ram: 'Mémoire', free: 'Mémoire libre', orgs: 'Organisations', actions: 'Actions' },
      default: 'Par défaut',
      state: { healthy: 'Bon', warning: 'À surveiller', critical: 'Critique', offline: 'Hors ligne', unmeasured: 'Mesures indisponibles' },
      orgCount: 'aucune organisation | 1 organisation | {count} organisations',
      moreActions: 'Autres actions sur {name}',
      setDefault: 'Définir par défaut',
      openInInfrastructure: 'Ouvrir dans Infrastructure',
      setDefaultDone: '{name} est maintenant le backend par défaut.',
      setDefaultFailed: 'Impossible de changer le backend par défaut.',
      orgFilterLabel: 'Organisations affichées',
      filter: { all: 'Toutes', chosen: 'Choisies', byDefault: 'Par défaut' },
      chosenOne: 'choisie',
      byDefaultOne: 'par défaut',
      noOrgs: 'Aucune organisation n\'utilise ce backend.',
      noMatchingOrgs: 'Aucune organisation ne correspond à ce filtre.',
      rule: 'Un backend passe "À surveiller" quand son processeur dépasse 80\u00a0% ou qu\'il lui reste moins de 2 Go de mémoire, et "Critique" au-delà de 95\u00a0% ou sous 1 Go.'
    }
  }
})

const router = useRouter()
const toast = useToast()
const backendsStore = useTerminalBackendsStore()
const organizationsStore = useOrganizationsStore()

const measures: Record<string, BackendMeasures> = reactive({})
const unmeasured: Record<string, boolean> = reactive({})
const expanded = ref<string | null>(null)
const orgFilter = ref<'all' | 'chosen' | 'byDefault'>('all')
const settingDefault = ref(false)

// ponytail: one metrics call per connected backend, as tt-backend has no bulk
// metrics endpoint; a handful of backends keeps this cheap.
async function measureBackends() {
  await Promise.allSettled(backendsStore.backends.filter(b => b.connected).map(async (backend) => {
    try {
      const response = await axios.get('/terminals/metrics', { params: { backend: backend.id, nocache: '1' } })
      measures[backend.id] = response.data
      unmeasured[backend.id] = false
    } catch {
      unmeasured[backend.id] = true
    }
  }))
}

const { refreshedAt, failed, refreshing, refresh } = useLiveRefresh(async () => {
  await backendsStore.fetchBackends()
  await measureBackends()
}, 30_000)

// The organisations change rarely: read on arrival and on "Actualiser", not every 30 s.
organizationsStore.loadOrganizations().catch(() => {})

async function refreshAll() {
  await Promise.all([refresh(), organizationsStore.loadOrganizations().catch(() => {})])
}

// The same rule as the board's sentence under the table.
function stateOf(backendId: string, connected: boolean): { key: string, tone: 'success' | 'warning' | 'danger' | 'muted' } {
  if (!connected) return { key: 'offline', tone: 'muted' }
  const m = measures[backendId]
  if (unmeasured[backendId] || !m) return { key: 'unmeasured', tone: 'warning' }
  if (m.ram_available_gb < 1 || m.cpu_percent > 95) return { key: 'critical', tone: 'danger' }
  if (m.ram_available_gb < 2 || m.cpu_percent > 80) return { key: 'warning', tone: 'warning' }
  return { key: 'healthy', tone: 'success' }
}

// An organisation with chosen backends uses those; any other one gets the
// platform default (the rule ocf-core applies when it starts a machine).
const servedOrgs = computed(() => {
  const map: Record<string, ServedOrg[]> = {}
  for (const backend of backendsStore.backends) map[backend.id] = []
  const platformDefault = backendsStore.defaultBackend?.id
  for (const org of organizationsStore.organizations as Organization[]) {
    const chosen = org.allowed_backends ?? []
    if (chosen.length) {
      for (const id of chosen) map[id]?.push({ org, chosen: true })
    } else if (platformDefault) {
      map[platformDefault]?.push({ org, chosen: false })
    }
  }
  return map
})

const rows = computed(() => backendsStore.backends.map((backend) => {
  const state = stateOf(backend.id, backend.connected)
  return {
    backend,
    state: t(`backendsPage.state.${state.key}`),
    tone: state.tone,
    metrics: backend.connected && !unmeasured[backend.id] ? measures[backend.id] : undefined,
    orgs: servedOrgs.value[backend.id] ?? []
  }
}))

const intro = computed(() => {
  const total = backendsStore.backends.length
  if (!total) return t('backendsPage.introNone')
  return t('backendsPage.intro', { online: backendsStore.backends.filter(b => b.connected).length, total })
})

function orgFilterOptions(orgs: ServedOrg[]) {
  const chosen = orgs.filter(o => o.chosen).length
  return [
    { value: 'all', label: t('backendsPage.filter.all'), count: orgs.length },
    { value: 'chosen', label: t('backendsPage.filter.chosen'), count: chosen },
    { value: 'byDefault', label: t('backendsPage.filter.byDefault'), count: orgs.length - chosen }
  ]
}

function shownOrgs(orgs: ServedOrg[]) {
  if (orgFilter.value === 'all') return orgs
  return orgs.filter(o => o.chosen === (orgFilter.value === 'chosen'))
}

function formatGb(gb: number) {
  return `${gb.toLocaleString(locale.value, { maximumFractionDigits: 1 })} ${locale.value === 'fr' ? 'Go' : 'GB'}`
}

async function setAsDefault(backendId: string) {
  const name = backendsStore.backends.find(b => b.id === backendId)?.name || backendId
  settingDefault.value = true
  try {
    await backendsStore.setSystemDefault(backendId)
    await backendsStore.fetchBackends()
    toast.success(t('backendsPage.setDefaultDone', { name }))
  } catch {
    toast.error(t('backendsPage.setDefaultFailed'))
  } finally {
    settingDefault.value = false
  }
}

function openInInfrastructure(backendId: string) {
  router.push({ name: 'AdminInfrastructure', query: { backend: backendId } })
}

/** A usage bar and its percentage, coloured by the same thresholds as the state. */
const UsageBar: FunctionalComponent<{ percent?: number }> = ({ percent }) => {
  if (percent === undefined) return h('span', { class: 'labinux-backends-none' }, '—')
  const variant = percent > 95 ? 'danger' : percent > 80 ? 'warning' : 'success'
  return h('span', { class: 'labinux-backends-usage' }, [
    h(ProgressBar, { value: percent, variant, 'aria-hidden': 'true' }),
    h('span', `${Math.round(percent)}\u00a0%`)
  ])
}
UsageBar.props = ['percent']
</script>

<style scoped>
.labinux-backends-panel {
  padding-bottom: 8px;
}

.labinux-backends-table {
  min-width: 900px;
}

.labinux-backends-table .is-number {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.labinux-backends-table tr.is-offline > td {
  opacity: 0.7;
}

.labinux-backends-name code {
  color: var(--color-text-primary);
  font-size: var(--font-size-control);
}

.labinux-backends-table th {
  white-space: nowrap;
}

.labinux-backends-name {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm);
}

.labinux-backends-usage {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-variant-numeric: tabular-nums;
}

.labinux-backends-usage :deep(.progress) {
  flex: 0 0 96px;
}

.labinux-backends-none {
  color: var(--color-text-muted);
}

.labinux-backends-orgs-toggle {
  min-height: 40px;
  margin: -8px 0 -8px -8px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--border-radius-md);
  background: none;
  color: var(--color-link);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.labinux-backends-orgs-toggle:hover {
  background: var(--color-bg-tertiary);
}

.labinux-backends-actions {
  text-align: right;
}

.labinux-backends-orgs-row > td {
  padding: 12px 0 16px;
}

.labinux-backends-orgs {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-secondary);
}

.labinux-backends-orgs ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 6px 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.labinux-backends-orgs p {
  margin: 0;
  color: var(--color-text-muted);
}

.labinux-backends-org-name {
  color: var(--color-text-primary);
}

.labinux-backends-org-how {
  color: var(--color-text-muted);
}

.labinux-backends-rule {
  margin: 0;
  padding: 6px 0 10px;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-backends-notice {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin: 0;
  padding: 12px 14px;
  border: var(--border-width-thin) solid var(--color-danger-border);
  border-radius: var(--border-radius-lg);
  background: var(--color-danger-bg);
  color: var(--color-danger-text);
}

.labinux-backends-empty p,
.labinux-backends-loading {
  margin: 0;
  color: var(--color-text-muted);
  text-align: center;
}

.labinux-backends-empty p {
  padding: 32px 0;
}
</style>
