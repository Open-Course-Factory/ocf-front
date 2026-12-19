<!-- L'organisation (board 457, Settings): its name and description, and the
     details printed on the training reports. The limits are the platform's to
     set: an administrator edits them here, nobody else sees them. -->
<template>
  <section class="labinux-panel labinux-settings" aria-labelledby="identity-settings-title">
    <h2 id="identity-settings-title" class="labinux-panel-title">{{ t('identitySettings.title') }}</h2>
    <div class="labinux-settings-grid">
      <div class="labinux-field">
        <label for="organization-name" class="labinux-field-label">{{ t('identitySettings.name') }}</label>
        <input id="organization-name" v-model="form.display_name" type="text" class="labinux-input" data-test="organization-name" />
      </div>
      <div class="labinux-field">
        <label for="organization-description" class="labinux-field-label">{{ t('identitySettings.description') }}</label>
        <input id="organization-description" v-model="form.description" type="text" class="labinux-input" />
      </div>
      <div class="labinux-field">
        <label for="organization-siret" class="labinux-field-label">{{ t('identitySettings.siret') }}</label>
        <input id="organization-siret" v-model="form.siret" type="text" maxlength="32" class="labinux-input" data-test="organization-siret" />
      </div>
      <div class="labinux-field">
        <label for="organization-declaration-number" class="labinux-field-label">{{ t('identitySettings.declarationNumber') }}</label>
        <input id="organization-declaration-number" v-model="form.training_declaration_number" type="text" maxlength="32" class="labinux-input" data-test="organization-declaration-number" />
      </div>
      <template v-if="isAdmin">
        <div class="labinux-field">
          <label for="organization-max-members" class="labinux-field-label">{{ t('identitySettings.maxMembers') }} <AdminBadge icon-only /></label>
          <input id="organization-max-members" v-model.number="form.max_members" type="number" min="1" class="labinux-input" data-test="organization-max-members" />
        </div>
        <div class="labinux-field">
          <label for="organization-max-groups" class="labinux-field-label">{{ t('identitySettings.maxGroups') }} <AdminBadge icon-only /></label>
          <input id="organization-max-groups" v-model.number="form.max_groups" type="number" min="1" class="labinux-input" data-test="organization-max-groups" />
        </div>
      </template>
    </div>
    <p class="labinux-panel-intro">{{ t('identitySettings.reports') }}</p>
    <button type="button" class="labinux-btn is-primary labinux-settings-save" data-test="identity-save" :disabled="isSaving || !form.display_name.trim()" @click="save">
      {{ t('identitySettings.save') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import AdminBadge from '../Common/AdminBadge.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { useOrganizationsStore } from '../../stores/organizations'
import { extractErrorMessage } from '../../utils/formatters'
import type { Organization } from '../../types'

const props = defineProps<{ organization: Organization }>()
const emit = defineEmits<{ updated: [] }>()

const { t } = useTranslations({
  en: {
    identitySettings: {
      title: 'The organisation',
      name: 'Name',
      description: 'Description',
      siret: 'SIRET',
      declarationNumber: 'Training declaration number',
      maxMembers: 'Members at most',
      maxGroups: 'Classes at most',
      reports: 'The SIRET and the declaration number appear on the training reports.',
      save: 'Save',
      saved: 'The organisation is saved.',
      error: 'Labinux could not save the organisation.'
    }
  },
  fr: {
    identitySettings: {
      title: "L'organisation",
      name: 'Nom',
      description: 'Description',
      siret: 'SIRET',
      declarationNumber: "Numéro de déclaration d'activité",
      maxMembers: 'Membres au maximum',
      maxGroups: 'Classes au maximum',
      reports: 'Le SIRET et le numéro de déclaration figurent sur les rapports de formation.',
      save: 'Enregistrer',
      saved: "L'organisation est enregistrée.",
      error: "Labinux n'a pas pu enregistrer l'organisation."
    }
  }
})

const organizationsStore = useOrganizationsStore()
const toast = useToast()
// ocf-core drops the limits from anyone else's edit.
const { isAdmin } = useAdminViewMode()
const isSaving = ref(false)
const form = ref(formOf(props.organization))

function formOf(org: Organization) {
  return {
    display_name: org.display_name ?? '',
    description: org.description ?? '',
    siret: org.siret ?? '',
    training_declaration_number: org.training_declaration_number ?? '',
    max_members: org.max_members,
    max_groups: org.max_groups,
  }
}

watch(() => props.organization, org => { form.value = formOf(org) })

async function save() {
  isSaving.value = true
  const { max_members, max_groups, ...fields } = form.value
  try {
    await organizationsStore.updateOrganization(props.organization.id, {
      ...fields,
      display_name: fields.display_name.trim(),
      siret: fields.siret.trim(),
      training_declaration_number: fields.training_declaration_number.trim(),
      ...(isAdmin.value ? { max_members, max_groups } : {}),
    })
    toast.success(t('identitySettings.saved'))
    emit('updated')
  } catch (err) {
    toast.error(extractErrorMessage(err, t('identitySettings.error')))
  } finally {
    isSaving.value = false
  }
}
</script>
