<!-- The current members of an organisation (board 457, Members): search, the
     table, and the actions the person's rank allows (utils/roles.ts). -->
<template>
  <section class="labinux-panel labinux-members" :aria-label="t('membersTable.label')">
    <label for="members-search" class="ocf-sr-only">{{ t('membersTable.search') }}</label>
    <input id="members-search" v-model="search" type="search" class="labinux-input labinux-members-search" :placeholder="t('membersTable.searchPlaceholder')" />

    <div class="labinux-table-scroll">
      <table class="labinux-table labinux-members-table">
        <thead>
          <tr>
            <th scope="col">{{ t('membersTable.member') }}</th>
            <th scope="col">{{ t('membersTable.role') }}</th>
            <th scope="col">{{ t('membersTable.classes') }}</th>
            <th scope="col">{{ t('membersTable.since') }}</th>
            <th scope="col"><span class="ocf-sr-only">{{ t('membersTable.actions') }}</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="member in shown" :key="member.id" data-testid="member-row">
            <td>
              <strong class="labinux-members-name">{{ memberName(member) }}</strong>
              <span class="labinux-members-email">{{ member.user?.email }}</span>
            </td>
            <td>
              <template v-if="canActOnMember(actor, member.role)">
                <label :for="`role-${member.id}`" class="ocf-sr-only">{{ t('membersTable.roleOf', { name: memberName(member) }) }}</label>
                <select :id="`role-${member.id}`" :value="member.role" class="labinux-input labinux-members-role" :disabled="busy === member.id" @change="changeRole(member, ($event.target as HTMLSelectElement).value)">
                  <option v-for="role in rolesToChangeTo(actor)" :key="role" :value="role">{{ roleLabel(role) }}</option>
                </select>
              </template>
              <span v-else class="labinux-members-fixed">{{ roleLabel(member.role) }}</span>
            </td>
            <td>{{ classesOf(member.user_id).map(c => c.display_name || c.name).join(', ') || '—' }}</td>
            <td>{{ formatDate(member.joined_at) }}</td>
            <td>
              <div class="labinux-table-actions">
                <button v-if="canActOnMember(actor, member.role)" type="button" class="labinux-btn is-small is-destructive" data-testid="member-remove" @click="toRemove = member">
                  {{ t('membersTable.remove') }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="labinux-members-shown" data-testid="members-shown">
      {{ t('membersTable.shown', { shown: shown.length, total: matching.length }, matching.length) }}
      <template v-if="shown.length < matching.length">
        · <button type="button" class="labinux-members-more" data-testid="members-more" @click="limit += PAGE_SIZE">{{ t('membersTable.more') }}</button>
      </template>
    </p>

    <BaseModal
      :visible="!!toRemove"
      role="alertdialog"
      size="small"
      :title="t('membersTable.removeTitle', { name: toRemove ? memberName(toRemove) : '' })"
      @close="toRemove = null"
    >
      <p class="labinux-members-dialog-text">{{ t('membersTable.removeText', { organization: organizationName }) }}</p>
      <template #footer>
        <button type="button" class="labinux-btn" @click="toRemove = null">{{ t('membersTable.cancel') }}</button>
        <button type="button" class="labinux-btn is-danger" :disabled="!!busy" data-testid="member-remove-confirm" @click="remove">{{ t('membersTable.remove') }}</button>
      </template>
    </BaseModal>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import axios from 'axios'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import { useToast } from '../../composables/useToast'
import { useOrganizationRoleLabel } from '../../composables/useOrganizationRoleLabel'
import { memberName } from '../../composables/useOrganizationMembers'
import { useCurrentUserStore } from '../../stores/currentUser'
import { usePermissionsStore } from '../../stores/permissions'
import { canActOnMember, rolesToChangeTo } from '../../utils/roles'
import { extractErrorMessage } from '../../utils/formatters'
import type { OrganizationMember } from '../../types'

const PAGE_SIZE = 10

const props = defineProps<{
  members: OrganizationMember[]
  actor: { canManage: boolean, isOwner: boolean, role: string | null }
  organizationName: string
  classesOf: (userId: string) => Array<{ name: string, display_name?: string }>
}>()
const emit = defineEmits<{ changed: [] }>()

const { t } = useTranslations({
  en: {
    membersTable: {
      label: 'Current members',
      search: 'Find a member',
      searchPlaceholder: 'Search by name or address',
      member: 'Member',
      role: 'Role',
      classes: 'Classes',
      since: 'Member since',
      actions: 'Actions',
      roleOf: 'Role of {name}',
      remove: 'Remove',
      shown: '{shown} member shown of {total} | {shown} members shown of {total}',
      more: 'Show the next ones',
      removeTitle: 'Remove {name}?',
      removeText: 'This person will no longer reach the classes or the labs of {organization}. Their Labinux account is not deleted.',
      cancel: 'Cancel',
      roleChanged: 'The role is changed.',
      roleError: 'Labinux could not change the role.',
      removed: 'The member is removed.',
      removeError: 'Labinux could not remove the member.'
    }
  },
  fr: {
    membersTable: {
      label: 'Membres actuels',
      search: 'Chercher un membre',
      searchPlaceholder: 'Chercher par nom ou adresse',
      member: 'Membre',
      role: 'Rôle',
      classes: 'Classes',
      since: 'Membre depuis le',
      actions: 'Actions',
      roleOf: 'Rôle de {name}',
      remove: 'Retirer',
      shown: '{shown} membre affiché sur {total} | {shown} membres affichés sur {total}',
      more: 'Afficher les suivants',
      removeTitle: 'Retirer {name} ?',
      removeText: "Cette personne n'aura plus accès aux classes ni aux labs de {organization}. Son compte Labinux n'est pas supprimé.",
      cancel: 'Annuler',
      roleChanged: 'Le rôle est changé.',
      roleError: "Labinux n'a pas pu changer le rôle.",
      removed: 'Le membre est retiré.',
      removeError: "Labinux n'a pas pu retirer le membre."
    }
  }
})

const { formatDate } = useFormatters()
const { roleLabel } = useOrganizationRoleLabel()
const toast = useToast()

const search = ref('')
const limit = ref(PAGE_SIZE)
const toRemove = ref<OrganizationMember | null>(null)
const busy = ref('')

const matching = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return props.members
  return props.members.filter(m => `${memberName(m)} ${m.user?.email ?? ''}`.toLowerCase().includes(query))
})
const shown = computed(() => matching.value.slice(0, limit.value))
watch(search, () => { limit.value = PAGE_SIZE })

async function changeRole(member: OrganizationMember, role: string) {
  busy.value = member.id
  try {
    await axios.patch(`/organization-members/${member.id}`, { role })
    toast.success(t('membersTable.roleChanged'))
    // Changing one's own role changes what one may do here, and the menu does
    // not re-ask on its own.
    if (member.user_id === useCurrentUserStore().userId) await usePermissionsStore().refreshEntitlements()
  } catch (err) {
    toast.error(extractErrorMessage(err, t('membersTable.roleError')))
  } finally {
    busy.value = ''
    // Read the list again either way: a refused change puts the old role back.
    emit('changed')
  }
}

async function remove() {
  const member = toRemove.value
  if (!member) return
  busy.value = member.id
  try {
    await axios.delete(`/organization-members/${member.id}`)
    toast.success(t('membersTable.removed'))
    emit('changed')
  } catch (err) {
    toast.error(extractErrorMessage(err, t('membersTable.removeError')))
  } finally {
    busy.value = ''
    toRemove.value = null
  }
}
</script>

<style scoped>
.labinux-members {
  gap: 12px;
  padding: 18px 24px 8px;
}

.labinux-members-search {
  max-width: 360px;
}

.labinux-members-table {
  min-width: 640px;
}

.labinux-members-name {
  display: block;
  color: var(--color-text-primary);
}

.labinux-members-email {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.labinux-members-fixed {
  color: var(--color-text-primary);
}

.labinux-members-role {
  width: auto;
  height: 40px;
  font-size: var(--font-size-control);
}

.labinux-members-shown {
  margin: 0;
  padding: 6px 0 10px;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-members-more {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-link);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.labinux-members-dialog-text {
  margin: 0;
  color: var(--color-text-secondary);
}
</style>
