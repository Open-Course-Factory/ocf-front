<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */
-->

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useTranslations } from '../../composables/useTranslations'
import { useGroupMembers, fetchGroupMembers, type GroupMember } from '../../composables/useGroupMembers'
import { useToast } from '../../composables/useToast'
import { CLASS_PAGE_NAMES } from '../../router/classPages'
import { isRoleAtLeast } from '../../utils/roles'
import { useFormatters } from '../../composables/useFormatters'
import { downloadCsv } from '../../utils/download'
import { bulkImportService, credentialsCsv, type UserCredential } from '../../services/domain/bulkImport'
import type { ClassGroup } from '../../types'
import type { BlockChange } from '../../services/domain/terminal/participantControlsService'
import BaseModal from '../Modals/BaseModal.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import ParticipantActionsMenu, { type ParticipantActionsViewer } from './ParticipantActionsMenu.vue'
import ParticipantStatusChips from './ParticipantStatusChips.vue'
import { useParticipantControls } from '../../composables/useParticipantControls'
import { useClientPagination } from '../../composables/useClientPagination'
import ClientPager from '../Common/ClientPager.vue'
import UserSearchInput from '../Common/UserSearchInput.vue'
import ChooseLearnersDialog from '../Organizations/ChooseLearnersDialog.vue'
import { Layers } from 'lucide-vue-next'

const { formatDate } = useFormatters()

const props = defineProps<{
  groupId: string
  group: ClassGroup
  canEditGroup: boolean
  /**
   * Ranks as a class owner: the creator, the organization's managers, a platform
   * admin. Only they may name an owner — nobody grants above their own rank.
   */
  canNameOwner: boolean
  isOwner: boolean
  /** Manages the class's organisation: may block a member organisation-wide. */
  isOrgManager?: boolean
  isPlatformAdmin: boolean
  subgroups: ClassGroup[]
}>()

const emit = defineEmits<{
  (e: 'member-count-changed', delta: number): void
}>()

const currentUser = useCurrentUserStore()

const { t } = useTranslations({
  en: {
    groupMembers: {
      // Members Section
      searchMembers: 'Search members...',
      userEmailPlaceholder: 'Their full email address',
      memberEmail: 'Email',
      noMembers: 'No members in this group',
      noMatch: 'No member matches this search',
      memberName: 'Name',
      memberRole: 'Role',
      trainers: 'Staff',
      participants: 'Participants',
      memberCountOne: '1 member',
      memberCountMany: '{count} members',
      memberCountFiltered: '{shown} of {total} members',
      sortAscHint: 'Sorted by name, A to Z. Click to sort Z to A.',
      sortDescHint: 'Sorted by name, Z to A. Click to sort A to Z.',
      joinedOn: 'Joined on {date}',
      selectMember: 'Select {name}',
      selectionHint: 'Tick participants to regenerate their passwords.',
      selectedCountOne: '1 selected',
      selectedCountMany: '{count} selected',
      clearSelection: 'Clear selection',
      memberActions: 'Actions for {name}',
      regeneratePassword: 'Regenerate password',
      removeMemberLabel: 'Remove from the class',
      removeMemberTitle: 'Remove a member',
      removeMemberConfirm: '{name} will no longer be a member of {groupName}.',

      // Roles
      roleOwner: 'Owner',
      roleManager: 'Manager',
      roleMember: 'Member',

      // Actions
      addMember: 'Add Member',
      classRosterError: "Labinux could not read the class's learners.",
      addMemberArchived: 'This class is archived: it takes no new member. Restore it from its settings first.',
      removeMember: 'Remove',
      startScenarioForClass: 'Start a lab for the class',
      startScenarioForClassHint: 'Open the Labs tab, where an assigned lab can be started for every member at once',

      // Modal
      addMemberTitle: 'Add Member to {groupName}',
      selectUser: 'User ID or Email',
      selectRole: 'Select Role',
      cancel: 'Cancel',

      // Password Regeneration
      selectAll: 'Select all participants',
      regeneratePasswords: 'Regenerate Passwords',
      regeneratePasswordsConfirm: 'Regenerate the passwords of {count} participants? The current ones will stop working.',
      regeneratePasswordConfirm: 'Regenerate the password of {name}? The current one will stop working.',
      regeneratePasswordsError: 'Failed to regenerate passwords',
      credentialsTitle: 'New Credentials',
      password: 'Password',
      credentialsWarning: 'These credentials will only be shown once. Please download or copy them now.',
      downloadCsv: 'Download CSV',
      close: 'Close',

      // Errors
      groupFull: 'Group is at maximum capacity',

      // Loading
      loadingMembers: 'Loading members...'
    }
  },
  fr: {
    groupMembers: {
      // Members Section
      searchMembers: 'Rechercher des membres...',
      userEmailPlaceholder: 'Son adresse email complète',
      memberEmail: 'Email',
      noMembers: 'Aucun membre dans ce groupe',
      noMatch: 'Aucun membre ne correspond à cette recherche',
      memberName: 'Nom',
      memberRole: 'Rôle',
      trainers: 'Encadrement',
      participants: 'Participants',
      memberCountOne: '1 membre',
      memberCountMany: '{count} membres',
      memberCountFiltered: '{shown} sur {total} membres',
      sortAscHint: 'Trié par nom, de A à Z. Cliquez pour trier de Z à A.',
      sortDescHint: 'Trié par nom, de Z à A. Cliquez pour trier de A à Z.',
      joinedOn: 'Rejoint le {date}',
      selectMember: 'Sélectionner {name}',
      selectionHint: 'Cochez des participants pour régénérer leurs mots de passe.',
      selectedCountOne: '1 sélectionné',
      selectedCountMany: '{count} sélectionnés',
      clearSelection: 'Désélectionner',
      memberActions: 'Actions pour {name}',
      regeneratePassword: 'Régénérer le mot de passe',
      removeMemberLabel: 'Retirer de la classe',
      removeMemberTitle: 'Retirer un membre',
      removeMemberConfirm: '{name} ne fera plus partie de {groupName}.',

      // Roles
      roleOwner: 'Propriétaire',
      roleManager: 'Gestionnaire',
      roleMember: 'Membre',

      // Actions
      addMember: 'Ajouter un membre',
      classRosterError: "Labinux n'a pas pu lire les apprenants de la classe.",
      addMemberArchived: 'Cette classe est archivée : elle n’accepte plus de membre. Restaurez-la depuis ses réglages.',
      removeMember: 'Retirer',
      startScenarioForClass: 'Lancer un lab pour la classe',
      startScenarioForClassHint: 'Ouvre l\'onglet Labs, d\'où un lab assigné peut être lancé pour tous les membres en une fois',

      // Modal
      addMemberTitle: 'Ajouter un membre à {groupName}',
      selectUser: 'ID utilisateur ou Email',
      selectRole: 'Sélectionner un rôle',
      cancel: 'Annuler',

      // Password Regeneration
      selectAll: 'Sélectionner tous les participants',
      regeneratePasswords: 'Régénérer les mots de passe',
      regeneratePasswordsConfirm: 'Régénérer les mots de passe de {count} participants ? Les actuels ne fonctionneront plus.',
      regeneratePasswordConfirm: 'Régénérer le mot de passe de {name} ? L\'actuel ne fonctionnera plus.',
      regeneratePasswordsError: 'Échec de la régénération des mots de passe',
      credentialsTitle: 'Nouveaux identifiants',
      password: 'Mot de passe',
      credentialsWarning: 'Ces identifiants ne seront affichés qu\'une seule fois. Veuillez les télécharger ou les copier maintenant.',
      downloadCsv: 'Télécharger CSV',
      close: 'Fermer',

      // Errors
      groupFull: 'Le groupe a atteint sa capacité maximale',

      // Loading
      loadingMembers: 'Chargement des membres...'
    }
  }
})

// Group Members composable
const groupIdRef = computed(() => props.groupId)
const currentUserIdRef = computed(() => currentUser.userId)
const groupMembersComposable = useGroupMembers({
  groupId: groupIdRef,
  currentUserId: currentUserIdRef,
  canManageMembers: computed(() => props.canEditGroup)
})

// The participants' terminals and blocks (#384): one read for the whole list,
// for the class's managers only.
const participantControls = useParticipantControls(() => props.groupId)

// Load members on mount
onMounted(async () => {
  await groupMembersComposable.loadMembers()
  if (props.canEditGroup) await participantControls.load()
})

// The right to manage can resolve after mount (the roster tells a co-trainer).
watch(() => props.canEditGroup, (canEdit) => {
  if (canEdit) participantControls.load()
})

const participantViewer = computed<ParticipantActionsViewer>(() => {
  const ownRole = groupMembersComposable.members.value.find(m => m.user_id === currentUser.userId)?.role
  return {
    userId: currentUser.userId,
    isPlatformAdmin: props.isPlatformAdmin,
    managesClass: props.isOwner || props.isOrgManager || isRoleAtLeast(ownRole, 'manager'),
    managesOrg: props.isOrgManager
  }
})

function setOrgBlock(userId: string, change: BlockChange) {
  if (props.group?.organization_id) participantControls.setOrgBlock(props.group.organization_id, userId, change)
}

// State
const showAddMemberModal = ref(false)
const selectedMemberIds = ref(new Set<string>())
const regeneratedCredentials = ref<UserCredential[]>([])
const showCredentialsModal = ref(false)
const isRegenerating = ref(false)
const error = ref('')

// A user picked in a cancelled dialog must not be added by the next one.
// The text lives here too: the modal's loading state remounts the input, and
// a failed add must still show the user it holds.
const userSearchQuery = ref('')
watch(showAddMemberModal, () => {
  groupMembersComposable.newMemberData.value.user_id = ''
  userSearchQuery.value = ''
})

// Trainers (owners, managers) are pinned above the participants. Only
// participants can be selected: a bulk password reset must never reach a
// trainer's account.
const trainers = computed(() =>
  groupMembersComposable.sortedMembers.value.filter(m => m.role !== 'member')
)
const participants = computed(() =>
  groupMembersComposable.sortedMembers.value.filter(m => m.role === 'member')
)

// Search and sort apply to the whole class (useGroupMembers); the participants
// are then paged, so the pager has no search of its own. Trainers are not paged.
const participantPages = useClientPagination({
  items: participants,
  searchFields: [],
  pageSize: 25
})
watch(
  [groupMembersComposable.memberSearchQuery, groupMembersComposable.nameSortDirection],
  () => participantPages.goToPage(1)
)
const selectableMembers = participantPages.paginatedItems

// A selection only holds participants the trainer can see: a row the search
// hides, a row on another page, or a participant promoted to trainer, leaves
// it, so the bulk bar's count is the true count and a bulk reset never
// reaches a trainer. A sort keeps the rows of the page it lands on.
// Watches the ids, not the array: a removal splices the roster in place.
watch(() => selectableMembers.value.map(m => m.user_id), (ids) => {
  const visibleIds = new Set(ids)
  const kept = [...selectedMemberIds.value].filter(id => visibleIds.has(id))
  if (kept.length !== selectedMemberIds.value.size) {
    selectedMemberIds.value = new Set(kept)
  }
})

// The bulk slot follows the roster, not the search: a search that hides every
// participant must not take the slot away and shift the list up.
const hasParticipants = computed(() =>
  groupMembersComposable.members.value.some(m => m.role === 'member')
)

const memberCountLabel = computed(() => {
  const total = groupMembersComposable.members.value.length
  const shown = groupMembersComposable.filteredMembers.value.length
  if (shown !== total) return t('groupMembers.memberCountFiltered', { shown, total })
  return total === 1 ? t('groupMembers.memberCountOne') : t('groupMembers.memberCountMany', { count: total })
})

const sortAscending = computed(() => groupMembersComposable.nameSortDirection.value === 'asc')

function toggleNameSort() {
  groupMembersComposable.nameSortDirection.value = sortAscending.value ? 'desc' : 'asc'
}

// A learner may be in several groups of the class; a group's staff
// memberships are not what the badges show.
function groupsOf(userId: string) {
  return props.subgroups.filter(g => g.members?.some(m => m.user_id === userId && m.role === 'member'))
}

function memberName(member: GroupMember) {
  return member.user?.display_name || member.user?.email || member.user_id
}

function roleLabel(role: GroupMember['role']) {
  return t(`groupMembers.role${role.charAt(0).toUpperCase() + role.slice(1)}`)
}

const columnCount = computed(() => (groupMembersComposable.canManageMembers.value ? 5 : 3))

const memberGroups = computed(() => [
  { key: 'trainers', label: t('groupMembers.trainers'), members: trainers.value, count: trainers.value.length },
  { key: 'participants', label: t('groupMembers.participants'), members: selectableMembers.value, count: participants.value.length }
].filter(g => g.count > 0))

const allSelectableSelected = computed(() => {
  if (selectableMembers.value.length === 0) return false
  return selectableMembers.value.every(m => selectedMemberIds.value.has(m.user_id))
})

const selectedCount = computed(() => selectedMemberIds.value.size)

// Expose members for parent to read member count
defineExpose({
  members: groupMembersComposable.members
})

// Methods
const handleAddMember = async () => {
  if (props.group?.is_full) {
    error.value = t('groupMembers.groupFull')
    return
  }

  const result = await groupMembersComposable.addMember()
  if (result) {
    emit('member-count-changed', 1)
    showAddMemberModal.value = false
  }
}

function toggleMemberSelection(userId: string) {
  const newSet = new Set(selectedMemberIds.value)
  if (newSet.has(userId)) {
    newSet.delete(userId)
  } else {
    newSet.add(userId)
  }
  selectedMemberIds.value = newSet
}

function toggleSelectAll() {
  if (allSelectableSelected.value) {
    selectedMemberIds.value = new Set()
  } else {
    selectedMemberIds.value = new Set(selectableMembers.value.map(m => m.user_id))
  }
}

// One participant (row menu) or the current selection (bulk bar). Like a
// removal, it asks first in a modal: it invalidates the current passwords.
// A bulk run clears the selection once done; a single one leaves it alone.
const regenerationPending = ref<{ userIds: string[]; clearsSelection: boolean } | null>(null)

// One participant: a singular dialog naming them, whichever control opened it.
const regenerationSingleName = computed(() => {
  const ids = regenerationPending.value?.userIds
  if (!ids || ids.length !== 1) return null
  const member = groupMembersComposable.members.value.find(m => m.user_id === ids[0])
  return member ? memberName(member) : ids[0]
})

function askRegeneratePasswords(userIds: string[], clearsSelection: boolean) {
  if (userIds.length === 0 || !props.group?.organization_id) return
  regenerationPending.value = { userIds, clearsSelection }
}

async function confirmRegeneratePasswords() {
  const pending = regenerationPending.value
  if (!pending || !props.group?.organization_id) return
  regenerationPending.value = null

  isRegenerating.value = true
  try {
    const response = await bulkImportService.regeneratePasswords(
      props.group.organization_id,
      props.group.id,
      pending.userIds
    )

    if (response.credentials.length > 0) {
      regeneratedCredentials.value = response.credentials
      showCredentialsModal.value = true
    }

    if (response.errors.length > 0) {
      error.value = t('groupMembers.regeneratePasswordsError')
    }

    if (pending.clearsSelection) selectedMemberIds.value = new Set()
  } catch (err: any) {
    error.value = err.response?.data?.error_message || t('groupMembers.regeneratePasswordsError')
  } finally {
    isRegenerating.value = false
  }
}

function downloadCredentialsCsv() {
  downloadCsv(credentialsCsv(regeneratedCredentials.value), `credentials-${props.group?.display_name || 'group'}.csv`)
}

// A group's learners come from its class (ocf-core !885): on a group's page,
// adding opens the class roster to choose from, not a search over every user.
const toast = useToast()
const classRoster = ref<GroupMember[] | null>(null)
const classOfGroup = computed(() => ({ ...props.group.parent_group, id: props.group.parent_group_id, members: classRoster.value ?? [] }) as ClassGroup)
const groupWithRoster = computed(() => ({ ...props.group, members: groupMembersComposable.members.value }) as ClassGroup)

async function openAddMember() {
  if (!props.group.parent_group_id) {
    showAddMemberModal.value = true
    return
  }
  try {
    classRoster.value = await fetchGroupMembers(props.group.parent_group_id)
  } catch {
    toast.error(t('groupMembers.classRosterError'))
  }
}

function classLearnerName(userId: string) {
  const member = classRoster.value?.find(m => m.user_id === userId)
  return member ? memberName(member) : userId
}

async function closeChooseLearners() {
  classRoster.value = null
  const before = groupMembersComposable.members.value.length
  await groupMembersComposable.loadMembers()
  emit('member-count-changed', groupMembersComposable.members.value.length - before)
}

// Removing a member is one click away from every row: it asks first.
const memberPendingRemoval = ref<GroupMember | null>(null)

async function confirmRemoveMember() {
  const member = memberPendingRemoval.value
  if (!member) return
  memberPendingRemoval.value = null
  const removed = await groupMembersComposable.removeMember(member)
  if (removed) emit('member-count-changed', -1)
}
</script>

<template>
  <div class="members-tab">
    <div class="members-toolbar">
      <div class="ocf-members-search">
        <i class="fas fa-search ocf-members-search__icon" aria-hidden="true"></i>
        <input
          v-model="groupMembersComposable.memberSearchQuery.value"
          type="text"
          :placeholder="t('groupMembers.searchMembers')"
          :aria-label="t('groupMembers.searchMembers')"
          class="search-input"
        />
      </div>
      <span v-if="groupMembersComposable.members.value.length > 0" class="ocf-members-count" aria-live="polite">{{ memberCountLabel }}</span>
      <div class="toolbar-actions">
        <!--
          Giving every member an environment happens on the Scenarios tab: a
          scenario is assigned to the group, then bulk-started for all members.
          This CTA only carries the teacher there — it does not start anything
          on its own.
        -->
        <slot name="toolbar-extra" />
        <router-link
          v-if="groupMembersComposable.canManageMembers.value && groupMembersComposable.members.value.length > 0"
          :to="{ name: CLASS_PAGE_NAMES.scenarios, params: { id: group.id } }"
          class="btn btn-secondary"
          data-test="bulk-scenario-link"
          :title="t('groupMembers.startScenarioForClassHint')"
        >
          <i class="fas fa-clipboard-list"></i>
          {{ t('groupMembers.startScenarioForClass') }}
        </router-link>
        <!-- An archived class takes no new member (ocf-core#491): the button
             stays where it is, disabled, and the wrapper carries the tooltip
             a disabled control cannot. -->
        <span
          v-if="groupMembersComposable.canManageMembers.value"
          class="add-member-slot"
          :title="group.archived_at ? t('groupMembers.addMemberArchived') : undefined"
          data-test="add-member-slot"
        >
          <button
            @click="openAddMember"
            class="btn btn-primary"
            :disabled="!!group.archived_at"
            data-test="add-member"
          >
            <i class="fas fa-plus"></i>
            {{ t('groupMembers.addMember') }}
          </button>
        </span>
        <AdminBadge v-if="isPlatformAdmin && !isOwner" icon-only />
      </div>
    </div>

    <!-- The bulk bar is always laid out, hidden while nothing is selected and
         overlaid by a hint: the slot keeps the bar's height in both states, so
         selecting never moves the list, whatever the screen. -->
    <div
      v-if="groupMembersComposable.canManageMembers.value && hasParticipants"
      :class="['ocf-members-bulk', { 'ocf-members-bulk--active': selectedCount > 0 }]"
      data-testid="members-bulk-bar"
    >
      <span v-if="selectedCount === 0" class="ocf-members-bulk__hint">{{ t('groupMembers.selectionHint') }}</span>
      <div class="ocf-members-bulk__actions" :aria-hidden="selectedCount === 0 ? 'true' : undefined">
        <span class="ocf-members-bulk__count">
          <i class="fas fa-check-square" aria-hidden="true"></i>
          {{ selectedCount === 1 ? t('groupMembers.selectedCountOne') : t('groupMembers.selectedCountMany', { count: selectedCount }) }}
        </span>
        <button
          type="button"
          class="btn btn-sm btn-primary"
          :disabled="isRegenerating || selectedCount === 0"
          data-testid="regenerate-passwords"
          @click="askRegeneratePasswords(Array.from(selectedMemberIds), true)"
        >
          <i class="fas fa-key" aria-hidden="true"></i>
          {{ t('groupMembers.regeneratePasswords') }}
        </button>
        <button
          type="button"
          class="btn btn-sm btn-outline-primary ocf-members-bulk__clear"
          :disabled="selectedCount === 0"
          @click="selectedMemberIds = new Set()"
        >
          {{ t('groupMembers.clearSelection') }}
        </button>
      </div>
    </div>

    <div v-if="groupMembersComposable.isLoading.value && groupMembersComposable.members.value.length === 0" class="loading-state">
      <i class="fas fa-spinner fa-spin"></i>
      <p>{{ t('groupMembers.loadingMembers') }}</p>
    </div>

    <!-- Same empty state as the other class tabs (cards-common .empty-state). -->
    <div v-else-if="groupMembersComposable.sortedMembers.value.length === 0" class="empty-state">
      <i :class="['fas', groupMembersComposable.members.value.length === 0 ? 'fa-users' : 'fa-search']"></i>
      <p>{{ groupMembersComposable.members.value.length === 0 ? t('groupMembers.noMembers') : t('groupMembers.noMatch') }}</p>
    </div>

    <table v-else class="ocf-data-table ocf-members-table">
      <thead>
        <tr>
          <th v-if="groupMembersComposable.canManageMembers.value" class="ocf-members-col-check">
            <label v-if="selectableMembers.length > 0" class="select-all-checkbox" :title="t('groupMembers.selectAll')">
              <input
                type="checkbox"
                :checked="allSelectableSelected"
                :aria-label="t('groupMembers.selectAll')"
                @change="toggleSelectAll"
              />
            </label>
          </th>
          <th :aria-sort="sortAscending ? 'ascending' : 'descending'">
            <button
              type="button"
              class="ocf-data-table__sort"
              data-testid="members-sort"
              :title="sortAscending ? t('groupMembers.sortAscHint') : t('groupMembers.sortDescHint')"
              @click="toggleNameSort"
            >
              {{ t('groupMembers.memberName') }}
              <i :class="['fas', sortAscending ? 'fa-sort-up' : 'fa-sort-down']" aria-hidden="true"></i>
            </button>
          </th>
          <th class="ocf-members-col-email">{{ t('groupMembers.memberEmail') }}</th>
          <th class="ocf-members-col-role">{{ t('groupMembers.memberRole') }}</th>
          <th v-if="groupMembersComposable.canManageMembers.value" class="ocf-members-col-actions"></th>
        </tr>
      </thead>
      <tbody
        v-for="memberGroup in memberGroups"
        :key="memberGroup.key"
        :data-testid="`members-group-${memberGroup.key}`"
      >
        <tr class="ocf-members-group">
          <th :colspan="columnCount" scope="rowgroup">
            {{ memberGroup.label }}
            <span class="ocf-members-group__count">{{ memberGroup.count }}</span>
          </th>
        </tr>
        <tr
          v-for="member in memberGroup.members"
          :key="member.id"
          :class="['ocf-member-row', { 'ocf-member-row--selected': selectedMemberIds.has(member.user_id) }]"
          data-testid="member-row"
        >
          <td v-if="groupMembersComposable.canManageMembers.value" class="ocf-members-col-check">
            <input
              v-if="member.role === 'member'"
              type="checkbox"
              class="member-checkbox"
              :checked="selectedMemberIds.has(member.user_id)"
              :aria-label="t('groupMembers.selectMember', { name: memberName(member) })"
              @change="toggleMemberSelection(member.user_id)"
            />
          </td>
          <td :title="member.joined_at ? t('groupMembers.joinedOn', { date: formatDate(member.joined_at) }) : undefined">
            <span class="ocf-member-row__name">{{ memberName(member) }}</span>
            <ParticipantStatusChips
              v-if="groupMembersComposable.canManageMembers.value"
              :participant="participantControls.participantFor(member.user_id)"
            />
            <span v-for="learnerGroup in groupsOf(member.user_id)" :key="learnerGroup.id" class="badge badge-secondary labinux-member-group" data-testid="member-group">
              <span class="labinux-member-group-icon" aria-hidden="true"><Layers :size="12" /></span>
              {{ learnerGroup.display_name }}
            </span>
            <!-- Phones have no email column: the email folds under the name. -->
            <span v-if="member.user?.display_name" class="ocf-member-row__email-inline">{{ member.user?.email }}</span>
          </td>
          <td class="ocf-members-col-email ocf-member-row__email">
            {{ member.user?.display_name ? member.user?.email : '' }}
          </td>
          <td class="ocf-members-col-role">
            <select
              v-if="groupMembersComposable.canEditMember(member)"
              v-model="member.role"
              class="form-control form-select role-select"
              :aria-label="t('groupMembers.memberRole')"
              @change="groupMembersComposable.updateMemberRole(member)"
            >
              <option v-if="isPlatformAdmin && !isOwner" value="owner">🛡️ {{ t('groupMembers.roleOwner') }}</option>
              <option v-else-if="canNameOwner" value="owner">{{ t('groupMembers.roleOwner') }}</option>
              <option value="manager">{{ t('groupMembers.roleManager') }}</option>
              <option value="member">{{ t('groupMembers.roleMember') }}</option>
            </select>
            <span v-else-if="member.role !== 'member'" :class="['ocf-member-row__role', `ocf-member-row__role--${member.role}`]">
              {{ roleLabel(member.role) }}
            </span>
          </td>
          <td v-if="groupMembersComposable.canManageMembers.value" class="ocf-members-col-actions">
            <span class="member-actions">
              <ParticipantActionsMenu
                :group-id="groupId"
                :organization-id="group.organization_id"
                :participant="participantControls.participantFor(member.user_id)"
                :participant-role="member.role"
                :viewer="participantViewer"
                context="members"
                :busy="participantControls.pendingUserId.value === member.user_id"
                :trigger-label="t('groupMembers.memberActions', { name: memberName(member) })"
                @stop-sessions="participantControls.stopSessions($event)"
                @set-network="(userId, enabled) => participantControls.setNetwork(userId, enabled)"
                @set-class-block="(userId, change) => participantControls.setClassBlock(userId, change)"
                @set-org-block="setOrgBlock"
              >
                <template v-if="member.role === 'member' || groupMembersComposable.canRemoveMember(member)" #default>
                  <button
                    v-if="member.role === 'member'"
                    type="button"
                    class="ocf-dropdown-item"
                    data-testid="member-regenerate-password"
                    :disabled="isRegenerating"
                    @click="askRegeneratePasswords([member.user_id], false)"
                  >
                    <i class="fas fa-key"></i>
                    <span>{{ t('groupMembers.regeneratePassword') }}</span>
                  </button>
                  <button
                    v-if="groupMembersComposable.canRemoveMember(member)"
                    type="button"
                    class="ocf-dropdown-item ocf-dropdown-item--danger"
                    data-testid="member-remove"
                    @click="memberPendingRemoval = member"
                  >
                    <i class="fas fa-user-minus"></i>
                    <span>{{ t('groupMembers.removeMemberLabel') }}</span>
                  </button>
                </template>
              </ParticipantActionsMenu>
            </span>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Below the table: paging never moves the rows above. -->
    <ClientPager
      :current-page="participantPages.currentPage.value"
      :total-pages="participantPages.totalPages.value"
      :total-items="participantPages.totalItems.value"
      :showing-from="participantPages.showingFrom.value"
      :showing-to="participantPages.showingTo.value"
      testid-prefix="members"
      @previous="participantPages.previousPage"
      @next="participantPages.nextPage"
    />

    <ChooseLearnersDialog
      v-if="classRoster"
      :visible="true"
      :group="groupWithRoster"
      :class-group="classOfGroup"
      :name-of="classLearnerName"
      @close="closeChooseLearners"
    />

    <!-- Add Member Modal -->
    <BaseModal
      :visible="showAddMemberModal"
      :title="t('groupMembers.addMemberTitle', { groupName: group?.display_name })"
      size="medium"
      :is-loading="groupMembersComposable.isLoading.value"
      :show-default-footer="true"
      :confirm-text="t('groupMembers.addMember')"
      :cancel-text="t('groupMembers.cancel')"
      @confirm="handleAddMember"
      @close="showAddMemberModal = false"
    >
      <form @submit.prevent="handleAddMember">
        <div class="form-group">
          <label>{{ t('groupMembers.selectUser') }}</label>
          <UserSearchInput
            v-model="groupMembersComposable.newMemberData.value.user_id"
            v-model:query="userSearchQuery"
            :placeholder="t('groupMembers.userEmailPlaceholder')"
          />
          <small class="form-text text-muted">
            Search and select the user to add to this group
          </small>
        </div>
        <div class="form-group">
          <label>{{ t('groupMembers.selectRole') }}</label>
          <select v-model="groupMembersComposable.newMemberData.value.role" class="form-control">
            <option value="member">{{ t('groupMembers.roleMember') }}</option>
            <option value="manager">{{ t('groupMembers.roleManager') }}</option>
            <option v-if="isPlatformAdmin && !isOwner" value="owner">🛡️ {{ t('groupMembers.roleOwner') }}</option>
            <option v-else-if="canNameOwner" value="owner">{{ t('groupMembers.roleOwner') }}</option>
          </select>
        </div>
        <div v-if="groupMembersComposable.error.value" class="alert alert-danger">
          {{ groupMembersComposable.error.value }}
        </div>
      </form>
    </BaseModal>

    <!-- Credentials Modal -->
    <BaseModal
      :visible="showCredentialsModal"
      :title="t('groupMembers.credentialsTitle')"
      @close="showCredentialsModal = false"
      size="large"
    >
      <div class="credentials-content">
        <div class="credentials-warning">
          <i class="fas fa-exclamation-triangle"></i>
          {{ t('groupMembers.credentialsWarning') }}
        </div>
        <table class="credentials-table">
          <thead>
            <tr>
              <th>{{ t('groupMembers.memberEmail') }}</th>
              <th>{{ t('groupMembers.password') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cred in regeneratedCredentials" :key="cred.email">
              <td>{{ cred.email }}</td>
              <td class="password-cell">{{ cred.password }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <button @click="downloadCredentialsCsv" class="btn btn-primary">
          <i class="fas fa-download"></i>
          {{ t('groupMembers.downloadCsv') }}
        </button>
        <button @click="showCredentialsModal = false" class="btn btn-secondary">
          {{ t('groupMembers.close') }}
        </button>
      </template>
    </BaseModal>

    <!-- Password Regeneration Confirmation -->
    <BaseModal
      :visible="!!regenerationPending"
      :title="regenerationSingleName ? t('groupMembers.regeneratePassword') : t('groupMembers.regeneratePasswords')"
      size="small"
      @close="regenerationPending = null"
    >
      <p v-if="regenerationPending" class="ocf-members-confirm">
        {{ regenerationSingleName
          ? t('groupMembers.regeneratePasswordConfirm', { name: regenerationSingleName })
          : t('groupMembers.regeneratePasswordsConfirm', { count: regenerationPending.userIds.length }) }}
      </p>
      <template #footer>
        <button type="button" class="btn btn-danger" data-testid="regenerate-confirm" @click="confirmRegeneratePasswords">
          {{ regenerationSingleName ? t('groupMembers.regeneratePassword') : t('groupMembers.regeneratePasswords') }}
        </button>
        <button type="button" class="btn btn-secondary" data-testid="regenerate-cancel" @click="regenerationPending = null">
          {{ t('groupMembers.cancel') }}
        </button>
      </template>
    </BaseModal>

    <!-- Remove Member Confirmation -->
    <BaseModal
      :visible="!!memberPendingRemoval"
      :title="t('groupMembers.removeMemberTitle')"
      size="small"
      @close="memberPendingRemoval = null"
    >
      <p v-if="memberPendingRemoval" class="ocf-members-confirm">
        {{ t('groupMembers.removeMemberConfirm', { name: memberName(memberPendingRemoval), groupName: group?.display_name }) }}
      </p>
      <template #footer>
        <button type="button" class="btn btn-danger" data-testid="member-remove-confirm" @click="confirmRemoveMember">
          {{ t('groupMembers.removeMember') }}
        </button>
        <button type="button" class="btn btn-secondary" data-testid="member-remove-cancel" @click="memberPendingRemoval = null">
          {{ t('groupMembers.cancel') }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
/* Members Tab — toolbar and search follow EntityTable / the class tabs. */
.members-toolbar {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-md);
  flex-wrap: wrap;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-left: auto;
}

.ocf-members-search {
  position: relative;
  flex: 1;
  min-width: 200px;
  max-width: 400px;
}

/* Search: GroupCommandHistory's search box, the class tabs' only one. */
.ocf-members-search__icon {
  position: absolute;
  left: var(--spacing-sm);
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: var(--spacing-xs) var(--spacing-md) var(--spacing-xs) calc(var(--spacing-sm) + 20px);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  outline: none;
  transition: border-color var(--transition-fast);
}

.search-input:focus {
  border-color: var(--color-primary);
}

.search-input::placeholder {
  color: var(--color-text-muted);
}

.ocf-members-count {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--spacing-2xl);
  gap: var(--spacing-md);
  color: var(--color-text-secondary);
}

.loading-state i {
  font-size: var(--font-size-2xl);
  color: var(--color-primary);
}

/* Bulk bar: AssignmentResultsView's bulk-actions bar, in a slot that is
   always there so selecting never moves the list. */
.ocf-members-bulk {
  position: relative;
  margin-bottom: var(--spacing-sm);
  padding: var(--spacing-xs) var(--spacing-md);
  border: var(--border-width-thin) dashed var(--color-border-light);
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-sm);
}

.ocf-members-bulk--active {
  background: var(--color-primary-bg);
  border: var(--border-width-thin) solid var(--color-primary-border);
  color: var(--color-primary);
}

.ocf-members-bulk__actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.ocf-members-bulk:not(.ocf-members-bulk--active) .ocf-members-bulk__actions {
  visibility: hidden;
}

.ocf-members-bulk__hint {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  padding: 0 var(--spacing-md);
  color: var(--color-text-muted);
}

.ocf-members-bulk__count {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-weight: var(--font-weight-semibold);
}

.ocf-members-bulk__clear {
  margin-left: auto;
}

/* Member table: .ocf-data-table (tables-common.css) carries the look; these
   rules only size the columns and mark the trainer / participant groups. */
.ocf-members-table {
  table-layout: fixed;
}

.ocf-members-col-check {
  width: 2.75rem;
}

.ocf-members-col-role {
  width: 10rem;
}

.ocf-members-col-actions {
  width: 3.5rem;
  text-align: right;
}

/* The ⋯ trigger (.btn-icon) sets the row height; a tighter cell padding
   keeps rows near 40px. */
.ocf-members-table td {
  padding-top: var(--spacing-xs);
  padding-bottom: var(--spacing-xs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ocf-members-table td.ocf-members-col-actions {
  overflow: visible;
}

.ocf-members-table .ocf-members-group th {
  padding-top: var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  background: none;
}

.ocf-members-table tbody .ocf-members-group:hover {
  background: none;
}

.ocf-members-group__count {
  margin-left: var(--spacing-xs);
  font-weight: var(--font-weight-normal);
  color: var(--color-text-muted);
}

.ocf-members-table .ocf-member-row--selected,
.ocf-members-table .ocf-member-row--selected:hover {
  background-color: var(--color-primary-bg);
}

.ocf-member-row--selected td:first-child {
  box-shadow: inset 3px 0 0 var(--color-primary);
}

.ocf-members-col-check input,
.select-all-checkbox {
  display: flex;
  margin: 0;
  cursor: pointer;
}

.ocf-member-row__name {
  font-weight: var(--font-weight-medium);
}

.labinux-member-group {
  display: inline-flex;
  align-items: center;
  margin-left: var(--spacing-sm);
  gap: var(--spacing-xs);
}

/* A fixed box: every badge's name starts at the same place. */
.labinux-member-group-icon {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 14px;
  height: 14px;
}

.ocf-member-row__email {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.ocf-member-row__email-inline {
  display: none;
}

/* A role read lines up with a role edited: same left inset as the select. */
.ocf-member-row__role {
  padding-left: calc(var(--spacing-sm) + var(--border-width-thin));
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.ocf-member-row__role--owner {
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* The design-system select, compact for a table row and quiet until the
   pointer or focus reaches it. It saves on change. */
.form-control.role-select {
  padding: var(--spacing-2xs) 2rem var(--spacing-2xs) var(--spacing-sm);
  background-position: right var(--spacing-sm) center;
  font-size: var(--font-size-sm);
  border-color: transparent;
}

.form-control.role-select:hover {
  border-color: var(--color-border-medium);
}

.form-control.role-select:focus {
  border-color: var(--color-primary);
}

.ocf-members-confirm {
  margin: 0;
  color: var(--color-text-primary);
}

/* Credentials */
.credentials-warning {
  background: var(--color-warning-light, rgba(245, 158, 11, 0.1));
  border: 1px solid var(--color-warning, #f59e0b);
  border-radius: var(--border-radius-md);
  padding: 1rem;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--color-warning-text, var(--color-text-primary));
}

.credentials-warning i {
  color: var(--color-warning, #f59e0b);
  font-size: 1.25rem;
}

.credentials-table {
  width: 100%;
  border-collapse: collapse;
}

.credentials-table th,
.credentials-table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--color-border);
}

.credentials-table th {
  font-weight: 600;
  color: var(--color-text-secondary);
  font-size: 0.875rem;
}

.password-cell {
  font-family: monospace;
  background: var(--color-background-secondary);
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
}

.credentials-content {
  max-height: 400px;
  overflow-y: auto;
}

/* Form Styles */
.form-group {
  margin-bottom: var(--spacing-md);
}

.form-group label {
  display: block;
  margin-bottom: var(--spacing-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.form-control {
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1px solid var(--color-border-medium);
  border-radius: var(--border-radius-md);
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
}

.form-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-top: var(--spacing-xs);
}

.text-muted {
  color: var(--color-text-muted);
  font-style: italic;
}

.alert {
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-md);
  margin-top: var(--spacing-md);
}

.alert-danger {
  background-color: var(--color-danger-bg);
  color: var(--color-danger-text);
  border: 1px solid var(--color-danger-border);
}

/* Phones: the email column folds under the name; the bulk slot reserves
   two lines (count and clear, then the action) in every state. */
@media (max-width: 768px) {
  .ocf-members-search {
    flex-basis: 100%;
    max-width: none;
  }

  .toolbar-actions {
    flex-wrap: wrap;
    margin-left: 0;
  }

  .ocf-members-bulk__actions {
    flex-wrap: wrap;
    row-gap: var(--spacing-xs);
  }

  .ocf-members-bulk .btn-primary {
    order: 3;
    white-space: nowrap;
  }

  .ocf-members-table {
    table-layout: auto;
  }

  .ocf-members-table .ocf-members-col-email {
    display: none;
  }

  /* Wide enough for « Gestionnaire » with the chevron, at the phone's
     smaller root font size. */
  .ocf-members-table .ocf-members-col-role {
    width: 9.5rem;
  }

  .form-control.role-select {
    padding-right: 1.5rem;
    background-position: right var(--spacing-xs) center;
  }

  .ocf-members-table th,
  .ocf-members-table td {
    padding-left: var(--spacing-sm);
    padding-right: var(--spacing-sm);
  }

  .ocf-member-row__email-inline {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
  }
}
</style>
