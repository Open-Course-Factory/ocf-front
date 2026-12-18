<!-- Données des anciens apprenants (board 457, Settings; ocf-core#492): how long
     Labinux keeps a former learner's account. Every manager reads it; only the
     owner changes it, as the backend requires. -->
<template>
  <section class="labinux-panel labinux-settings" aria-labelledby="retention-settings-title">
    <div>
      <h2 id="retention-settings-title" class="labinux-panel-title">{{ t('retentionSettings.title') }}</h2>
      <p class="labinux-panel-intro">{{ t('retentionSettings.intro') }}</p>
    </div>
    <div class="labinux-field">
      <label for="retention-days" class="labinux-field-label">{{ t('retentionSettings.label') }}</label>
      <span class="labinux-retention-row">
        <input
          id="retention-days"
          v-model="input"
          type="number"
          min="1"
          step="1"
          class="labinux-input labinux-retention-input"
          data-test="retention-days"
          :placeholder="t('retentionSettings.placeholder', { days: PLATFORM_DEFAULT_RETENTION_DAYS })"
          :disabled="!isOwner || isSaving"
        />
        {{ t('retentionSettings.days') }}
      </span>
    </div>
    <p v-if="!isOwner" class="labinux-plan-provided" data-test="retention-owner-only">{{ t('retentionSettings.ownerOnly', { owner: ownerName }) }}</p>
    <template v-else>
      <p class="labinux-field-help">{{ t('retentionSettings.help') }}</p>
      <button type="button" class="labinux-btn is-primary labinux-settings-save" data-test="retention-save" :disabled="!isValid || !isChanged || isSaving" @click="save">
        {{ t('retentionSettings.save') }}
      </button>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { useOrganizationsStore } from '../../stores/organizations'
import { PLATFORM_DEFAULT_RETENTION_DAYS } from '../../services/domain/organization'
import { extractErrorMessage } from '../../utils/formatters'
import type { Organization } from '../../types'

const props = defineProps<{ organization: Organization, isOwner: boolean, ownerName: string }>()
const emit = defineEmits<{ updated: [] }>()

const { t } = useTranslations({
  en: {
    retentionSettings: {
      title: 'Data of former learners',
      intro: 'When you archive a class, its learners leave the organisation. Labinux erases their account at the end of this delay.',
      label: 'Erase the accounts after',
      days: 'days',
      placeholder: 'Platform default ({days} days)',
      help: 'Leave the field empty to keep the platform default. You are the data controller: set the delay your retention policy states.',
      ownerOnly: 'To change this delay, ask {owner}, owner of the organisation.',
      save: 'Save',
      saved: 'The delay is saved.',
      error: 'Labinux could not save the delay.'
    }
  },
  fr: {
    retentionSettings: {
      title: 'Données des anciens apprenants',
      intro: "Quand vous archivez une classe, ses apprenants quittent l'organisation. Labinux efface leur compte à la fin de ce délai.",
      label: 'Effacer les comptes après',
      days: 'jours',
      placeholder: 'Par défaut ({days} jours)',
      help: 'Laissez le champ vide pour garder la valeur par défaut. Vous êtes responsable du traitement : indiquez le délai de votre politique de conservation.',
      ownerOnly: "Pour changer ce délai, adressez-vous à {owner}, propriétaire de l'organisation.",
      save: 'Enregistrer',
      saved: 'Le délai est enregistré.',
      error: "Labinux n'a pas pu enregistrer le délai."
    }
  }
})

const organizationsStore = useOrganizationsStore()
const toast = useToast()
const isSaving = ref(false)

const storedAsText = (org: Organization) => (org.retention_days == null ? '' : String(org.retention_days))
const input = ref<string | number>(storedAsText(props.organization))
watch(() => props.organization, org => { input.value = storedAsText(org) })

// Empty means the platform default (null); otherwise a whole number of days, one at least.
const text = computed(() => String(input.value).trim())
const value = computed<number | null>(() => (text.value === '' ? null : Number(text.value)))
const isValid = computed(() => value.value === null || (Number.isInteger(value.value) && value.value >= 1))
const isChanged = computed(() => text.value !== storedAsText(props.organization))

async function save() {
  isSaving.value = true
  try {
    // Sent alone: the backend takes it from the owner only.
    await organizationsStore.updateRetentionDays(props.organization.id, value.value)
    toast.success(t('retentionSettings.saved'))
    emit('updated')
  } catch (err) {
    toast.error(extractErrorMessage(err, t('retentionSettings.error')))
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.labinux-retention-row {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-normal);
}

.labinux-retention-input {
  width: 120px;
}
</style>
