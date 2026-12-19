<!-- Organisations (board 460, Organizations): the generic list of #449, teams
     first (decision 9), one row menu per organisation (decision 4). -->
<template>
  <PageFrame>
    <PageHeader :title="t('adminOrgs.pageTitle')" :intro="intro" />

    <EntityTable
      :columns="columns"
      :rows="typeFilteredOrganizations"
      :loading="loading"
      :error="error"
      searchable
      :search-filter="searchFilter"
      :search-placeholder="t('adminOrgs.searchPlaceholder')"
      :initial-sort="{ key: 'display_name', dir: 'asc' }"
      :page-size="50"
      :range-label="(from, to, total) => t('adminOrgs.range', { from, to, total })"
      pager-testid="orgs"
      :empty-text="t('adminOrgs.noOrgs')"
      :label="t('adminOrgs.pageTitle')"
      lead
    >
      <template #toolbar-extra>
        <FilterChips v-model="typeFilter" :options="typeOptions" :label="t('adminOrgs.typeLabel')" />
      </template>

      <template #cell-display_name="{ row }">
        <router-link :to="`/organizations/${row.id}`" class="labinux-admin-org-name">{{ row.display_name }}</router-link>
        <code>{{ row.name }}</code>
      </template>

      <template #cell-type="{ row }">
        {{ row.organization_type === 'personal' ? t('adminOrgs.personal') : t('adminOrgs.team') }}
      </template>

      <template #cell-member_count="{ row }">{{ countOf(row.member_count, row.max_members) }}</template>
      <template #cell-group_count="{ row }">{{ countOf(row.group_count, row.max_groups) }}</template>

      <template #cell-plan="{ row }">
        <template v-if="getPlanDisplay(row.id)">
          <span class="labinux-admin-org-plan" data-testid="org-plan">{{ getPlanDisplay(row.id)!.name }}</span>
          <span class="labinux-admin-org-muted">{{ getPlanDisplay(row.id)!.price }}</span>
        </template>
        <span v-else class="labinux-admin-org-muted">{{ t('adminOrgs.noPlan') }}</span>
      </template>

      <template #cell-backends="{ row }">
        {{ orgConfigs[row.id]?.allowed_backends?.length ? orgConfigs[row.id].allowed_backends.map(getBackendName).join(', ') : t('adminOrgs.platformDefault') }}
      </template>

      <template #row-actions="{ row }">
        <DropdownMenu class="labinux-menu is-wide">
          <template #trigger="{ open }">
            <button
              type="button"
              class="labinux-icon-btn"
              aria-haspopup="menu"
              :aria-expanded="open"
              :aria-label="t('adminOrgs.moreActions', { name: row.display_name })"
              data-testid="org-row-menu"
            >
              <MoreVertical :size="20" aria-hidden="true" />
            </button>
          </template>
          <router-link :to="`/organizations/${row.id}`" role="menuitem" class="labinux-menu-item">{{ t('adminOrgs.open') }}</router-link>
          <router-link :to="`/organizations/${row.id}/import`" role="menuitem" class="labinux-menu-item">{{ t('adminOrgs.import') }}</router-link>
          <button type="button" role="menuitem" class="labinux-menu-item" @click="openBackendModal(row)">{{ t('adminOrgs.setBackends') }}</button>
          <button type="button" role="menuitem" class="labinux-menu-item" @click="openPlanModal(row)">{{ t('adminOrgs.changePlan') }}</button>
        </DropdownMenu>
      </template>
    </EntityTable>

    <BaseModal
      :visible="showBackendModal"
      :title="t('adminOrgs.backendsTitle', { name: editingOrg?.display_name || '' })"
      size="medium"
      :is-loading="savingBackendConfig"
      @close="closeBackendModal"
    >
      <div class="labinux-form">
        <fieldset class="labinux-check-group">
          <legend>{{ t('adminOrgs.allowedBackendsLabel') }}</legend>
          <label v-for="backend in backendsStore.backends" :key="backend.id" class="labinux-check">
            <input type="checkbox" :value="backend.id" :checked="editAllowedBackends.includes(backend.id)" @change="toggleBackend(backend.id)" />
            <code>{{ backend.name || backend.id }}</code>
            <StateLabel :tone="backend.connected ? 'success' : 'muted'">
              {{ backend.connected ? t('adminOrgs.online') : t('adminOrgs.offline') }}
            </StateLabel>
          </label>
          <span class="labinux-field-help">{{ t('adminOrgs.allowedBackendsHint') }}</span>
        </fieldset>
        <div class="labinux-field">
          <label for="admin-org-default-backend" class="labinux-field-label">{{ t('adminOrgs.defaultBackendLabel') }}</label>
          <select id="admin-org-default-backend" v-model="editDefaultBackend" class="labinux-input" :disabled="editAllowedBackends.length === 0">
            <option value="">{{ t('adminOrgs.platformDefault') }}</option>
            <option v-for="backend in availableDefaultBackends" :key="backend.id" :value="backend.id">{{ backend.name || backend.id }}</option>
          </select>
        </div>
        <div class="labinux-field">
          <label for="admin-org-disk-quota" class="labinux-field-label">{{ t('adminOrgs.diskQuotaLabel') }}</label>
          <input id="admin-org-disk-quota" v-model="editDiskQuotaGB" type="number" min="0" step="1" class="labinux-input labinux-admin-org-quota" aria-describedby="admin-org-disk-quota-help" />
          <span id="admin-org-disk-quota-help" class="labinux-field-help">{{ t('adminOrgs.diskQuotaHint') }}</span>
        </div>
        <label class="labinux-check labinux-admin-org-incus">
          <input v-model="editIncusUIEnabled" type="checkbox" />
          <span>
            <strong>{{ t('adminOrgs.incusUIEnabledLabel') }}</strong>
            <span class="labinux-field-help">{{ t('adminOrgs.incusUIEnabledHint') }}</span>
          </span>
        </label>
        <p v-if="backendConfigError" class="labinux-notice labinux-notice--danger" role="alert">
          <CircleAlert :size="18" aria-hidden="true" />{{ backendConfigError }}
        </p>
      </div>
      <template #footer>
        <button type="button" class="labinux-btn" :disabled="savingBackendConfig" @click="closeBackendModal">{{ t('adminOrgs.cancel') }}</button>
        <button type="button" class="labinux-btn is-primary" :disabled="savingBackendConfig" data-testid="org-backends-save" @click="saveBackendConfig">
          {{ t('adminOrgs.save') }}
        </button>
      </template>
    </BaseModal>

    <AdminOrgPlanModal
      :visible="showPlanModal"
      :organization-id="planModalOrgId"
      :organization-name="planModalOrgName"
      :current-plan-id="planModalCurrentPlanId"
      :current-subscription="planModalCurrentSub"
      @close="closePlanModal"
      @assigned="onPlanAssigned"
    />
  </PageFrame>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import axios from 'axios'
import { useOrganizationsStore } from '../../../stores/organizations'
import { useTerminalBackendsStore } from '../../../stores/terminalBackends'
import { useSubscriptionPlansStore } from '../../../stores/subscriptionPlans'
import { useTranslations } from '../../../composables/useTranslations'
import { CircleAlert, MoreVertical } from 'lucide-vue-next'
import EntityTable from '../../Generic/EntityTable.vue'
import BaseModal from '../../Modals/BaseModal.vue'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'
import FilterChips from '../../Common/FilterChips.vue'
import DropdownMenu from '../../Common/DropdownMenu.vue'
import StateLabel from '../../Common/StateLabel.vue'
import AdminOrgPlanModal from '../../Modals/AdminOrgPlanModal.vue'
import type { TableColumn } from '../../../utils/tableColumns'
import type { Organization, OrganizationSubscription } from '../../../types'
import { usePlanFormatters } from '../../../composables/usePlanFormatters'

const organizationsStore = useOrganizationsStore()
const backendsStore = useTerminalBackendsStore()
const plansStore = useSubscriptionPlansStore()
const { formatBillingInterval } = usePlanFormatters()

const { t } = useTranslations({
  en: {
    adminOrgs: {
      pageTitle: 'Organizations',
      intro: 'The platform has {total} organizations: {teams} teams and {personal} personal spaces.',
      searchPlaceholder: 'Search by name',
      typeLabel: 'Type',
      filterTeams: 'Teams',
      filterPersonal: 'Personal spaces',
      filterAll: 'All',
      team: 'Team',
      personal: 'Personal space',
      noOrgs: 'No organization to show.',
      loadError: 'Labinux could not load the organizations.',
      range: 'Organizations {from} to {to} of {total}',
      colOrganization: 'Organization',
      colType: 'Type',
      colMembers: 'Members',
      colClasses: 'Classes',
      colPlan: 'Plan',
      colBackends: 'Backends',
      noLimit: 'no limit',
      noPlan: 'No plan',
      platformDefault: 'Platform default',
      moreActions: 'More actions on {name}',
      open: 'Open the organization',
      import: 'Import a file',
      setBackends: 'Set the backends',
      changePlan: 'Change the plan',
      backendsTitle: 'Backends of {name}',
      allowedBackendsLabel: 'Allowed backends',
      allowedBackendsHint: 'With no backend ticked, the organization uses the platform\'s default backend.',
      online: 'Connected',
      offline: 'Offline',
      defaultBackendLabel: 'Default backend',
      cancel: 'Cancel',
      save: 'Save',
      saveError: 'Labinux could not save the backends.',
      incusUIEnabledLabel: 'Open the Incus interface to the organization',
      incusUIEnabledHint: 'Its managers and its owner see the Infrastructure page of these backends.',
      diskQuotaLabel: 'Extra disk, in GB',
      diskQuotaHint: 'The organization\'s labs share this disk. 0 gives none. Leave empty to keep the platform\'s value.'
    }
  },
  fr: {
    adminOrgs: {
      pageTitle: 'Organisations',
      intro: 'La plateforme compte {total} organisations\u00a0: {teams} équipes et {personal} espaces personnels.',
      searchPlaceholder: 'Chercher par nom',
      typeLabel: 'Type',
      filterTeams: 'Équipes',
      filterPersonal: 'Espaces personnels',
      filterAll: 'Toutes',
      team: 'Équipe',
      personal: 'Espace personnel',
      noOrgs: 'Aucune organisation à afficher.',
      loadError: 'Labinux n\'a pas pu charger les organisations.',
      range: 'Organisations {from} à {to} sur {total}',
      colOrganization: 'Organisation',
      colType: 'Type',
      colMembers: 'Membres',
      colClasses: 'Classes',
      colPlan: 'Plan',
      colBackends: 'Backends',
      noLimit: 'sans limite',
      noPlan: 'Aucun plan',
      platformDefault: 'Défaut de la plateforme',
      moreActions: 'Autres actions sur {name}',
      open: 'Ouvrir l\'organisation',
      import: 'Importer un fichier',
      setBackends: 'Régler les backends',
      changePlan: 'Changer de plan',
      backendsTitle: 'Backends de {name}',
      allowedBackendsLabel: 'Backends autorisés',
      allowedBackendsHint: 'Sans backend coché, l\'organisation utilise le backend par défaut de la plateforme.',
      online: 'Connecté',
      offline: 'Hors ligne',
      defaultBackendLabel: 'Backend par défaut',
      cancel: 'Annuler',
      save: 'Enregistrer',
      saveError: 'Labinux n\'a pas pu enregistrer les backends.',
      incusUIEnabledLabel: 'Ouvrir l\'interface Incus à l\'organisation',
      incusUIEnabledHint: 'Ses responsables et son propriétaire voient la page Infrastructure de ces backends.',
      diskQuotaLabel: 'Disque supplémentaire, en Go',
      diskQuotaHint: 'Les labs de l\'organisation se partagent ce disque. 0 n\'en donne aucun. Laissez vide pour garder la valeur de la plateforme.'
    }
  }
})

// State
const loading = ref(false)
const error = ref('')
// Decision 9: the teams first.
const typeFilter = ref<'team' | 'personal' | 'all'>('team')

// Per-org data
const orgConfigs: Record<string, { allowed_backends: string[]; default_backend: string }> = reactive({})
const orgSubscriptions: Record<string, OrganizationSubscription> = reactive({})

// Backend modal state
const showBackendModal = ref(false)
const editingOrg = ref<Organization | null>(null)
const editAllowedBackends = ref<string[]>([])
const editDefaultBackend = ref('')
const editIncusUIEnabled = ref(false)
// '' is the platform default, which ocf-core sets back when sent -1.
const editDiskQuotaGB = ref<number | ''>('')
const PLATFORM_DEFAULT_DISK_QUOTA = -1
const savingBackendConfig = ref(false)
const backendConfigError = ref('')

// Plan modal state
const showPlanModal = ref(false)
const planModalOrgId = ref('')
const planModalOrgName = ref('')
const planModalCurrentPlanId = ref<string | undefined>(undefined)
const planModalCurrentSub = ref<OrganizationSubscription | undefined>(undefined)

// Table configuration. Search and sort are handled by EntityTable; the page only
// applies the organization-type filter (a page-level domain concern) to the rows.
const columns = computed<TableColumn<Organization>[]>(() => [
  { key: 'display_name', label: t('adminOrgs.colOrganization'), sortable: true },
  { key: 'type', label: t('adminOrgs.colType'), sortable: true, sortValue: (o) => o.organization_type ?? '' },
  {
    key: 'member_count',
    label: t('adminOrgs.colMembers'),
    sortable: true,
    sortValue: (o) => o.member_count ?? 0,
    numeric: true
  },
  {
    key: 'group_count',
    label: t('adminOrgs.colClasses'),
    numeric: true
  },
  { key: 'plan', label: t('adminOrgs.colPlan') },
  { key: 'backends', label: t('adminOrgs.colBackends') }
])

const typeCount = (type: 'team' | 'personal') =>
  organizationsStore.organizations.filter(org => org.organization_type === type).length

const typeOptions = computed(() => [
  { value: 'team', label: t('adminOrgs.filterTeams'), count: typeCount('team') },
  { value: 'personal', label: t('adminOrgs.filterPersonal'), count: typeCount('personal') },
  { value: 'all', label: t('adminOrgs.filterAll'), count: organizationsStore.organizations.length }
])

const intro = computed(() => t('adminOrgs.intro', {
  total: organizationsStore.organizations.length,
  teams: typeCount('team'),
  personal: typeCount('personal')
}))

// "14 / 50"; a maximum of 0 or none means no limit.
function countOf(count: number | undefined, max: number | undefined): string {
  return `${count ?? 0} / ${max ? max : t('adminOrgs.noLimit')}`
}

const typeFilteredOrganizations = computed(() => {
  if (typeFilter.value === 'all') return organizationsStore.organizations
  return organizationsStore.organizations.filter(org => org.organization_type === typeFilter.value)
})

function searchFilter(org: Organization, query: string): boolean {
  const q = query.toLowerCase()
  return !!org.display_name?.toLowerCase().includes(q) || !!org.name?.toLowerCase().includes(q)
}

const availableDefaultBackends = computed(() => {
  if (editAllowedBackends.value.length === 0) return []
  return backendsStore.backends.filter(b => editAllowedBackends.value.includes(b.id))
})

// Helpers
function getBackendName(backendId: string): string {
  const backend = backendsStore.backends.find(b => b.id === backendId)
  return backend?.name || backendId
}

function getPlanDisplay(orgId: string): { name: string; price: string } | null {
  const sub = orgSubscriptions[orgId]
  if (!sub) return null

  // Use embedded plan from bulk response if available, fallback to store
  const plan = sub.subscription_plan || plansStore.entities.find((p: any) => p.id === sub.subscription_plan_id)
  if (!plan) return null

  return {
    name: plan.name,
    price: plansStore.formatPrice(plan.price_amount, plan.currency) + '/' + formatBillingInterval(plan.billing_interval)
  }
}

// Backend modal actions
function toggleBackend(backendId: string) {
  const idx = editAllowedBackends.value.indexOf(backendId)
  if (idx >= 0) {
    editAllowedBackends.value.splice(idx, 1)
    // Clear default if it was the removed backend
    if (editDefaultBackend.value === backendId) {
      editDefaultBackend.value = ''
    }
  } else {
    editAllowedBackends.value.push(backendId)
  }
}

function openBackendModal(org: Organization) {
  editingOrg.value = org
  const config = orgConfigs[org.id]
  editAllowedBackends.value = [...(config?.allowed_backends || [])]
  editDefaultBackend.value = config?.default_backend || ''
  editIncusUIEnabled.value = org.incus_ui_enabled ?? false
  editDiskQuotaGB.value = org.extra_disk_quota_gb ?? ''
  backendConfigError.value = ''
  showBackendModal.value = true
}

function closeBackendModal() {
  showBackendModal.value = false
  editingOrg.value = null
}

async function saveBackendConfig() {
  if (!editingOrg.value) return
  savingBackendConfig.value = true
  backendConfigError.value = ''
  try {
    const quotaGB = editDiskQuotaGB.value
    await axios.patch(`/organizations/${editingOrg.value.id}`, {
      incus_ui_enabled: editIncusUIEnabled.value,
      extra_disk_quota_gb: quotaGB === '' ? PLATFORM_DEFAULT_DISK_QUOTA : quotaGB
    })
    editingOrg.value.extra_disk_quota_gb = quotaGB === '' ? null : quotaGB
    await organizationsStore.updateOrganizationBackendConfig(editingOrg.value.id, {
      allowed_backends: editAllowedBackends.value,
      default_backend: editDefaultBackend.value
    })
    orgConfigs[editingOrg.value.id] = {
      allowed_backends: [...editAllowedBackends.value],
      default_backend: editDefaultBackend.value
    }
    closeBackendModal()
  } catch (err: any) {
    backendConfigError.value = err.response?.data?.error_message || err.response?.data?.message || t('adminOrgs.saveError')
  } finally {
    savingBackendConfig.value = false
  }
}

// Plan modal actions
function openPlanModal(org: Organization) {
  planModalOrgId.value = org.id
  planModalOrgName.value = org.display_name
  const sub = orgSubscriptions[org.id]
  planModalCurrentPlanId.value = sub?.subscription_plan_id || undefined
  planModalCurrentSub.value = sub || undefined
  showPlanModal.value = true
}

function closePlanModal() {
  showPlanModal.value = false
}

// Only refreshes the row: the modal shows its success message, then closes itself.
async function onPlanAssigned() {
  // Refresh subscription for this org (direct axios to avoid store state mutation)
  if (planModalOrgId.value) {
    try {
      const response = await axios.get(`/organizations/${planModalOrgId.value}/subscription`)
      const data = response.data?.data || response.data
      if (data) {
        orgSubscriptions[planModalOrgId.value] = data
      }
    } catch {
      delete orgSubscriptions[planModalOrgId.value]
    }
  }
}

// Data loading
onMounted(async () => {
  loading.value = true
  try {
    // Phase 1: Load base data in parallel. The terminal backends only name the
    // servers an organization may use: when they cannot be loaded, the list
    // still shows, as with the subscriptions below.
    await Promise.all([
      organizationsStore.loadOrganizations(),
      backendsStore.fetchBackends().catch(() => {}),
      plansStore.ensurePlansLoaded()
    ])

    // Phase 2: Read backend configs from org objects + bulk load subscriptions
    const orgs = organizationsStore.organizations

    // Backend configs: already on org objects from GET /organizations
    for (const org of orgs) {
      if (org.allowed_backends?.length || org.default_backend) {
        orgConfigs[org.id] = {
          allowed_backends: org.allowed_backends || [],
          default_backend: org.default_backend || ''
        }
      }
    }

    // Subscriptions: single bulk fetch
    try {
      const response = await axios.get('/admin/organizations/subscriptions')
      const subscriptions = response.data?.data || []
      for (const sub of subscriptions) {
        orgSubscriptions[sub.organization_id] = sub
      }
    } catch {
      // Non-critical: page works without subscription data
    }
  } catch (err) {
    error.value = t('adminOrgs.loadError')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.labinux-admin-org-name {
  display: block;
  font-weight: var(--font-weight-semibold);
}

.labinux-admin-org-plan {
  display: block;
  color: var(--color-text-primary);
}

.labinux-admin-org-muted {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

code {
  color: var(--color-text-muted);
}

.labinux-admin-org-quota {
  width: 140px;
}

.labinux-admin-org-incus {
  align-items: flex-start;
}

.labinux-admin-org-incus .labinux-field-help {
  display: block;
}
</style>
