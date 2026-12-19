<!-- "Modifier les rôles" (board 460, Users, decision 6): a user's role in each
     organisation and each class, saved with one button. The endpoints are per
     membership, so the dialog sends one PATCH per changed role; a failure
     stops nothing else, the roles that went through stay, and the dialog
     stays open with the error. -->
<template>
  <BaseModal
    :visible="!!user"
    :title="t('adminUserRoles.title', { name: user ? user.display_name || user.username : '' })"
    size="medium"
    :is-loading="saving"
    @close="close"
  >
    <table v-if="rows.length" class="labinux-admin-roles">
      <tbody>
        <tr v-for="row in rows" :key="row.key">
          <td>
            <span class="labinux-admin-roles-name">{{ row.name }}</span>
            <span class="labinux-admin-roles-muted">{{ row.kind === 'org' ? t('adminUserRoles.organization') : t('adminUserRoles.class') }}</span>
          </td>
          <td>
            <label :for="`role-${row.id}`" class="ocf-sr-only">{{ t('adminUserRoles.roleIn', { name: row.name }) }}</label>
            <select :id="`role-${row.id}`" v-model="draft[row.key]" class="labinux-input" :data-testid="`role-${row.id}`">
              <option v-for="role in row.roles" :key="role" :value="role">
                {{ row.kind === 'org' ? roleLabel(role) : classRoleLabel(role) }}
              </option>
            </select>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="labinux-admin-roles-muted">{{ t('adminUserRoles.none') }}</p>
    <p class="labinux-admin-roles-muted">{{ t('adminUserRoles.hint') }}</p>
    <p v-if="error" class="labinux-notice is-danger" role="alert">
      <CircleAlert :size="18" aria-hidden="true" />{{ error }}
    </p>
    <template #footer>
      <button type="button" class="labinux-btn" :disabled="saving" @click="close">{{ t('adminUserRoles.cancel') }}</button>
      <button type="button" class="labinux-btn is-primary" :disabled="saving || !rows.length" data-testid="user-roles-save" @click="save">
        {{ t('adminUserRoles.save') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { CircleAlert } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { useAdminUserError } from '../../composables/useAdminUserError'
import { useOrganizationRoleLabel } from '../../composables/useOrganizationRoleLabel'
import { useClassRoleLabel } from '../../composables/useClassRoleLabel'
import { useMembershipOrgName } from '../../composables/useMembershipOrgName'
import { adminUsersService, type AdminUserListing } from '../../services/admin/usersService'
import { organizationService } from '../../services/domain/organization'
import type { MemberRole } from '../../types'
import BaseModal from './BaseModal.vue'

const props = defineProps<{ user: AdminUserListing | null }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const { t } = useTranslations({
  en: {
    adminUserRoles: {
      title: 'Roles of {name}',
      organization: 'Organization',
      class: 'Class',
      roleIn: 'Role in {name}',
      none: 'This user belongs to no organization and no class.',
      hint: 'Labinux saves the roles when you click "Save".',
      cancel: 'Cancel',
      save: 'Save',
      error: 'Labinux could not save every role.'
    }
  },
  fr: {
    adminUserRoles: {
      title: 'Rôles de {name}',
      organization: 'Organisation',
      class: 'Classe',
      roleIn: 'Rôle dans {name}',
      none: 'Cet utilisateur n\'appartient à aucune organisation ni à aucune classe.',
      hint: 'Labinux enregistre les rôles quand vous cliquez sur "Enregistrer".',
      cancel: 'Annuler',
      save: 'Enregistrer',
      error: 'Labinux n\'a pas pu enregistrer tous les rôles.'
    }
  }
})

const describeError = useAdminUserError()
const { roleLabel } = useOrganizationRoleLabel()
const { classRoleLabel } = useClassRoleLabel()
const { membershipOrgName } = useMembershipOrgName()

const ORG_ROLES: MemberRole[] = ['member', 'teacher', 'manager', 'owner']
const CLASS_ROLES = ['member', 'manager', 'owner']

const draft = reactive<Record<string, string>>({})
const saving = ref(false)
const error = ref('')

const rows = computed(() => {
  const user = props.user
  if (!user) return []
  return [
    ...user.organizations.map((org) => ({ key: `org:${org.id}`, id: org.id, kind: 'org' as const, name: membershipOrgName(org), roles: ORG_ROLES, membership: org })),
    ...user.groups.map((group) => ({ key: `class:${group.id}`, id: group.id, kind: 'class' as const, name: group.name, roles: CLASS_ROLES, membership: group }))
  ]
})

// Each opening starts from the user's current roles.
watch(() => props.user, () => {
  error.value = ''
  for (const key of Object.keys(draft)) delete draft[key]
  for (const row of rows.value) draft[row.key] = row.membership.role
}, { immediate: true })

function close() {
  if (!saving.value) emit('close')
}

async function save() {
  const user = props.user
  if (!user) return
  saving.value = true
  error.value = ''
  for (const row of rows.value) {
    const role = draft[row.key]
    if (role === row.membership.role) continue
    try {
      if (row.kind === 'org') await organizationService.updateMemberRole(row.id, user.id, role as MemberRole)
      else await adminUsersService.updateGroupMemberRole(row.membership.member_id, role)
      row.membership.role = role as MemberRole
    } catch (err: any) {
      error.value = describeError(err, t('adminUserRoles.error'))
    }
  }
  saving.value = false
  if (!error.value) emit('saved')
}
</script>

<style scoped>
.labinux-admin-roles {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

.labinux-admin-roles td {
  padding: 10px 0;
  border-bottom: var(--border-width-thin) solid var(--color-bg-tertiary);
  vertical-align: middle;
}

.labinux-admin-roles td + td {
  width: 220px;
  text-align: right;
}

.labinux-admin-roles-name {
  display: block;
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-admin-roles-muted {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
