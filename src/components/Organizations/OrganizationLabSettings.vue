<!-- Labs (board 457, Settings): keep every lab of the organisation on the
     Labinux servers. Saved as the box is ticked; put back when refused. -->
<template>
  <section class="labinux-panel labinux-settings" aria-labelledby="lab-settings-title">
    <h2 id="lab-settings-title" class="labinux-panel-title">{{ t('labSettings.title') }}</h2>
    <label class="labinux-check">
      <input v-model="required" type="checkbox" :disabled="isSaving" data-test="require-server-runs" @change="save" />
      <span>
        <strong>{{ t('labSettings.label') }}</strong>
        <span class="labinux-field-help labinux-lab-settings-help">{{ t('labSettings.help') }}</span>
      </span>
    </label>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { useOrganizationsStore } from '../../stores/organizations'
import { extractErrorMessage } from '../../utils/formatters'
import type { Organization } from '../../types'

const props = defineProps<{ organization: Organization }>()
const emit = defineEmits<{ updated: [] }>()

const { t } = useTranslations({
  en: {
    labSettings: {
      title: 'Labs',
      label: 'Run the labs on the Labinux servers only',
      help: 'The learners can no longer do a lab in their browser: each lab starts a machine on a Labinux server.',
      saved: 'The setting is saved.',
      error: 'Labinux could not save the setting.'
    }
  },
  fr: {
    labSettings: {
      title: 'Labs',
      label: 'Lancer les labs uniquement sur les serveurs Labinux',
      help: 'Les apprenants ne peuvent plus faire un lab dans leur navigateur : chaque lab démarre une machine sur un serveur Labinux.',
      saved: 'Le réglage est enregistré.',
      error: "Labinux n'a pas pu enregistrer le réglage."
    }
  }
})

const organizationsStore = useOrganizationsStore()
const toast = useToast()
const required = ref(!!props.organization.require_server_runs)
const isSaving = ref(false)
watch(() => props.organization.require_server_runs, value => { required.value = !!value })

async function save() {
  const wanted = required.value
  isSaving.value = true
  try {
    await organizationsStore.updateRequireServerRuns(props.organization.id, wanted)
    toast.success(t('labSettings.saved'))
    emit('updated')
  } catch (err) {
    required.value = !wanted
    toast.error(extractErrorMessage(err, t('labSettings.error')))
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.labinux-lab-settings-help {
  display: block;
  font-size: var(--font-size-control);
}
</style>
