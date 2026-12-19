<!-- Assistant IA (board 457, Settings): the organisation's own AI service, which
     the lab editor calls instead of the copy-and-paste flow. -->
<template>
  <section class="labinux-panel labinux-settings" aria-labelledby="ai-settings-title">
    <div>
      <h2 id="ai-settings-title" class="labinux-panel-title">{{ t('aiSettings.title') }}</h2>
      <p class="labinux-panel-intro">{{ t('aiSettings.intro') }}</p>
    </div>
    <p v-if="isLoading" class="labinux-panel-intro">{{ t('aiSettings.loading') }}</p>
    <!-- A form that could not load is not shown: saving its blank defaults
         would overwrite the stored settings. -->
    <p v-else-if="loadError" class="labinux-notice is-danger" role="alert" data-test="ai-config-error">{{ loadError }}</p>
    <template v-else>
      <label class="labinux-check">
        <input v-model="form.enabled" type="checkbox" data-test="ai-config-enabled" />
        {{ t('aiSettings.enabled') }}
      </label>
      <div class="labinux-settings-grid is-three">
        <div class="labinux-field">
          <label for="ai-config-endpoint" class="labinux-field-label">{{ t('aiSettings.endpoint') }}</label>
          <input id="ai-config-endpoint" v-model="form.endpoint" type="url" class="labinux-input" data-test="ai-config-endpoint" :aria-invalid="endpointNotHttps" placeholder="https://ia.example.com/v1" />
          <!-- Same text either way, only recoloured: a shorter message would
               move the fields below while the person types. -->
          <span class="labinux-field-help" :class="{ 'is-error': endpointNotHttps }" data-test="ai-config-endpoint-help">{{ t('aiSettings.endpointHelp') }}</span>
        </div>
        <div class="labinux-field">
          <label for="ai-config-model" class="labinux-field-label">{{ t('aiSettings.model') }}</label>
          <input id="ai-config-model" v-model="form.model" type="text" class="labinux-input" data-test="ai-config-model" placeholder="mistral-large" />
        </div>
        <div class="labinux-field">
          <label for="ai-config-key" class="labinux-field-label">{{ t('aiSettings.apiKey') }}</label>
          <input id="ai-config-key" v-model="keyInput" type="password" autocomplete="new-password" class="labinux-input" data-test="ai-config-api-key" :required="keyRequired" :placeholder="keyPlaceholder" />
          <span class="labinux-field-help" data-test="ai-config-api-key-help">{{ keyHelp }}</span>
        </div>
      </div>
      <button type="button" class="labinux-btn is-primary labinux-settings-save" data-test="ai-config-save" :disabled="isSaving || !canSave" @click="save">
        {{ t('aiSettings.save') }}
      </button>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useToast } from '../../composables/useToast'
import { useAiAssistantError } from '../../composables/useAiAssistantError'
import { organizationService, type OrganizationAiConfig } from '../../services/domain/organization'

const props = defineProps<{ organizationId: string }>()

const { t } = useTranslations({
  en: {
    aiSettings: {
      title: 'AI assistant',
      intro: 'Plug in your own AI service: it will help your instructors write their labs.',
      loading: 'Labinux is loading the assistant settings…',
      enabled: 'Turn the assistant on',
      endpoint: 'Address of the service',
      endpointHelp: 'An https:// address of an OpenAI-compatible service: OpenAI, Mistral, or your own Ollama or vLLM.',
      model: 'Model',
      apiKey: 'API key',
      keyPlaceholder: 'Type an API key',
      keyStoredPlaceholder: 'Leave empty to keep the saved key',
      keyHelp: 'Labinux stores it encrypted and never shows it again.',
      keyStoredHelp: 'A key is saved. Type a new one to replace it, or leave the field empty to keep it.',
      keyRequiredPlaceholder: 'Type the API key of the new address',
      keyRequiredHelp: 'The address changed, so Labinux does not send the saved key there: type the key again to save.',
      save: 'Save',
      saved: 'The assistant settings are saved.',
      loadError: 'Failed to load the AI assistant configuration',
      saveError: 'Labinux could not save the assistant settings.'
    }
  },
  fr: {
    aiSettings: {
      title: 'Assistant IA',
      intro: "Branchez votre propre service d'IA : il aidera vos intervenants à écrire leurs labs.",
      loading: "Labinux charge les réglages de l'assistant…",
      enabled: "Activer l'assistant",
      endpoint: 'Adresse du service',
      endpointHelp: "Une adresse https:// d'un service compatible OpenAI : OpenAI, Mistral, ou votre propre Ollama ou vLLM.",
      model: 'Modèle',
      apiKey: "Clé d'API",
      keyPlaceholder: "Tapez une clé d'API",
      keyStoredPlaceholder: 'Laissez vide pour garder la clé enregistrée',
      keyHelp: 'Labinux la garde chiffrée et ne la montre plus jamais.',
      keyStoredHelp: 'Une clé est enregistrée. Tapez-en une nouvelle pour la remplacer, ou laissez le champ vide pour la garder.',
      keyRequiredPlaceholder: "Tapez la clé d'API de la nouvelle adresse",
      keyRequiredHelp: "L'adresse a changé : Labinux n'y envoie pas la clé enregistrée. Tapez de nouveau la clé pour enregistrer.",
      save: 'Enregistrer',
      saved: "Les réglages de l'assistant sont enregistrés.",
      loadError: "Labinux n'a pas pu charger les réglages de l'assistant.",
      saveError: "Labinux n'a pas pu enregistrer les réglages de l'assistant."
    }
  }
})

const toast = useToast()
const { aiAssistantErrorMessage } = useAiAssistantError()

// The key input stands apart from the form: the real key never comes back
// from the backend (has_api_key is the only signal), so only typing here means
// "replace the saved key". Left empty, saving omits api_key rather than
// sending "" and clearing it.
const isLoading = ref(true)
const loadError = ref('')
const hasKey = ref(false)
const keyInput = ref('')
const form = ref({ enabled: false, endpoint: '', model: '' })
const savedEndpoint = ref('')
const isSaving = ref(false)

// Mirrors ocf-core's UpdateConfig (organizationAiService.go): the endpoint must
// be https, and moving it away from a saved key needs the key again in the same
// request. The backend stays the judge (it also refuses private hosts).
const endpointNotHttps = computed(() => {
  const endpoint = form.value.endpoint
  if (endpoint === '') return false
  try {
    return new URL(endpoint).protocol !== 'https:'
  } catch {
    return true
  }
})
const keyRequired = computed(() => hasKey.value && form.value.endpoint !== savedEndpoint.value)
const canSave = computed(() => !endpointNotHttps.value && !(keyRequired.value && keyInput.value === ''))
const keyPlaceholder = computed(() =>
  keyRequired.value ? t('aiSettings.keyRequiredPlaceholder') : hasKey.value ? t('aiSettings.keyStoredPlaceholder') : t('aiSettings.keyPlaceholder'))
const keyHelp = computed(() =>
  keyRequired.value ? t('aiSettings.keyRequiredHelp') : hasKey.value ? t('aiSettings.keyStoredHelp') : t('aiSettings.keyHelp'))

// The form always restarts from what the backend holds, so the endpoint the
// saved key belongs to is the one shown.
function apply(config: OrganizationAiConfig) {
  form.value = { enabled: config.enabled, endpoint: config.endpoint, model: config.model }
  savedEndpoint.value = config.endpoint
  hasKey.value = config.has_api_key
  keyInput.value = ''
}

onMounted(async () => {
  try {
    apply(await organizationService.getAiConfig(props.organizationId))
  } catch (err) {
    loadError.value = aiAssistantErrorMessage(err, t('aiSettings.loadError'))
  } finally {
    isLoading.value = false
  }
})

async function save() {
  isSaving.value = true
  try {
    apply(await organizationService.updateAiConfig(props.organizationId, {
      ...form.value,
      ...(keyInput.value ? { api_key: keyInput.value } : {})
    }))
    toast.success(t('aiSettings.saved'))
  } catch (err) {
    // A toast: an inline alert would push the sections below under the pointer.
    toast.error(aiAssistantErrorMessage(err, t('aiSettings.saveError')))
  } finally {
    isSaving.value = false
  }
}
</script>
