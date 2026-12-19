<!-- Supprimer l'organisation (board 457, Settings "delete"): the owner only,
     after typing the organisation's name. -->
<template>
  <section class="labinux-panel is-danger labinux-delete-org" aria-labelledby="delete-org-title">
    <div class="labinux-delete-org-text">
      <h2 id="delete-org-title" class="labinux-panel-title">{{ t('deleteOrganization.title') }}</h2>
      <p class="labinux-panel-intro">{{ t('deleteOrganization.intro') }}</p>
    </div>
    <button type="button" class="labinux-btn is-destructive" data-testid="org-delete" @click="open">
      {{ t('deleteOrganization.title') }}<AdminBadge v-if="showAdminBadge" icon-only />
    </button>

    <BaseModal :visible="isOpen" role="alertdialog" size="small" :title="t('deleteOrganization.confirmTitle', { name })" @close="isOpen = false">
      <div class="labinux-form">
        <p class="labinux-delete-org-warning">{{ t('deleteOrganization.confirmText', { n: classCount }, classCount) }}</p>
        <div class="labinux-field">
          <label for="delete-org-confirm" class="labinux-field-label">{{ t('deleteOrganization.typeName') }}</label>
          <input id="delete-org-confirm" v-model="typed" type="text" class="labinux-input" autocomplete="off" data-testid="org-delete-name" />
        </div>
      </div>
      <template #footer>
        <button type="button" class="labinux-btn" @click="isOpen = false">{{ t('deleteOrganization.cancel') }}</button>
        <button type="button" class="labinux-btn is-danger" :disabled="typed.trim() !== name || isDeleting" data-testid="org-delete-confirm" @click="remove">
          {{ t('deleteOrganization.confirm') }}
        </button>
      </template>
    </BaseModal>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { useOrganizationsStore } from '../../stores/organizations'
import { extractErrorMessage } from '../../utils/formatters'
import { organizationName } from '../../utils/organizationName'
import type { Organization } from '../../types'

const props = defineProps<{ organization: Organization, showAdminBadge: boolean }>()
const emit = defineEmits<{ deleted: [] }>()

const { t } = useTranslations({
  en: {
    deleteOrganization: {
      title: 'Delete the organisation',
      intro: 'Its classes, its labs and its reports will be deleted. The accounts of its members are not deleted.',
      confirmTitle: 'Delete {name}?',
      confirmText: 'Its labs and their reports will be deleted. Download the reports you need first. | Its class, its labs and their reports will be deleted. Download the reports you need first. | Its {n} classes, its labs and their reports will be deleted. Download the reports you need first.',
      typeName: "Type the organisation's name to confirm",
      cancel: 'Cancel',
      confirm: 'Delete',
      error: 'Labinux could not delete the organisation.'
    }
  },
  fr: {
    deleteOrganization: {
      title: "Supprimer l'organisation",
      intro: 'Ses classes, ses labs et ses rapports seront supprimés. Les comptes de ses membres ne sont pas supprimés.',
      confirmTitle: 'Supprimer {name} ?',
      confirmText: "Ses labs et leurs rapports seront supprimés. Téléchargez d'abord les rapports dont vous avez besoin. | Sa classe, ses labs et leurs rapports seront supprimés. Téléchargez d'abord les rapports dont vous avez besoin. | Ses {n} classes, ses labs et leurs rapports seront supprimés. Téléchargez d'abord les rapports dont vous avez besoin.",
      typeName: "Tapez le nom de l'organisation pour confirmer",
      cancel: 'Annuler',
      confirm: 'Supprimer',
      error: "Labinux n'a pas pu supprimer l'organisation."
    }
  }
})

const organizationsStore = useOrganizationsStore()
const toast = useToast()
const name = computed(() => organizationName(props.organization))
const classCount = computed(() => props.organization.group_count ?? 0)
const isOpen = ref(false)
const isDeleting = ref(false)
const typed = ref('')

function open() {
  typed.value = ''
  isOpen.value = true
}

async function remove() {
  isDeleting.value = true
  try {
    await organizationsStore.deleteOrganization(props.organization.id)
    isOpen.value = false
    emit('deleted')
  } catch (err) {
    toast.error(extractErrorMessage(err, t('deleteOrganization.error')))
  } finally {
    isDeleting.value = false
  }
}
</script>

<style scoped>
.labinux-delete-org {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
}

.labinux-delete-org-text {
  flex: 1 1 420px;
}

.labinux-delete-org-warning {
  margin: 0;
  color: var(--color-text-secondary);
}
</style>
