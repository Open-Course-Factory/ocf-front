<!-- The question asked before a session and its disk are deleted for good. -->
<template>
  <BaseModal
    :visible="visible"
    :title="t('sessionDeleteModal.title')"
    :title-icon="Trash2"
    size="small"
    @close="emit('cancel')"
  >
    <p>{{ t('sessionDeleteModal.body') }}</p>
    <div class="alert alert-danger delete-warning" data-testid="delete-warning">
      <TriangleAlert :size="16" aria-hidden="true" />
      <span>{{ t('sessionDeleteModal.warning') }}</span>
    </div>

    <template #footer>
      <button type="button" class="btn btn-danger" data-testid="confirm-delete-cta" :disabled="deleting" @click="emit('confirm')">
        <Trash2 :size="16" aria-hidden="true" />
        {{ t('sessionDeleteModal.confirm') }}
      </button>
      <button type="button" class="btn btn-secondary" data-testid="cancel-delete-cta" :disabled="deleting" @click="emit('cancel')">
        <X :size="16" aria-hidden="true" />
        {{ t('sessionDeleteModal.cancel') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { Trash2, TriangleAlert, X } from 'lucide-vue-next'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'

defineProps<{ visible: boolean, deleting: boolean }>()
const emit = defineEmits<{ confirm: [], cancel: [] }>()

const { t } = useTranslations({
  en: {
    sessionDeleteModal: {
      title: 'Delete this machine?',
      body: 'This permanently deletes the machine.',
      warning: 'The disk and command history will be lost and cannot be recovered.',
      confirm: 'Delete permanently',
      cancel: 'Cancel'
    }
  },
  fr: {
    sessionDeleteModal: {
      title: 'Supprimer cette machine ?',
      body: 'Cette action supprime définitivement la machine.',
      warning: 'Le disque et l\'historique des commandes seront perdus et ne pourront pas être récupérés.',
      confirm: 'Supprimer définitivement',
      cancel: 'Annuler'
    }
  }
})
</script>

<style scoped>
.delete-warning {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-sm);
}

.delete-warning svg {
  flex-shrink: 0;
  margin-top: 2px;
}
</style>
