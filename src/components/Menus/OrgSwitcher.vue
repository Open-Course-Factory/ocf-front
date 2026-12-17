<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The account menu's organisation switcher, ported as it was in the app bar's
 * user menu before the redesign: the current organisation as a card, a switch
 * button when there is more than one, and the "Changer d'organisation" list
 * it opens beside the menu. Only the look follows the design system.
 */
-->

<template>
  <!-- The flyout opens level with this section's title, as before. -->
  <div v-if="current" class="ocf-org-switcher">
    <span class="ocf-org-section-title">{{ t('orgSwitcher.title') }}</span>
    <div
      class="current-organization-info"
      data-testid="account-org-current"
      :data-org-name="nameOf(current)"
      :data-org-type="kindOf(current)"
    >
      <div class="org-icon" :class="`org-icon-${kindOf(current)}`" aria-hidden="true">
        <component :is="kindOf(current) === 'team' ? Building2 : User" :size="20" />
      </div>
      <div class="org-details">
        <div class="org-name" :title="organizationName(current)">{{ organizationName(current) }}</div>
        <div class="org-type">{{ kindLabel(current) }}</div>
      </div>
      <button
        v-if="organizations.length > 1"
        type="button"
        class="org-switch-btn"
        :title="t('orgSwitcher.switch')"
        :aria-label="t('orgSwitcher.switch')"
        :aria-expanded="isOpen"
        data-testid="account-org-switch"
        @click.stop="isOpen = !isOpen"
      >
        <ArrowLeftRight :size="16" aria-hidden="true" />
      </button>
    </div>

    <div v-if="isOpen" class="org-switcher-flyout" data-testid="account-org-flyout" @click.stop>
      <div class="org-switcher-header">{{ t('orgSwitcher.switch') }}</div>
      <div class="org-switcher-list">
        <button
          v-for="org in organizations"
          :key="org.id"
          type="button"
          class="org-switcher-item"
          :class="{ 'org-active': org.id === current.id }"
          :aria-pressed="org.id === current.id"
          :data-org-name="nameOf(org)"
          :data-org-type="kindOf(org)"
          data-testid="account-org"
          @click="switchOrganization(org.id)"
        >
          <div class="org-icon org-icon-sm" :class="`org-icon-${kindOf(org)}`" aria-hidden="true">
            <component :is="kindOf(org) === 'team' ? Building2 : User" :size="16" />
          </div>
          <div class="org-details">
            <div class="org-name" :title="organizationName(org)">{{ organizationName(org) }}</div>
            <div class="org-type">{{ kindLabel(org) }}</div>
          </div>
          <Check v-if="org.id === current.id" :size="16" class="org-check" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ArrowLeftRight, Building2, Check, User } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { useOrganizationsStore, isPersonalOrganizationRecord } from '../../stores/organizations'
import { organizationName } from '../../utils/organizationName'

const { t } = useTranslations({
  en: { orgSwitcher: { title: 'Organisation', switch: 'Switch Organization', personalType: 'Personal', teamType: 'Team' } },
  fr: { orgSwitcher: { title: 'Organisation', switch: "Changer d'organisation", personalType: 'Personnel', teamType: 'Équipe' } }
})

type Org = { id: string; name: string; display_name?: string; organization_type?: string; is_personal?: boolean }

const organizationsStore = useOrganizationsStore()
const organizations = computed<Org[]>(() => organizationsStore.userOrganizations)
const current = computed<Org | null>(() => organizationsStore.currentOrganization)

// The stored name, whatever the language: what the tests look for.
const nameOf = (org: Org) => org.display_name || org.name
const kindOf = (org: Org) => (isPersonalOrganizationRecord(org) ? 'personal' : 'team')
const kindLabel = (org: Org) => (kindOf(org) === 'team' ? t('orgSwitcher.teamType') : t('orgSwitcher.personalType'))

const emit = defineEmits<{ switched: [] }>()

const isOpen = ref(false)

// Choosing switches, and the list and the menu close: what the old menu did
// (its row left the page before the outside-click check, which then shut it).
function switchOrganization(id: string) {
  organizationsStore.setCurrentOrganization(id)
  isOpen.value = false
  emit('switched')
}
</script>

<style scoped>
.ocf-org-switcher {
  position: relative;
  display: flex;
  flex-direction: column;
}

.ocf-org-section-title {
  padding: 10px 12px 4px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.current-organization-info {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  margin: 0 12px 8px;
  padding: 12px 16px;
  background: var(--color-bg-secondary);
  border-radius: var(--border-radius-lg);
}

.org-icon {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-lg);
}

.org-icon-sm {
  width: 32px;
  height: 32px;
}

.org-icon-personal {
  background: var(--color-primary-bg);
  color: var(--color-link);
}

.org-icon-team {
  background: var(--color-success-bg);
  color: var(--color-success-text);
}

.org-details {
  flex: 1;
  min-width: 0;
}

.org-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.org-type {
  margin-top: 2px;
  font-size: var(--font-size-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.org-switch-btn {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
  color: var(--color-text-muted);
  cursor: pointer;
  transition: border-color var(--transition-base), color var(--transition-base), background var(--transition-base);
}

.org-switch-btn:hover,
.org-switch-btn[aria-expanded="true"] {
  border-color: var(--color-primary);
  color: var(--color-link);
  background: var(--color-bg-secondary);
}

/* Beside the menu, level with the section's title, as before the redesign. */
.org-switcher-flyout {
  position: absolute;
  top: 0;
  right: calc(100% + var(--spacing-xs));
  min-width: 260px;
  max-height: 320px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-menu);
  z-index: var(--z-index-dropdown);
}

.org-switcher-header {
  flex-shrink: 0;
  padding: var(--spacing-sm) var(--spacing-md);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.org-switcher-list {
  overflow-y: auto;
  padding: var(--spacing-xs);
}

.org-switcher-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  border: none;
  border-radius: var(--border-radius-lg);
  background: none;
  font: inherit;
  text-align: left;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: background-color var(--transition-base);
}

.org-switcher-item:hover {
  background: var(--color-bg-secondary);
}

.org-switcher-item.org-active {
  background: var(--color-primary-bg);
}

.org-check {
  margin-left: auto;
  flex-shrink: 0;
  color: var(--color-link);
}

/* No room beside the account menu on a phone: the list opens inside it. */
@media (max-width: 768px) {
  .org-switcher-flyout {
    position: static;
    margin: 0 12px 8px;
    box-shadow: none;
  }
}
</style>
