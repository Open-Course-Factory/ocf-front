<!-- Utilisateurs (board 460, Users): the generic list of #449, one page of
     fifty at a time (decision 8). Every action on an account sits in its row
     menu, "Agir en son nom" first (decision 5), and ends on a message
     (decision 7). Roles change in their own dialog (decision 6). -->
<template>
  <PageFrame>
    <PageHeader :title="t('adminUsers.pageTitle')" :intro="t('adminUsers.pageSubtitle')">
      <button type="button" class="labinux-btn is-primary" data-testid="users-create" @click="showCreateUserModal = true">
        <UserPlus :size="18" aria-hidden="true" />{{ t('adminUsers.createUser') }}
      </button>
    </PageHeader>

    <EntityTable
      :columns="columns"
      :rows="users"
      :loading="loading"
      :error="error"
      searchable
      show-count
      :count-label="(count) => t('adminUsers.count', { count })"
      :search-filter="searchFilter"
      :search-placeholder="t('adminUsers.searchPlaceholder')"
      :initial-sort="initialSort"
      :page-size="50"
      :range-label="(from, to, total) => t('adminUsers.range', { from, to, total })"
      pager-testid="users"
      :empty-text="t('adminUsers.noUsers')"
      :label="t('adminUsers.pageTitle')"
      lead
    >
      <template #cell-display_name="{ row }">
        <span class="labinux-admin-user-name">
          {{ nameOf(row) }}
          <span v-if="isSelf(row)" class="labinux-pill">{{ t('adminUsers.you') }}</span>
        </span>
        <span class="labinux-admin-user-muted">{{ row.email }}</span>
        <span v-if="!row.email_verified" class="labinux-admin-user-unverified">{{ t('adminUsers.unverified') }}</span>
      </template>

      <template #cell-is_active="{ row }">
        <span class="labinux-admin-user-state">
          <StateLabel :tone="row.is_active ? 'success' : 'danger'">
            {{ row.is_active ? t('adminUsers.statusActive') : t('adminUsers.statusBlocked') }}
          </StateLabel>
          <span v-if="row.is_admin" class="labinux-pill is-info" data-testid="user-admin">{{ t('adminUsers.admin') }}</span>
        </span>
      </template>

      <template #cell-created_at="{ row }">
        <span :title="formatDateTime(row.created_at, intlLocale(locale))" data-testid="user-since">
          {{ formatDate(row.created_at, intlLocale(locale)) }}
        </span>
      </template>

      <template #cell-organizations="{ row }">
        <span v-for="org in row.organizations" :key="org.id" class="labinux-admin-user-line">{{ membershipOrgName(org) }}, {{ roleLabel(org.role) }}</span>
        <span v-if="!row.organizations.length" class="labinux-admin-user-muted">{{ t('adminUsers.none') }}</span>
      </template>

      <template #cell-groups="{ row }">
        <span v-for="group in row.groups" :key="group.id" class="labinux-admin-user-line">{{ group.name }}, {{ classRoleLabel(group.role) }}</span>
        <span v-if="!row.groups.length" class="labinux-admin-user-muted">{{ t('adminUsers.none') }}</span>
      </template>

      <template #row-actions="{ row }">
        <DropdownMenu class="labinux-menu is-wide">
          <template #trigger="{ open }">
            <button
              type="button"
              class="labinux-icon-btn"
              aria-haspopup="menu"
              :aria-expanded="open"
              :aria-label="t('adminUsers.moreActions', { name: nameOf(row) })"
              data-testid="user-row-menu"
            >
              <MoreVertical :size="20" aria-hidden="true" />
            </button>
          </template>
          <button
            v-if="!isSelf(row)"
            type="button"
            role="menuitem"
            class="labinux-menu-item"
            :disabled="impersonationStore.isImpersonating"
            @click="openConfirmModal(row)"
          >{{ t('adminUsers.impersonate') }}</button>
          <button v-if="!row.email_verified" type="button" role="menuitem" class="labinux-menu-item" @click="openActionConfirm(row, 'verify-email')">
            {{ t('adminUsers.menu.verify-email') }}
          </button>
          <button type="button" role="menuitem" class="labinux-menu-item" @click="openActionConfirm(row, 'reset-password')">
            {{ t('adminUsers.menu.reset-password') }}
          </button>
          <button type="button" role="menuitem" class="labinux-menu-item" @click="setPasswordUser = row">{{ t('adminUsers.setPassword') }}</button>
          <button type="button" role="menuitem" class="labinux-menu-item" @click="openPlanModal(row)">{{ t('adminUsers.assignPlan') }}</button>
          <button type="button" role="menuitem" class="labinux-menu-item" @click="openRoles(row)">{{ t('adminUsers.editRoles') }}</button>
          <template v-if="!isSelf(row)">
            <button
              type="button"
              role="menuitem"
              class="labinux-menu-item"
              :class="{ 'is-danger': row.is_admin }"
              @click="openActionConfirm(row, row.is_admin ? 'revoke-admin' : 'grant-admin')"
            >{{ t(`adminUsers.menu.${row.is_admin ? 'revoke-admin' : 'grant-admin'}`) }}</button>
            <button
              type="button"
              role="menuitem"
              class="labinux-menu-item"
              :class="{ 'is-danger': row.is_active }"
              @click="openActionConfirm(row, row.is_active ? 'block' : 'unblock')"
            >{{ t(`adminUsers.menu.${row.is_active ? 'block' : 'unblock'}`) }}</button>
            <button type="button" role="menuitem" class="labinux-menu-item is-danger" @click="deleteUserTarget = row">
              {{ t('adminUsers.deleteUser') }}
            </button>
          </template>
        </DropdownMenu>
      </template>
    </EntityTable>

    <BaseModal
      :visible="showConfirmModal"
      :title="confirmTitle"
      size="medium"
      :is-loading="starting"
      :loading-text="t('adminUsers.modal.starting')"
      @close="closeConfirmModal"
    >
      <p class="labinux-admin-user-text">{{ t('adminUsers.modal.warning', { name: targetName }) }}</p>
      <ul class="labinux-admin-user-bullets">
        <li>{{ t('adminUsers.modal.bulletScope') }}</li>
        <li>{{ t('adminUsers.modal.bulletExpiry') }}</li>
        <li>{{ t('adminUsers.modal.bulletAudit') }}</li>
        <li>{{ t('adminUsers.modal.bulletNoChain') }}</li>
      </ul>
      <p v-if="confirmError" class="labinux-notice is-danger" role="alert">
        <CircleAlert :size="18" aria-hidden="true" />{{ confirmError }}
      </p>
      <template #footer>
        <button type="button" class="labinux-btn" :disabled="starting" data-testid="user-impersonate-cancel" @click="closeConfirmModal">
          {{ t('adminUsers.modal.cancel') }}
        </button>
        <button type="button" class="labinux-btn is-primary" :disabled="starting" data-testid="user-impersonate-confirm" @click="confirmImpersonate">
          {{ t('adminUsers.impersonate') }}
        </button>
      </template>
    </BaseModal>

    <BaseModal
      :visible="showActionModal"
      :title="actionModalTitle"
      size="medium"
      :is-loading="actionRunning"
      @close="closeActionConfirm"
    >
      <p class="labinux-admin-user-text">{{ actionModalMessage }}</p>
      <p v-if="actionError" class="labinux-notice is-danger" role="alert">
        <CircleAlert :size="18" aria-hidden="true" />{{ actionError }}
      </p>
      <template #footer>
        <button type="button" class="labinux-btn" :disabled="actionRunning" data-testid="user-action-cancel" @click="closeActionConfirm">
          {{ t('adminUsers.modal.cancel') }}
        </button>
        <button
          type="button"
          class="labinux-btn"
          :class="actionIsSensitive ? 'is-danger' : 'is-primary'"
          :disabled="actionRunning"
          data-testid="user-action-confirm"
          @click="confirmPendingAction"
        >
          {{ pendingAction ? t(`adminUsers.confirm.${pendingAction.type}`) : '' }}
        </button>
      </template>
    </BaseModal>

    <AdminUserRolesModal :user="rolesUser" @close="rolesUser = null" @saved="onRolesSaved" />

    <AdminAssignPlanModal
      :visible="showPlanModal"
      :plan-id="null"
      :preset-user-id="planModalUser?.id || null"
      :preset-user-name="planModalUser ? nameOf(planModalUser) : null"
      @close="showPlanModal = false"
    />

    <AdminCreateUserModal
      :visible="showCreateUserModal"
      @close="showCreateUserModal = false"
      @created="onUserCreated"
    />

    <AdminSetPasswordModal
      :visible="!!setPasswordUser"
      :user="setPasswordUser"
      @close="setPasswordUser = null"
      @saved="onPasswordSet"
    />

    <AdminDeleteUserModal
      :visible="!!deleteUserTarget"
      :user="deleteUserTarget"
      @close="deleteUserTarget = null"
      @deleted="onUserDeleted"
    />
  </PageFrame>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { CircleAlert, MoreVertical, UserPlus } from 'lucide-vue-next'
import { useTranslations } from '../../../composables/useTranslations'
import { type SortState } from '../../../composables/useClientTable'
import type { TableColumn } from '../../../utils/tableColumns'
import { useImpersonationStore } from '../../../stores/impersonation'
import { useCurrentUserStore } from '../../../stores/currentUser'
import { useAdminUserError } from '../../../composables/useAdminUserError'
import { useNotification } from '../../../composables/useNotification'
import { useOrganizationRoleLabel } from '../../../composables/useOrganizationRoleLabel'
import { useMembershipOrgName } from '../../../composables/useMembershipOrgName'
import { useClassRoleLabel } from '../../../composables/useClassRoleLabel'
import { adminUsersService, type AdminUserListing } from '../../../services/admin/usersService'
import EntityTable from '../../Generic/EntityTable.vue'
import BaseModal from '../../Modals/BaseModal.vue'
import DropdownMenu from '../../Common/DropdownMenu.vue'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'
import StateLabel from '../../Common/StateLabel.vue'
import { formatDate, formatDateTime, intlLocale } from '../../../utils/formatters'
import AdminAssignPlanModal from '../../Modals/AdminAssignPlanModal.vue'
import AdminCreateUserModal from '../../Modals/AdminCreateUserModal.vue'
import AdminSetPasswordModal from '../../Modals/AdminSetPasswordModal.vue'
import AdminDeleteUserModal from '../../Modals/AdminDeleteUserModal.vue'
import AdminUserRolesModal from '../../Modals/AdminUserRolesModal.vue'

const { t, locale } = useTranslations({
  en: {
    adminUsers: {
      pageTitle: 'Users',
      pageSubtitle: 'You can act on behalf of a user to see what they see.',
      searchPlaceholder: 'Search by name, address, organization or class',
      count: '{count} accounts',
      range: 'Accounts {from} to {to} of {total}',
      loadError: 'Labinux could not load the users.',
      noUsers: 'No user to show.',
      colUser: 'User',
      colStatus: 'State',
      colOrganizations: 'Organizations',
      colGroups: 'Classes',
      colRegistered: 'Signed up on',
      moreActions: 'More actions on {name}',
      you: 'You',
      unverified: 'Address not verified',
      statusActive: 'Active',
      statusBlocked: 'Blocked',
      admin: 'Administrator',
      none: 'None',
      impersonate: 'Act on their behalf',
      setPassword: 'Set the password',
      assignPlan: 'Assign a plan',
      editRoles: 'Edit the roles',
      deleteUser: 'Delete the account',
      createUser: 'Create a user',
      menu: {
        'verify-email': 'Mark the address as verified',
        'reset-password': 'Send a password link',
        'grant-admin': 'Give the administrator role',
        'revoke-admin': 'Remove the administrator role',
        block: 'Block the account',
        unblock: 'Unblock the account'
      },
      confirm: {
        'verify-email': 'Mark as verified',
        'reset-password': 'Send the link',
        'grant-admin': 'Give the role',
        'revoke-admin': 'Remove the role',
        block: 'Block the account',
        unblock: 'Unblock the account'
      },
      actionSuccess: {
        'reset-password': 'Labinux sent the link to {name}.',
        'grant-admin': '{name} now has the administrator role.',
        'revoke-admin': '{name} no longer has the administrator role.',
        block: '{name}\'s account is blocked.',
        unblock: '{name}\'s account is unblocked.',
        'verify-email': '{name}\'s address is marked as verified.'
      },
      actionTitle: {
        'reset-password': 'Send a password link to {name}?',
        'grant-admin': 'Give the administrator role to {name}?',
        'revoke-admin': 'Remove the administrator role from {name}?',
        block: 'Block {name}\'s account?',
        unblock: 'Unblock {name}\'s account?',
        'verify-email': 'Mark {name}\'s address as verified?'
      },
      actionMessage: {
        'reset-password': '{name} gets a mail with a link to choose a new password. You never see that password.',
        'grant-admin': '{name} will be able to do everything on the platform, as you do.',
        'revoke-admin': '{name} loses access to the platform\'s administration.',
        block: '{name} will no longer be able to sign in. Their data stays, and you can unblock the account later.',
        unblock: '{name} will be able to sign in again.',
        'verify-email': 'Labinux marks the address as verified at once, with no link to click.'
      },
      actionError: 'The action failed.',
      passwordSet: 'Labinux saved {name}\'s password.',
      created: 'Labinux created {name}\'s account.',
      deleted: 'Labinux deleted the account.',
      rolesSaved: 'Labinux saved {name}\'s roles.',
      modal: {
        title: 'Act on behalf of {name}?',
        warning: 'You are about to see Labinux as {name} sees it, and to act in their place.',
        bulletScope: 'Only this browser tab changes identity.',
        bulletExpiry: 'The session stops after 30 minutes without activity.',
        bulletAudit: 'The log records each of your actions under your own name.',
        bulletNoChain: 'You cannot act on behalf of a second person at the same time.',
        cancel: 'Cancel',
        starting: 'Starting…',
        startError: 'Labinux could not act on their behalf.'
      }
    }
  },
  fr: {
    adminUsers: {
      pageTitle: 'Utilisateurs',
      pageSubtitle: 'Vous pouvez agir au nom d\'un utilisateur pour voir ce qu\'il voit.',
      searchPlaceholder: 'Chercher par nom, adresse, organisation ou classe',
      count: '{count} comptes',
      range: 'Comptes {from} à {to} sur {total}',
      loadError: 'Labinux n\'a pas pu charger les utilisateurs.',
      noUsers: 'Aucun utilisateur à afficher.',
      colUser: 'Utilisateur',
      colStatus: 'État',
      colOrganizations: 'Organisations',
      colGroups: 'Classes',
      colRegistered: 'Inscrit le',
      moreActions: 'Autres actions sur {name}',
      you: 'Vous',
      unverified: 'Adresse non vérifiée',
      statusActive: 'Actif',
      statusBlocked: 'Bloqué',
      admin: 'Administrateur',
      none: 'Aucune',
      impersonate: 'Agir en son nom',
      setPassword: 'Définir le mot de passe',
      assignPlan: 'Attribuer un plan',
      editRoles: 'Modifier les rôles',
      deleteUser: 'Supprimer le compte',
      createUser: 'Créer un utilisateur',
      menu: {
        'verify-email': 'Marquer l\'adresse comme vérifiée',
        'reset-password': 'Envoyer un lien de mot de passe',
        'grant-admin': 'Donner le rôle administrateur',
        'revoke-admin': 'Retirer le rôle administrateur',
        block: 'Bloquer le compte',
        unblock: 'Débloquer le compte'
      },
      confirm: {
        'verify-email': 'Marquer comme vérifiée',
        'reset-password': 'Envoyer le lien',
        'grant-admin': 'Donner le rôle',
        'revoke-admin': 'Retirer le rôle',
        block: 'Bloquer le compte',
        unblock: 'Débloquer le compte'
      },
      actionSuccess: {
        'reset-password': 'Labinux a envoyé le lien à {name}.',
        'grant-admin': '{name} a maintenant le rôle administrateur.',
        'revoke-admin': '{name} n\'a plus le rôle administrateur.',
        block: 'Le compte de {name} est bloqué.',
        unblock: 'Le compte de {name} est débloqué.',
        'verify-email': 'L\'adresse de {name} est marquée comme vérifiée.'
      },
      actionTitle: {
        'reset-password': 'Envoyer un lien de mot de passe à {name}\u00a0?',
        'grant-admin': 'Donner le rôle administrateur à {name}\u00a0?',
        'revoke-admin': 'Retirer le rôle administrateur à {name}\u00a0?',
        block: 'Bloquer le compte de {name}\u00a0?',
        unblock: 'Débloquer le compte de {name}\u00a0?',
        'verify-email': 'Marquer l\'adresse de {name} comme vérifiée\u00a0?'
      },
      actionMessage: {
        'reset-password': '{name} reçoit un mail avec un lien pour choisir un nouveau mot de passe. Vous ne voyez jamais ce mot de passe.',
        'grant-admin': '{name} pourra tout faire sur la plateforme, comme vous.',
        'revoke-admin': '{name} perd l\'accès à l\'administration de la plateforme.',
        block: '{name} ne pourra plus se connecter. Ses données restent en place, et vous pourrez débloquer le compte plus tard.',
        unblock: '{name} pourra de nouveau se connecter.',
        'verify-email': 'Labinux marque l\'adresse comme vérifiée tout de suite, sans lien à cliquer.'
      },
      actionError: 'L\'action a échoué.',
      passwordSet: 'Labinux a enregistré le mot de passe de {name}.',
      created: 'Labinux a créé le compte de {name}.',
      deleted: 'Labinux a supprimé le compte.',
      rolesSaved: 'Labinux a enregistré les rôles de {name}.',
      modal: {
        title: 'Agir au nom de {name}\u00a0?',
        warning: 'Vous allez voir Labinux comme {name} le voit, et agir à sa place.',
        bulletScope: 'Seul cet onglet du navigateur change d\'identité.',
        bulletExpiry: 'La session s\'arrête après 30 minutes sans activité.',
        bulletAudit: 'Le journal enregistre chacune de vos actions sous votre propre nom.',
        bulletNoChain: 'Vous ne pouvez pas agir au nom d\'une deuxième personne en même temps.',
        cancel: 'Annuler',
        starting: 'Démarrage…',
        startError: 'Labinux n\'a pas pu agir en son nom.'
      }
    }
  }
})

const describeError = useAdminUserError()
const { roleLabel } = useOrganizationRoleLabel()
const { membershipOrgName } = useMembershipOrgName()
const { classRoleLabel } = useClassRoleLabel()
const { showSuccess } = useNotification()
const impersonationStore = useImpersonationStore()
const currentUserStore = useCurrentUserStore()

// State
const users = ref<AdminUserListing[]>([])
const loading = ref(false)
const error = ref('')

// Modal state (impersonation)
const showConfirmModal = ref(false)
const targetUser = ref<AdminUserListing | null>(null)
const starting = ref(false)
const confirmError = ref('')

// Modal state (reset password / admin role / block account / verify email)
type UserAction = 'reset-password' | 'grant-admin' | 'revoke-admin' | 'block' | 'unblock' | 'verify-email'
const showActionModal = ref(false)
const pendingAction = ref<{ type: UserAction; user: AdminUserListing } | null>(null)
const actionRunning = ref(false)
const actionError = ref('')

// Modal state (assign subscription plan)
const showPlanModal = ref(false)
const planModalUser = ref<AdminUserListing | null>(null)

// Modal state (create user / set password / delete user)
const showCreateUserModal = ref(false)
const setPasswordUser = ref<AdminUserListing | null>(null)
const deleteUserTarget = ref<AdminUserListing | null>(null)

// Newest accounts first: the usual question here is "who just signed up?".
const initialSort: SortState = { key: 'created_at', dir: 'desc' }

const columns = computed<TableColumn<AdminUserListing>[]>(() => [
  {
    key: 'display_name',
    label: t('adminUsers.colUser'),
    sortable: true,
    sortValue: (u) => (u.display_name || u.username || '').toLowerCase()
  },
  {
    key: 'is_active',
    label: t('adminUsers.colStatus'),
    sortable: true,
    sortValue: (u) => (u.is_active ? 1 : 0)
  },
  {
    key: 'created_at',
    label: t('adminUsers.colRegistered'),
    sortable: true,
    // RFC 3339 strings carry offsets, so compare instants, not text.
    sortValue: (u) => Date.parse(u.created_at) || 0
  },
  {
    key: 'organizations',
    label: t('adminUsers.colOrganizations'),
    sortable: true,
    sortValue: (u) => u.organizations?.length || 0
  },
  {
    key: 'groups',
    label: t('adminUsers.colGroups'),
    sortable: true,
    sortValue: (u) => u.groups?.length || 0
  }
])

function searchFilter(user: AdminUserListing, query: string): boolean {
  const q = query.toLowerCase()
  if (user.username?.toLowerCase().includes(q)) return true
  if (user.display_name?.toLowerCase().includes(q)) return true
  if (user.email?.toLowerCase().includes(q)) return true
  if (user.organizations?.some((o) => membershipOrgName(o).toLowerCase().includes(q))) return true
  if (user.groups?.some((g) => g.name?.toLowerCase().includes(q))) return true
  return false
}

const nameOf = (user: AdminUserListing) => user.display_name || user.username
const isSelf = (user: AdminUserListing) => user.id === currentUserStore.userId

const targetName = computed(() => (targetUser.value ? nameOf(targetUser.value) : ''))
const confirmTitle = computed(() => t('adminUsers.modal.title', { name: targetName.value }))

// Modal actions
function openConfirmModal(user: AdminUserListing) {
  if (impersonationStore.isImpersonating || isSelf(user)) return
  targetUser.value = user
  confirmError.value = ''
  showConfirmModal.value = true
}

function closeConfirmModal() {
  if (starting.value) return
  showConfirmModal.value = false
  targetUser.value = null
  confirmError.value = ''
}

async function confirmImpersonate() {
  if (!targetUser.value) return
  starting.value = true
  confirmError.value = ''
  try {
    await impersonationStore.start(targetUser.value.id)
    showConfirmModal.value = false
    targetUser.value = null
    // Full reload so all Pinia stores re-initialize under the impersonated identity.
    // SPA navigation would keep admin's cached store state (current org, permissions,
    // organization list, terminals, etc.) and break the UI in unpredictable ways.
    window.location.href = '/'
  } catch (err: any) {
    confirmError.value =
      err?.response?.data?.error_message ||
      err?.response?.data?.message ||
      t('adminUsers.modal.startError')
  } finally {
    starting.value = false
  }
}

// --- Roles (decision 6) --------------------------------------------------

const rolesUser = ref<AdminUserListing | null>(null)

function openRoles(user: AdminUserListing) {
  rolesUser.value = user
}

function onRolesSaved() {
  if (rolesUser.value) showSuccess(t('adminUsers.rolesSaved', { name: nameOf(rolesUser.value) }))
  rolesUser.value = null
}

// --- Reset password / admin role / block account ------------------------

const actionModalTitle = computed(() =>
  pendingAction.value ? t(`adminUsers.actionTitle.${pendingAction.value.type}`, { name: nameOf(pendingAction.value.user) }) : ''
)

const actionModalMessage = computed(() =>
  pendingAction.value ? t(`adminUsers.actionMessage.${pendingAction.value.type}`, { name: nameOf(pendingAction.value.user) }) : ''
)

// Revoking admin access and blocking sign-in are the two actions here that
// take something away from the account — styled danger (red confirm
// button) like the delete-user modal, instead of looking identical to a
// harmless "send a reset email" confirmation.
const SENSITIVE_ACTIONS: UserAction[] = ['revoke-admin', 'block']
const actionIsSensitive = computed(
  () => !!pendingAction.value && SENSITIVE_ACTIONS.includes(pendingAction.value.type)
)

function openActionConfirm(user: AdminUserListing, type: UserAction) {
  pendingAction.value = { type, user }
  actionError.value = ''
  showActionModal.value = true
}

function closeActionConfirm() {
  if (actionRunning.value) return
  showActionModal.value = false
  pendingAction.value = null
  actionError.value = ''
}

async function confirmPendingAction() {
  if (!pendingAction.value) return
  const { type, user } = pendingAction.value
  actionRunning.value = true
  actionError.value = ''
  try {
    switch (type) {
      case 'reset-password':
        await adminUsersService.sendPasswordResetEmail(user.id)
        break
      case 'grant-admin':
        await adminUsersService.grantAdminRole(user.id)
        user.is_admin = true
        break
      case 'revoke-admin':
        await adminUsersService.revokeAdminRole(user.id)
        user.is_admin = false
        break
      case 'block':
        await adminUsersService.setForbidden(user.id, true)
        user.is_active = false
        break
      case 'unblock':
        await adminUsersService.setForbidden(user.id, false)
        user.is_active = true
        break
      case 'verify-email':
        await adminUsersService.verifyEmail(user.id)
        user.email_verified = true
        break
    }
    showSuccess(t(`adminUsers.actionSuccess.${type}`, { name: nameOf(user) }))
    showActionModal.value = false
    pendingAction.value = null
  } catch (err: any) {
    actionError.value = describeError(err, t('adminUsers.actionError'))
  } finally {
    actionRunning.value = false
  }
}

// --- Assign subscription plan --------------------------------------------

function openPlanModal(user: AdminUserListing) {
  planModalUser.value = user
  showPlanModal.value = true
}

// --- Create / delete user --------------------------------------------------

function onUserCreated(user: AdminUserListing) {
  users.value.push(user)
  showCreateUserModal.value = false
  showSuccess(t('adminUsers.created', { name: nameOf(user) }))
}

function onPasswordSet() {
  if (setPasswordUser.value) showSuccess(t('adminUsers.passwordSet', { name: nameOf(setPasswordUser.value) }))
  setPasswordUser.value = null
}

function onUserDeleted(userId: string) {
  users.value = users.value.filter((u) => u.id !== userId)
  deleteUserTarget.value = null
  showSuccess(t('adminUsers.deleted'))
}

// Data load
onMounted(async () => {
  loading.value = true
  error.value = ''
  try {
    users.value = await adminUsersService.fetchAll()
  } catch (err: any) {
    error.value =
      err?.response?.data?.error_message ||
      err?.response?.data?.message ||
      t('adminUsers.loadError')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.labinux-admin-user-name {
  display: block;
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-admin-user-muted,
.labinux-admin-user-unverified {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.labinux-admin-user-unverified {
  color: var(--color-warning-text);
  font-weight: var(--font-weight-semibold);
}

.labinux-admin-user-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

/* Long organisation and class names wrap so the row menu stays on screen. */
.labinux-admin-user-line {
  display: block;
  min-width: 180px;
  white-space: normal;
  overflow-wrap: anywhere;
}

.labinux-admin-user-text {
  margin: 0 0 12px;
  font-size: var(--font-size-base);
}

.labinux-admin-user-bullets {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0 0 12px;
  padding-left: 20px;
}
</style>
