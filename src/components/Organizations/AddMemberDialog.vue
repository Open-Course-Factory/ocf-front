<!-- Ajouter un membre (board 457, Members "add"): an existing account, found
     by its address, with a role the person may give (utils/roles.ts). -->
<template>
  <BaseModal :visible="visible" :title="t('addMember.title')" size="medium" @close="$emit('close')">
    <div class="labinux-form">
      <div class="labinux-field">
        <label for="add-member-email" class="labinux-field-label">{{ t('addMember.email') }}</label>
        <UserSearchInput id="add-member-email" v-model="userId" v-model:email="email" :placeholder="t('addMember.emailPlaceholder')" />
        <span class="labinux-field-help">{{ t('addMember.emailHelp') }}</span>
      </div>
      <div class="labinux-field">
        <label for="add-member-role" class="labinux-field-label">{{ t('addMember.role') }}</label>
        <select id="add-member-role" v-model="role" class="labinux-input">
          <option v-for="option in roles" :key="option" :value="option">{{ roleLabel(option) }}</option>
        </select>
      </div>
      <p class="labinux-panel-intro">{{ t('addMember.wholeClass') }}</p>
      <p v-if="error" class="labinux-field-help is-error" role="alert">{{ error }}</p>
    </div>

    <template #footer>
      <button type="button" class="labinux-btn" @click="$emit('close')">{{ t('addMember.cancel') }}</button>
      <button type="button" class="labinux-btn is-primary" :disabled="!userId || isAdding" data-testid="add-member-confirm" @click="add">{{ t('addMember.add') }}</button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import axios from 'axios'
import BaseModal from '../Modals/BaseModal.vue'
import UserSearchInput from '../Common/UserSearchInput.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { useOrganizationRoleLabel } from '../../composables/useOrganizationRoleLabel'
import { rolesToAdd } from '../../utils/roles'
import { extractErrorMessage, isUnknownMemberEmail, memberToAdd } from '../../utils/formatters'

const props = defineProps<{ visible: boolean, organizationId: string, actor: { isOwner: boolean, role: string | null } }>()
const emit = defineEmits<{ close: [], added: [] }>()

const { t } = useTranslations({
  en: {
    addMember: {
      title: 'Add a member',
      email: 'Email address',
      emailPlaceholder: 'Their full address',
      emailHelp: 'The person needs a Labinux account. To add someone who has none, import a file.',
      role: 'Role',
      wholeClass: 'To add a whole class, import a file instead.',
      cancel: 'Cancel',
      add: 'Add',
      added: 'The member is added.',
      error: 'Labinux could not add the member.',
      noUserFound: 'No user found'
    }
  },
  fr: {
    addMember: {
      title: 'Ajouter un membre',
      email: 'Adresse e-mail',
      emailPlaceholder: 'Son adresse complète',
      emailHelp: "La personne doit avoir un compte Labinux. Pour ajouter quelqu'un qui n'en a pas, importez un fichier.",
      role: 'Rôle',
      wholeClass: 'Pour ajouter une classe entière, importez plutôt un fichier.',
      cancel: 'Annuler',
      add: 'Ajouter',
      added: 'Le membre est ajouté.',
      error: "Labinux n'a pas pu ajouter le membre.",
      noUserFound: 'Aucun utilisateur trouvé'
    }
  }
})

const { roleLabel } = useOrganizationRoleLabel()
const toast = useToast()
const roles = computed(() => rolesToAdd(props.actor))

const userId = ref('')
const email = ref('')
const role = ref('member')
const isAdding = ref(false)
const error = ref('')

// Each opening starts empty: a pick made before a cancel is never added.
watch(() => props.visible, open => {
  if (!open) return
  userId.value = ''
  email.value = ''
  role.value = 'member'
  error.value = ''
})

async function add() {
  isAdding.value = true
  error.value = ''
  try {
    await axios.post('/organization-members', { organization_id: props.organizationId, ...memberToAdd(userId.value, email.value), role: role.value })
    toast.success(t('addMember.added'))
    emit('added')
  } catch (err) {
    error.value = isUnknownMemberEmail(err) ? t('addMember.noUserFound') : extractErrorMessage(err, t('addMember.error'))
  } finally {
    isAdding.value = false
  }
}
</script>
