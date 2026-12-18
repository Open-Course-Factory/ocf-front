<!-- Créer une organisation (board 457, Main "create"): a name and an optional
     description; the person becomes its owner. -->
<template>
  <BaseModal :visible="visible" :title="t('createOrganization.title')" size="medium" @close="$emit('close')">
    <form id="labinux-create-org" class="labinux-form" @submit.prevent="submit">
      <div class="labinux-field">
        <label for="create-org-name" class="labinux-field-label">{{ t('createOrganization.name') }}</label>
        <input id="create-org-name" v-model="displayName" type="text" class="labinux-input" required autofocus data-testid="create-org-name" />
      </div>
      <div class="labinux-field">
        <label for="create-org-description" class="labinux-field-label">
          {{ t('createOrganization.description') }} <span class="labinux-create-org-optional">{{ t('createOrganization.optional') }}</span>
        </label>
        <textarea id="create-org-description" v-model="description" rows="3" class="labinux-input"></textarea>
      </div>
      <p class="labinux-panel-intro">{{ t('createOrganization.owner') }}</p>
      <p v-if="error" class="labinux-field-help is-error" role="alert" data-testid="create-org-error">{{ error }}</p>
    </form>

    <template #footer>
      <button type="button" class="labinux-btn" @click="$emit('close')">{{ t('createOrganization.cancel') }}</button>
      <button type="submit" form="labinux-create-org" class="labinux-btn is-primary" :disabled="isSubmitting || !displayName.trim()" data-testid="create-org-submit">
        {{ t('createOrganization.create') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import type { CreateOrganizationRequest } from '../../types'

const props = defineProps<{ visible: boolean, isSubmitting?: boolean, error?: string }>()
const emit = defineEmits<{ close: [], submit: [data: CreateOrganizationRequest] }>()

const { t } = useTranslations({
  en: {
    createOrganization: {
      title: 'Create an organisation',
      name: 'Name',
      description: 'Description',
      optional: '(optional)',
      owner: 'You will be its owner. Its members will start their machines with your Formateur plan.',
      cancel: 'Cancel',
      create: 'Create'
    }
  },
  fr: {
    createOrganization: {
      title: 'Créer une organisation',
      name: 'Nom',
      description: 'Description',
      optional: '(facultative)',
      owner: 'Vous en serez propriétaire. Ses membres lanceront leurs machines avec votre plan Formateur.',
      cancel: 'Annuler',
      create: 'Créer'
    }
  }
})

const displayName = ref('')
const description = ref('')

watch(() => props.visible, open => {
  if (open) {
    displayName.value = ''
    description.value = ''
  }
})

/**
 * The identifier the backend requires beside the name, made from it: lowercase
 * letters, digits and hyphens. Nobody types or reads it.
 */
function identifierOf(name: string) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'organisation'
}

function submit() {
  const name = displayName.value.trim()
  if (!name) return
  emit('submit', { name: identifierOf(name), display_name: name, description: description.value.trim() })
}
</script>

<style scoped>
.labinux-create-org-optional {
  color: var(--color-text-muted);
  font-weight: var(--font-weight-normal);
}
</style>
