<template>
  <div class="organization-detail-page">
    <!-- Loading State (Initial Load Only) -->
    <div v-if="isInitialLoading" class="loading-container">
      <div class="spinner">
        <i class="fas fa-spinner fa-spin fa-3x"></i>
      </div>
      <p>{{ t('organizations.loading') }}</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="error-container">
      <i class="fas fa-exclamation-circle fa-3x"></i>
      <p>{{ error }}</p>
      <button class="btn btn-primary" @click="loadOrganization(true)">
        <i class="fas fa-redo"></i>
        {{ t('organizations.retry') }}
      </button>
    </div>

    <!-- Not Found State -->
    <div v-else-if="!isInitialLoading && !organization" class="error-container">
      <i class="fas fa-exclamation-circle fa-3x"></i>
      <p>{{ t('organizations.notFound') }}</p>
      <button class="btn btn-primary" @click="goBack">
        <i class="fas fa-arrow-left"></i>
        {{ t('organizations.back') }}
      </button>
    </div>

    <!-- Organization Content -->
    <div v-else-if="organization" class="organization-content">
      <!-- Header -->
      <div class="organization-header">
        <div class="header-content">
          <div class="organization-icon-large">
            <i :class="organization.is_personal ? 'fas fa-user' : 'fas fa-building'"></i>
          </div>
          <div class="organization-info">
            <div class="title-row">
              <h1>
                {{ organizationName(organization) }}
                <i v-if="isRefreshing" class="fas fa-spinner fa-spin refresh-spinner" title="Refreshing..."></i>
              </h1>
              <span v-if="organization.is_personal" class="badge badge-info">
                <i class="fas fa-user"></i>
                {{ t('organizations.personal') }}
              </span>
            </div>
            <p v-if="organization.description" class="description">{{ organizationDescription(organization) }}</p>
            <div class="quick-stats">
              <span class="stat">
                <i class="fas fa-users"></i>
                {{ organization.member_count || 0 }} {{ t('organizations.members') }}
              </span>
              <span class="stat">
                <i class="fas fa-layer-group"></i>
                {{ organization.group_count || 0 }} {{ t('organizations.groups') }}
              </span>
            </div>
          </div>
        </div>
        <div class="header-actions">
          <button
            v-if="canManage"
            class="btn btn-primary"
            @click="goToBulkImport"
          >
            <i class="fas fa-file-import"></i>
            {{ t('organizations.bulkImport') }}
            <AdminBadge v-if="isAdminGranted" icon-only />
          </button>
          <button
            v-if="canManage"
            class="btn btn-outline-primary"
            @click="openEditModal"
          >
            <i class="fas fa-edit"></i>
            {{ t('organizations.edit') }}
            <AdminBadge v-if="isAdminGranted" icon-only />
          </button>
          <button class="btn btn-outline-secondary" @click="goBack">
            <i class="fas fa-arrow-left"></i>
            {{ t('organizations.back') }}
          </button>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs-container">
        <div
          ref="tablist"
          class="tabs-header"
          role="tablist"
          :aria-label="t('organizations.tabsLabel')"
          @keydown="onKeydown"
        >
          <button
            v-for="tab in visibleTabs"
            :key="tab.id"
            v-bind="tabProps(tab.id)"
            :class="['tab', { active: activeTab === tab.id }]"
            @click="changeTab(tab.id)"
          >
            <i :class="tab.icon"></i>
            {{ t(tab.labelKey) }}
            <AdminBadge v-if="(tab.managerOnly || tab.authorOnly) && isAdminGranted" icon-only />
          </button>
        </div>

        <div class="tabs-content">
          <!-- Overview Tab -->
          <div v-if="activeTab === 'overview'" class="tab-panel" v-bind="panelProps('overview')">
            <OrganizationOverviewTab :organization="organization" />
          </div>

          <!-- Members Tab -->
          <div v-if="activeTab === 'members'" class="tab-panel" v-bind="panelProps('members')">
            <OrganizationMembersManager
              :organization-id="organizationId"
              :can-manage="canManage"
              :is-owner="isOwner"
              :max-members="organization?.max_members || 100"
            />
          </div>

          <!-- Groups Tab -->
          <div v-if="activeTab === 'groups' && canRunClassroomsHere" class="tab-panel" v-bind="panelProps('groups')">
            <OrganizationGroupsManager
              :organization-id="organizationId"
              :can-manage="canManage"
              :max-groups="organization?.max_groups || 20"
            />
          </div>

          <!-- Scenarios Tab -->
          <div v-if="activeTab === 'scenarios' && canAuthorScenarios" class="tab-panel" v-bind="panelProps('scenarios')">
            <OrganizationScenariosTab :organization-id="organizationId" />
          </div>

          <!-- Student Sessions Tab -->
          <div v-if="activeTab === 'student-sessions' && canManage" class="tab-panel" v-bind="panelProps('student-sessions')">
            <OrganizationStudentSessionsTab :organization-id="organizationId" />
          </div>

          <!-- Qualiopi Tab -->
          <div v-if="activeTab === 'qualiopi' && canManage && canRunClassroomsHere" class="tab-panel" v-bind="panelProps('qualiopi')">
            <OrganizationQualiopiTab :organization-id="organizationId" />
          </div>

          <!-- Subscription Tab -->
          <div v-if="activeTab === 'subscription'" class="tab-panel" v-bind="panelProps('subscription')">
            <OrganizationSubscriptionManager
              :organization-id="organizationId"
              :can-manage="canManage"
            />
          </div>

          <!-- Settings Tab -->
          <div v-if="activeTab === 'settings' && canManage" class="tab-panel" v-bind="panelProps('settings')">
            <OrganizationSettingsTab
              :organization="organization"
              :organization-id="organizationId"
              :is-owner="isOwner"
              :can-delete="canDelete"
              @deleted="onOrganizationDeleted"
              @converted="onOrganizationConverted"
              @updated="loadOrganization(false)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Edit Modal -->
    <OrganizationModal
      :is-open="isEditModalOpen"
      :organization="organization"
      :is-submitting="isSubmitting"
      :error="modalError"
      @close="closeEditModal"
      @submit="handleEdit"
    />

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  OrganizationModal,
  OrganizationMembersManager,
  OrganizationGroupsManager,
  OrganizationSubscriptionManager,
  OrganizationOverviewTab,
  OrganizationSettingsTab
} from '../Organizations'
import OrganizationScenariosTab from '../Organizations/OrganizationScenariosTab.vue'
import OrganizationStudentSessionsTab from '../Organizations/OrganizationStudentSessionsTab.vue'
import OrganizationQualiopiTab from '../Organizations/OrganizationQualiopiTab.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import { useOrganizationsStore } from '../../stores/organizations'
import { usePermissionsStore } from '../../stores/permissions'
import { useUserMembershipsStore } from '../../stores/userMemberships'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { useTranslations } from '../../composables/useTranslations'
import { useTabList } from '../../composables/useTabList'
import type { Organization, UpdateOrganizationRequest } from '../../types'
import { organizationDescription, organizationName } from '../../utils/organizationName'

const route = useRoute()
const router = useRouter()
const organizationsStore = useOrganizationsStore()
const permissionsStore = usePermissionsStore()
const membershipsStore = useUserMembershipsStore()
const { isAdmin } = useAdminViewMode()

const isInitialLoading = ref(true) // Initial page load
const isRefreshing = ref(false) // Refreshing data (don't show full screen loader)
const error = ref('')
const organization = ref<Organization | null>(null) // Store loaded organization locally
type OrganizationTab =
  | 'overview'
  | 'members'
  | 'groups'
  | 'scenarios'
  | 'student-sessions'
  | 'qualiopi'
  | 'subscription'
  | 'settings'
const activeTab = ref<OrganizationTab>((route.query.tab as OrganizationTab) || 'overview')
const isEditModalOpen = ref(false)
const isSubmitting = ref(false)
const modalError = ref('')

const { t } = useTranslations({
  en: {
    organizations: {
      loading: 'Loading organization...',
      retry: 'Retry',
      personal: 'Personal',
      business: 'Business',
      members: 'Members',
      groups: 'Groups',
      bulkImport: 'Bulk Import',
      edit: 'Edit',
      back: 'Back',
      tabsLabel: 'Organization sections',
      overview: 'Overview',
      subscription: 'Subscription',
      scenarios: 'Labs',
      studentSessions: 'Learner Sessions',
      qualiopi: 'Qualiopi',
      settings: 'Settings',
      notFound: 'Organization not found',
    }
  },
  fr: {
    organizations: {
      loading: 'Chargement de l\'organisation...',
      retry: 'Réessayer',
      personal: 'Personnel',
      business: 'Entreprise',
      members: 'Membres',
      groups: 'Groupes',
      bulkImport: 'Importation groupée',
      edit: 'Modifier',
      back: 'Retour',
      tabsLabel: 'Sections de l\'organisation',
      overview: 'Aperçu',
      subscription: 'Abonnement',
      scenarios: 'Labs',
      studentSessions: 'Sessions des apprenants',
      qualiopi: 'Qualiopi',
      settings: 'Paramètres',
      notFound: 'Organisation introuvable',
    }
  }
})

const organizationId = computed(() => route.params.id as string)
const canManage = computed(() => permissionsStore.canManageOrganization(organizationId.value))
// Teachers author the org's scenarios without administering the org (ocf-core
// opens scenario authoring at teacher).
const canAuthorScenarios = computed(() => canManage.value || membershipsStore.canAuthorInOrg(organizationId.value))
const isOwner = computed(() => permissionsStore.isOrganizationOwner(organizationId.value))
const canDelete = computed(() => permissionsStore.canDeleteOrganization(organizationId.value))
const isAdminGranted = computed(() => isAdmin.value && !isOwner.value)

// "May this user run classes in THIS organization?" — the backend's verdict for
// the organization on screen, which is not necessarily the one in context. The
// sidebar reads the same verdict for the context organization
// (useClassroomEntitlement); the Groups tab must not open a door the sidebar
// locks. False until the backend has answered: absent is not yes.
const canRunClassroomsHere = ref(false)

// The bar in DOM order. `managerOnly` (and `authorOnly`, teacher up) both gates
// the tab and drives the admin badge, so the two can never disagree about which
// tabs are privileged; `needsClassrooms` gates on the verdict above the same way.
const allTabs: { id: OrganizationTab; icon: string; labelKey: string; managerOnly: boolean; authorOnly?: boolean; needsClassrooms?: boolean }[] = [
  { id: 'overview', icon: 'fas fa-info-circle', labelKey: 'organizations.overview', managerOnly: false },
  { id: 'members', icon: 'fas fa-users', labelKey: 'organizations.members', managerOnly: false },
  { id: 'groups', icon: 'fas fa-layer-group', labelKey: 'organizations.groups', managerOnly: false, needsClassrooms: true },
  { id: 'scenarios', icon: 'fas fa-flask', labelKey: 'organizations.scenarios', managerOnly: false, authorOnly: true },
  { id: 'student-sessions', icon: 'fas fa-desktop', labelKey: 'organizations.studentSessions', managerOnly: true },
  { id: 'qualiopi', icon: 'fas fa-clipboard-check', labelKey: 'organizations.qualiopi', managerOnly: true, needsClassrooms: true },
  { id: 'subscription', icon: 'fas fa-credit-card', labelKey: 'organizations.subscription', managerOnly: false },
  { id: 'settings', icon: 'fas fa-cog', labelKey: 'organizations.settings', managerOnly: true }
]

const visibleTabs = computed(() => allTabs.filter(tab =>
  (!tab.managerOnly || canManage.value) && (!tab.authorOnly || canAuthorScenarios.value) &&
  (!tab.needsClassrooms || canRunClassroomsHere.value)
))

// A URL may name a tab this user does not get (a bookmark, a link from a
// colleague who does). Fall back to the overview rather than showing a selected
// tab that is not in the bar.
watch(visibleTabs, tabs => {
  if (!tabs.some(tab => tab.id === activeTab.value)) {
    activeTab.value = 'overview'
  }
}, { immediate: true })

const { tabProps, panelProps, onKeydown } = useTabList(activeTab, 'org')

onMounted(async () => {
  await Promise.all([
    loadOrganization(true), // Initial load
    membershipsStore.loadMemberships(),
    permissionsStore.classroomVerdictFor(organizationId.value)
      .then(allowed => { canRunClassroomsHere.value = allowed })
      .catch(() => { canRunClassroomsHere.value = false })
  ])
})

const loadOrganization = async (isInitial = false) => {
  if (isInitial) {
    isInitialLoading.value = true
  } else {
    isRefreshing.value = true
  }
  error.value = ''
  try {
    const result = await organizationsStore.loadOrganization(organizationId.value, 'members,groups')
    organization.value = result
  } catch (err: any) {
    error.value = err.response?.data?.error_message || err.message || 'Failed to load organization'
  } finally {
    if (isInitial) {
      isInitialLoading.value = false
    } else {
      isRefreshing.value = false
    }
  }
}

const openEditModal = () => {
  modalError.value = ''
  isEditModalOpen.value = true
}

const closeEditModal = () => {
  isEditModalOpen.value = false
  modalError.value = ''
}

const handleEdit = async (data: UpdateOrganizationRequest) => {
  isSubmitting.value = true
  modalError.value = ''

  try {
    const updated = await organizationsStore.updateOrganization(organizationId.value, data)
    organization.value = updated || organization.value // Update local ref
    closeEditModal()
    await loadOrganization(false) // Reload to get fresh data (refresh, not initial load)
  } catch (err: any) {
    modalError.value = err.response?.data?.error_message || err.message || 'An error occurred'
  } finally {
    isSubmitting.value = false
  }
}

const goBack = () => {
  router.push({ name: 'Organizations' })
}

const goToBulkImport = () => {
  router.push({ name: 'BulkImport', params: { id: organizationId.value } })
}

const onOrganizationDeleted = () => {
  router.push({ name: 'Organizations' })
}

const onOrganizationConverted = () => {
  loadOrganization(false)
}

const changeTab = (tab: OrganizationTab) => {
  activeTab.value = tab
  // Optionally update URL for bookmarking, but without navigation
  if (history.replaceState) {
    const url = new URL(window.location.href)
    url.searchParams.set('tab', tab)
    history.replaceState({}, '', url)
  }
}
</script>

<style scoped>
.organization-detail-page {
  min-height: 100vh;
  background: var(--color-bg-secondary);
}

.loading-container,
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  text-align: center;
}

.loading-container .spinner {
  color: var(--color-primary);
  margin-bottom: 1rem;
}

.error-container {
  color: var(--color-danger);
}

.error-container i {
  margin-bottom: 1rem;
}

.organization-content {
  padding: 2rem;
}

.organization-header {
  background: var(--color-bg-primary);
  border-radius: 12px;
  padding: 2rem;
  margin-bottom: 2rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.header-content {
  display: flex;
  gap: 1.5rem;
  flex: 1;
}

.organization-icon-large {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-primary-light);
  color: var(--color-primary);
  border-radius: 12px;
  font-size: 2.5rem;
}

.organization-info {
  flex: 1;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.title-row h1 {
  margin: 0;
  font-size: 2rem;
  font-weight: 700;
  color: var(--color-text-primary);
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.refresh-spinner {
  font-size: 1.25rem;
  color: var(--color-primary);
  opacity: 0.7;
}

.badge {
  padding: 0.5rem 1rem;
  border-radius: 12px;
  font-size: 0.875rem;
  font-weight: 500;
}

.badge-info {
  background: var(--color-info-light);
  color: var(--color-info);
}

.description {
  margin: 0 0 1rem 0;
  font-size: 1rem;
  color: var(--color-text-secondary);
}

.quick-stats {
  display: flex;
  gap: 2rem;
}

.stat {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-text-secondary);
}

.stat i {
  color: var(--color-primary);
}

.header-actions {
  display: flex;
  gap: 0.75rem;
}

.tabs-container {
  background: var(--color-bg-primary);
  border-radius: 12px;
  overflow: hidden;
}

.tabs-header {
  display: flex;
  border-bottom: 2px solid var(--color-border);
}

.tab {
  flex: 1;
  padding: 1.25rem 1.5rem;
  background: none;
  border: none;
  cursor: pointer;
  font-weight: 500;
  color: var(--color-text-secondary);
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-bottom: 3px solid transparent;
}

.tab:hover {
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.tab:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

.tab.active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
}

.tabs-content {
  padding: 2rem;
}

.tab-panel {
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.btn {
  padding: 0.75rem 1.5rem;
  border-radius: 6px;
  font-weight: 500;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.btn-primary {
  background: var(--color-primary);
  color: var(--color-white);
}

.btn-primary:hover {
  background: var(--color-primary);
  color: var(--color-white);
  filter: brightness(0.9);
}

.btn-outline-primary {
  background: transparent;
  color: var(--color-primary);
  border: 1px solid var(--color-primary);
}

.btn-outline-primary:hover {
  background: var(--color-primary-light);
}

.btn-outline-secondary {
  background: transparent;
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
}

.btn-outline-secondary:hover {
  background: var(--color-bg-secondary);
}
</style>
