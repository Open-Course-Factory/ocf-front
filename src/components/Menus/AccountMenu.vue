<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The account menu, the one list both bars open: the user, the organisation
 * to switch to, the account's pages, the admin view for an administrator, and
 * sign-out. A lab page shows the initials alone; the app bar adds the name.
 */
-->

<template>
  <div ref="rootRef" class="ocf-account">
    <button
      type="button"
      class="ocf-account-toggle"
      :class="{ 'ocf-account-toggle--named': withName }"
      :aria-expanded="open"
      aria-haspopup="menu"
      :aria-label="t('account.account')"
      data-testid="account-toggle"
      @click="open = !open"
    >
      <span class="ocf-account-avatar">{{ initials }}</span>
      <template v-if="withName">
        <span class="ocf-account-toggle-name">{{ displayName }}</span>
        <ChevronDown :size="16" class="ocf-account-chevron" :class="{ 'ocf-account-chevron--open': open }" aria-hidden="true" />
      </template>
    </button>

    <div v-if="open" class="ocf-account-menu" role="menu" data-testid="account-menu">
      <div class="ocf-account-who">
        <span class="ocf-account-name">{{ displayName }}</span>
        <span class="ocf-account-sub">@{{ currentUser.userName }}</span>
      </div>

      <template v-if="organizations.length">
        <span class="ocf-account-label">{{ t('account.organization') }}</span>
        <!-- An administrator belongs to many: the list scrolls. -->
        <div class="ocf-account-orgs">
          <button
            v-for="org in orderedOrganizations"
            :key="org.id"
            type="button"
            role="menuitemradio"
            class="ocf-account-item ocf-account-org"
            :class="{ 'ocf-account-org--current': org.id === currentOrganization?.id }"
            :aria-checked="org.id === currentOrganization?.id"
            :data-org-name="org.display_name || org.name"
            :data-org-type="isPersonalOrg(org) ? 'personal' : 'team'"
            data-testid="account-org"
            @click="switchOrganization(org.id)"
          >
            <span class="ocf-account-icon"><Check v-if="org.id === currentOrganization?.id" :size="16" aria-hidden="true" /></span>
            <span class="ocf-account-org-name" :title="orgLabel(org)">{{ orgLabel(org) }}</span>
            <span v-if="!isMyPersonalSpace(org)" class="ocf-account-org-type">{{ isPersonalOrg(org) ? t('account.personalType') : t('account.teamType') }}</span>
          </button>
        </div>
        <router-link to="/organizations" role="menuitem" class="ocf-account-item" @click="open = false">
          <span class="ocf-account-icon"><Building2 :size="16" aria-hidden="true" /></span>
          {{ hasTeamOrganizations ? t('account.manageOrganizations') : t('account.learnAboutOrganizations') }}
        </router-link>
      </template>

      <div class="ocf-account-divider"></div>
      <router-link to="/settings/navigation" role="menuitem" class="ocf-account-item" @click="open = false">
        <span class="ocf-account-icon"><UserRound :size="16" aria-hidden="true" /></span>{{ t('account.profile') }}
      </router-link>
      <router-link to="/payment-methods" role="menuitem" class="ocf-account-item" @click="open = false">
        <span class="ocf-account-icon"><CreditCard :size="16" aria-hidden="true" /></span>{{ t('account.paymentMethods') }}
      </router-link>
      <router-link to="/billing-addresses" role="menuitem" class="ocf-account-item" @click="open = false">
        <span class="ocf-account-icon"><MapPin :size="16" aria-hidden="true" /></span>{{ t('account.billingAddresses') }}
      </router-link>
      <router-link to="/invoices" role="menuitem" class="ocf-account-item" @click="open = false">
        <span class="ocf-account-icon"><FileText :size="16" aria-hidden="true" /></span>{{ t('account.invoices') }}
      </router-link>

      <!-- An administrator sees all data unless they choose the user's view. -->
      <button v-if="isAdmin" type="button" role="menuitemcheckbox" class="ocf-account-item" :aria-checked="viewAsStandardUser" data-testid="account-admin-view" @click="toggleViewMode">
        <span class="ocf-account-icon"><component :is="viewAsStandardUser ? UserRound : ShieldCheck" :size="16" aria-hidden="true" /></span>
        {{ viewAsStandardUser ? t('account.userView') : t('account.adminView') }}
        <AdminBadge icon-only />
      </button>

      <div class="ocf-account-divider"></div>
      <button type="button" role="menuitem" class="ocf-account-item" data-testid="account-signout" @click="signOut">
        <span class="ocf-account-icon"><LogOut :size="16" aria-hidden="true" /></span>{{ t('account.signOut') }}
      </button>
      <span class="ocf-account-versions">{{ t('account.versions', { front: versions.frontend, api: versions.api, terminal: versions.terminalTrainer }) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { Building2, Check, ChevronDown, CreditCard, FileText, LogOut, MapPin, ShieldCheck, UserRound } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useOrganizationsStore, isPersonalOrganizationRecord } from '../../stores/organizations'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { useVersionInfo } from '../../composables/useVersionInfo'
import AdminBadge from '../Common/AdminBadge.vue'

defineProps<{
  /** The app bar shows the name and a chevron next to the initials. */
  withName?: boolean
}>()

const { t } = useTranslations({
  en: {
    account: {
      account: 'Your account',
      organization: 'Organisation',
      personal: 'My personal space',
      personalType: 'Personal',
      teamType: 'Team',
      manageOrganizations: 'Manage organisations',
      learnAboutOrganizations: 'About organisations',
      profile: 'My profile',
      paymentMethods: 'Payment methods',
      billingAddresses: 'Billing addresses',
      invoices: 'Invoices',
      adminView: 'Admin view (all data)',
      userView: 'User view (filtered data)',
      signOut: 'Sign out',
      versions: 'Front {front} · API {api} · Terminal {terminal}'
    }
  },
  fr: {
    account: {
      account: 'Votre compte',
      organization: 'Organisation',
      personal: 'Mon espace personnel',
      personalType: 'Personnel',
      teamType: 'Équipe',
      manageOrganizations: 'Gérer les organisations',
      learnAboutOrganizations: 'En savoir plus sur les organisations',
      profile: 'Mon profil',
      paymentMethods: 'Moyens de paiement',
      billingAddresses: 'Adresses de facturation',
      invoices: 'Factures',
      adminView: 'Vue administrateur (toutes les données)',
      userView: 'Vue utilisateur (données filtrées)',
      signOut: 'Se déconnecter',
      versions: 'Interface {front} · API {api} · Terminal {terminal}'
    }
  }
})

const currentUser = useCurrentUserStore()
const organizationsStore = useOrganizationsStore()
const { isAdmin, viewAsStandardUser, toggleViewMode, initViewMode } = useAdminViewMode()
const { versions } = useVersionInfo()

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)
const organizations = computed(() => organizationsStore.userOrganizations)
const currentOrganization = computed(() => organizationsStore.currentOrganization)
// The current organisation first: an administrator's list runs to dozens, and
// the one in use must be readable without scrolling (the old menu's card).
const orderedOrganizations = computed(() => {
  const current = currentOrganization.value
  return current ? [current, ...organizations.value.filter(org => org.id !== current.id)] : organizations.value
})
const displayName = computed(() => currentUser.userDisplayName || currentUser.userName)

const isPersonalOrg = isPersonalOrganizationRecord
// An administrator also sees other people's personal spaces: those keep their name.
const isMyPersonalSpace = (org: { organization_type?: string; is_personal?: boolean; owner_user_id?: string }) =>
  isPersonalOrg(org) && org.owner_user_id === currentUser.userId
const orgLabel = (org: { display_name?: string; name: string; organization_type?: string; is_personal?: boolean; owner_user_id?: string }) =>
  isMyPersonalSpace(org) ? t('account.personal') : (org.display_name || org.name)
const hasTeamOrganizations = computed(() => organizations.value.some(org => !isPersonalOrg(org)))

// "Camille Martin" → "CM"; a one-word name gives its first two letters.
const initials = computed(() => {
  const name = (displayName.value || '').trim()
  const words = name.split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase() || '?'
})

function switchOrganization(id: string) {
  organizationsStore.setCurrentOrganization(id)
  open.value = false
}

function signOut() {
  open.value = false
  currentUser.logout()
}

function closeOnOutside(event: Event) {
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) open.value = false
}

// The admin view is read from this browser; the organisations feed the switcher.
onMounted(() => {
  document.addEventListener('click', closeOnOutside)
  initViewMode()
  organizationsStore.loadOrganizations().catch(() => {})
})
onBeforeUnmount(() => document.removeEventListener('click', closeOnOutside))
</script>

<style scoped>
.ocf-account {
  position: relative;
}

.ocf-account-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  border-radius: var(--border-radius-full);
  background: transparent;
  color: var(--color-text-primary);
  font: inherit;
  cursor: pointer;
}

.ocf-account-toggle--named {
  padding: 4px 10px 4px 4px;
  border-radius: var(--border-radius-pill);
}

.ocf-account-toggle--named:hover {
  background: var(--color-bg-tertiary);
}

.ocf-account-avatar {
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-full);
  background: var(--color-primary);
  color: var(--color-white);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-bold);
}

.ocf-account-toggle--named .ocf-account-avatar {
  width: 32px;
  height: 32px;
  font-size: var(--font-size-xs);
}

.ocf-account-toggle-name {
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
}

.ocf-account-chevron {
  color: var(--color-text-muted);
  transition: transform var(--transition-fast);
}

.ocf-account-chevron--open {
  transform: rotate(180deg);
}

.ocf-account-menu {
  position: absolute;
  right: 0;
  top: 48px;
  z-index: var(--z-index-dropdown);
  width: 280px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-menu);
}

.ocf-account-who {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px 12px;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-account-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-account-sub {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.ocf-account-orgs {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 220px;
  overflow-y: auto;
}

.ocf-account-label {
  padding: 10px 12px 4px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.ocf-account-item {
  min-height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
  /* A long organisation name wraps: the rows keep their air. */
  padding: 8px 12px;
  border: 0;
  border-radius: var(--border-radius-lg);
  background: transparent;
  color: var(--color-text-secondary);
  font: inherit;
  font-size: var(--font-size-control);
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.ocf-account-item:hover {
  background: var(--color-bg-tertiary);
  text-decoration: none;
}

.ocf-account-icon {
  width: 16px;
  height: 16px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ocf-account-org {
  min-width: 0;
}

/* One line per organisation; the full name is in the tooltip. */
.ocf-account-org-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ocf-account-org-type {
  margin-left: auto;
  flex: 0 0 auto;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-normal);
  color: var(--color-text-muted);
}

.ocf-account-org--current {
  background: var(--color-primary-bg);
  color: var(--color-link);
  font-weight: var(--font-weight-semibold);
}

.ocf-account-divider {
  height: 1px;
  margin: 6px 0;
  background: var(--color-border-light);
}

.ocf-account-versions {
  padding: 6px 12px 2px;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}
</style>
