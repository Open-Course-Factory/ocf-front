<template>
  <div :class="['organization-card', organization.is_personal ? 'card-personal' : 'card-team']">
    <div class="organization-header">
      <div :class="['organization-icon', organization.is_personal ? 'icon-personal' : 'icon-team']">
        <i :class="organization.is_personal ? 'fas fa-user' : 'fas fa-building'"></i>
      </div>
      <div class="organization-info">
        <div class="organization-title-row">
          <h4>{{ organizationName(organization) }}</h4>
          <span :class="['org-type-badge', organization.is_personal ? 'badge-personal' : 'badge-team']">
            <i :class="organization.is_personal ? 'fas fa-user' : 'fas fa-users'"></i>
            {{ organization.is_personal ? t('organizations.personal') : t('organizations.team') }}
          </span>
        </div>
        <p v-if="organization.description" class="organization-description">
          {{ organizationDescription(organization) }}
        </p>
        <div class="org-type-info">
          <i class="fas fa-info-circle"></i>
          <span>{{ organization.is_personal ? t('organizations.personalInfo') : t('organizations.teamInfo') }}</span>
        </div>
      </div>
    </div>

    <div class="organization-stats">
      <div class="stat-item">
        <i class="fas fa-users"></i>
        <div class="stat-content">
          <span class="stat-value">{{ organization.member_count || 0 }}</span>
          <span class="stat-label">{{ t('organizations.members') }}</span>
        </div>
      </div>
      <div class="stat-item">
        <i class="fas fa-layer-group"></i>
        <div class="stat-content">
          <span class="stat-value">{{ organization.group_count || 0 }}</span>
          <span class="stat-label">{{ t('organizations.groups') }}</span>
        </div>
      </div>
      <div class="stat-item">
        <i :class="getStatusIcon(hasOwnPlan)"></i>
        <div class="stat-content">
          <span class="stat-value">{{ hasOwnPlan ? t('organizations.ownPlan') : t('organizations.inheritedPlan') }}</span>
          <span class="stat-label">{{ t('organizations.subscription') }}</span>
        </div>
      </div>
    </div>

    <div class="organization-actions">
      <button
        v-if="canManage"
        class="btn btn-secondary"
        @click="$emit('bulkImport', organization.id)"
        :title="t('organizations.bulkImport')"
      >
        <i class="fas fa-file-import"></i>
        {{ t('organizations.import') }}
        <AdminBadge v-if="isAdminGranted" icon-only />
      </button>
      <button
        v-if="canManage"
        class="btn btn-primary"
        @click="$emit('manage', organization.id)"
      >
        <i class="fas fa-cog"></i>
        {{ t('organizations.manage') }}
        <AdminBadge v-if="isAdminGranted" icon-only />
      </button>
      <button
        class="btn btn-outline-primary"
        @click="$emit('view', organization.id)"
      >
        <i class="fas fa-eye"></i>
        {{ t('organizations.view') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">

import { computed } from 'vue'
import AdminBadge from '../Common/AdminBadge.vue'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useTranslations } from '../../composables/useTranslations'
import type { Organization } from '../../types'
import { organizationDescription, organizationName } from '../../utils/organizationName'

interface Props {
  organization: Organization
  canManage?: boolean
  hasOwnPlan?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  canManage: false,
  hasOwnPlan: false
})

const { isAdmin } = useAdminViewMode()
const currentUser = useCurrentUserStore()

// Badge shows only when admin is the reason we have access (not org owner/manager)
const isAdminGranted = computed(() => {
  if (!isAdmin.value) return false
  return props.organization.owner_user_id !== currentUser.userId
})

defineEmits<{
  (e: 'bulkImport', id: string): void
  (e: 'manage', id: string): void
  (e: 'view', id: string): void
}>()

const { t } = useTranslations({
  en: {
    organizations: {
      personal: 'Personal',
      team: 'Team',
      members: 'Members',
      groups: 'Groups',
      subscription: 'Plan',
      ownPlan: 'Own plan',
      inheritedPlan: 'Inherited',
      import: 'Import',
      bulkImport: 'Bulk Import Users & Groups',
      manage: 'Manage',
      view: 'View',
      personalInfo: '1 member only',
      teamInfo: 'Collaboration enabled',
    }
  },
  fr: {
    organizations: {
      personal: 'Personnel',
      team: 'Équipe',
      members: 'Membres',
      groups: 'Groupes',
      subscription: 'Plan',
      ownPlan: 'Plan dédié',
      inheritedPlan: 'Hérité',
      import: 'Importer',
      bulkImport: 'Importation groupée d\'utilisateurs et groupes',
      manage: 'Gérer',
      view: 'Voir',
      personalInfo: '1 membre seulement',
      teamInfo: 'Collaboration activée',
    }
  }
})

const getStatusIcon = (hasOwnPlan: boolean) => {
  return hasOwnPlan ? 'fas fa-check-circle text-success' : 'fas fa-circle text-muted'
}
</script>

<style scoped>
.organization-card {
  background: var(--color-bg-primary);
  border: 2px solid var(--color-border);
  border-radius: 12px;
  padding: 1.5rem;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.organization-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  transition: background 0.3s ease;
}

.card-personal::before {
  background: linear-gradient(90deg, var(--color-org-personal) 0%, var(--color-org-personal-light) 100%);
}

.card-team::before {
  background: linear-gradient(90deg, var(--color-org-team) 0%, var(--color-org-team-light) 100%);
}

.organization-card:hover {
  box-shadow: var(--shadow-lg);
  transform: translateY(-2px);
}

.card-personal:hover {
  border-color: var(--color-org-personal);
}

.card-team:hover {
  border-color: var(--color-org-team);
}

.organization-header {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.organization-icon {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  font-size: 1.75rem;
  flex-shrink: 0;
  transition: all 0.3s ease;
}

.icon-personal {
  background: linear-gradient(135deg, var(--color-org-personal-bg) 0%, var(--color-org-personal-bg-emphasis) 100%);
  color: var(--color-org-personal);
}

.icon-team {
  background: linear-gradient(135deg, var(--color-org-team-bg) 0%, var(--color-org-team-bg-emphasis) 100%);
  color: var(--color-org-team);
}

.organization-info {
  flex: 1;
}

.organization-title-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.organization-title-row h4 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--color-text-primary);
}

.org-type-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 16px;
  font-size: 0.8125rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  white-space: nowrap;
}

.badge-personal {
  background: linear-gradient(135deg, var(--color-org-personal-bg-emphasis) 0%, var(--color-org-personal-border) 100%);
  color: var(--color-org-personal-dark);
  border: 1.5px solid var(--color-org-personal-border);
}

.badge-team {
  background: linear-gradient(135deg, var(--color-org-team-bg-emphasis) 0%, var(--color-org-team-border) 100%);
  color: var(--color-org-team-dark);
  border: 1.5px solid var(--color-org-team-border);
}

.org-type-badge i {
  font-size: 0.8125rem;
}

.org-type-info {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 0.8125rem;
  color: var(--color-text-secondary);
  font-style: italic;
}

.org-type-info i {
  font-size: 0.75rem;
  color: var(--color-text-tertiary);
}

.organization-description {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-text-secondary);
}

.organization-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: var(--color-bg-secondary);
  border-radius: 6px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.stat-item i {
  font-size: 1.5rem;
  color: var(--color-primary);
}

.stat-content {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-text-primary);
}

.stat-label {
  font-size: 0.75rem;
  color: var(--color-text-secondary);
  text-transform: uppercase;
}

.organization-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
}

.btn {
  padding: 0.5rem 1rem;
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
  background: var(--color-primary-hover, var(--color-primary));
  color: var(--color-white);
  filter: brightness(0.9);
}

.btn-secondary {
  background: var(--color-bg-tertiary, #e9ecef);
  color: var(--color-text-primary);
}

.btn-secondary:hover {
  background: var(--color-surface-hover, #dee2e6);
  color: var(--color-text-primary);
}

.btn-outline-primary {
  background: transparent;
  color: var(--color-primary);
  border: 1px solid var(--color-primary);
}

.btn-outline-primary:hover {
  background: var(--color-primary-light);
}

.text-success {
  color: var(--color-success);
}

.text-muted {
  color: var(--color-text-tertiary);
}
</style>
