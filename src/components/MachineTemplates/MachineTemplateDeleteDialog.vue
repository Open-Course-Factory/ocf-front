<!--
  Asks before deleting a template. ocf-core refuses while labs run on it: the
  dialog then names them, each a link to the lab to point elsewhere.
-->
<template>
  <BaseModal
    :visible="true"
    :title="t('deleteTemplate.title', { title })"
    size="small"
    :show-default-footer="!inUse"
    :confirm-text="t('deleteTemplate.confirm')"
    :cancel-text="t('deleteTemplate.cancel')"
    confirm-variant="danger"
    :confirm-disabled="deleting"
    @close="emit('close')"
    @confirm="remove"
  >
    <div v-if="inUse" data-testid="template-delete-in-use">
      <p>{{ t('deleteTemplate.inUse', { count: labCount }, labCount) }}</p>
      <ul class="labinux-mt-delete-labs">
        <li v-for="lab in inUse.labs" :key="lab.id">
          <router-link :to="`/lab-editor?scenarioId=${lab.id}`">{{ lab.title }}</router-link>
        </li>
        <li v-if="inUse.other_count > 0" class="text-muted">
          {{ t('deleteTemplate.others', { count: inUse.other_count }, inUse.other_count) }}
        </li>
      </ul>
      <p class="form-text">{{ t('deleteTemplate.inUseHint') }}</p>
    </div>
    <p v-else>{{ t('deleteTemplate.body') }}</p>
    <p class="text-danger" role="alert">{{ error }}</p>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import type { TemplateInUse } from '../../types/machineTemplate'

// labOwned: a lab's own template, which only its organization's managers delete.
const props = defineProps<{ templateId: string, title: string, labOwned?: boolean }>()
const emit = defineEmits<{ deleted: [], close: [] }>()

const store = useMachineTemplatesStore()
const deleting = ref(false)
const inUse = ref<TemplateInUse | null>(null)
const error = ref('')
const labCount = computed(() => (inUse.value ? inUse.value.labs.length + inUse.value.other_count : 0))

async function remove() {
  deleting.value = true
  error.value = ''
  try {
    const result = await store.deleteTemplate(props.templateId)
    if (result.status === 'in_use') inUse.value = result.inUse
    else emit('deleted')
  } catch (err: any) {
    error.value = t(props.labOwned && err?.response?.status === 403 ? 'deleteTemplate.onlyManagers' : 'deleteTemplate.error')
  } finally {
    deleting.value = false
  }
}

const { t } = useTranslations({
  en: {
    deleteTemplate: {
      title: 'Delete "{title}"?',
      body: 'The template is deleted for good. Labs no longer use it, so none changes.',
      confirm: 'Delete',
      cancel: 'Cancel',
      inUse: 'Used by {count} lab: | Used by {count} labs:',
      others: 'and {count} lab in another organization | and {count} labs in other organizations',
      inUseHint: 'Point these labs at another template first, then delete this one.',
      error: 'The template could not be deleted.',
      onlyManagers: 'Only a manager of the organization deletes a lab\'s machine template: keep it, or add it to the library.'
    }
  },
  fr: {
    deleteTemplate: {
      title: 'Supprimer « {title} » ?',
      body: 'Le template est supprimé définitivement. Aucun lab ne l\'utilise, donc aucun ne change.',
      confirm: 'Supprimer',
      cancel: 'Annuler',
      inUse: 'Utilisé par {count} lab : | Utilisé par {count} labs :',
      others: 'et {count} lab dans une autre organisation | et {count} labs dans d\'autres organisations',
      inUseHint: 'Faites d\'abord pointer ces labs vers un autre template, puis supprimez celui-ci.',
      error: 'Le template n\'a pas pu être supprimé.',
      onlyManagers: 'Seul un responsable de l\'organisation supprime la machine d\'un lab : gardez-la, ou ajoutez-la à la bibliothèque.'
    }
  }
})
</script>

<style scoped>
.labinux-mt-delete-labs {
  margin: 0 0 var(--spacing-md);
  padding-left: var(--spacing-lg);
}
</style>
