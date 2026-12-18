<!-- The terminal key on Clés d'accès (board 458, Settings "keys"): what opens
     the user's terminals, and the way to replace it. -->
<template>
  <section class="labinux-panel" aria-labelledby="terminal-key-title" data-testid="terminal-key">
    <div class="labinux-panel-head">
      <div>
        <h2 id="terminal-key-title" class="labinux-panel-title">{{ t('terminalKeys.title') }}</h2>
        <p class="labinux-panel-intro">{{ t('terminalKeys.intro') }}</p>
      </div>
      <button type="button" class="labinux-btn" :disabled="isRegenerating" data-testid="terminal-key-regenerate" @click="showConfirm = true">
        {{ t('terminalKeys.regenerate') }}
      </button>
    </div>

    <p v-if="error" class="labinux-field-help is-error" role="alert">{{ error }}</p>

    <dl v-if="currentKey" class="labinux-facts labinux-key-facts">
      <div><dt>{{ t('terminalKeys.labelId') }}</dt><dd class="labinux-key-id">{{ currentKey.key_name || currentKey.id }}</dd></div>
      <div><dt>{{ t('terminalKeys.labelCreatedAt') }}</dt><dd>{{ formatDate(currentKey.created_at) }}</dd></div>
      <div>
        <dt>{{ t('terminalKeys.labelStatus') }}</dt>
        <dd><span class="labinux-pill" :class="{ 'is-success': currentKey.is_active }">{{ currentKey.is_active ? t('terminalKeys.statusActive') : t('terminalKeys.statusInactive') }}</span></dd>
      </div>
    </dl>
    <p v-else-if="!error" class="labinux-panel-intro">{{ t('terminalKeys.noKey') }}</p>

    <BaseModal
      :visible="showConfirm"
      role="alertdialog"
      size="small"
      :title="t('terminalKeys.confirmTitle')"
      :show-default-footer="true"
      :confirm-text="t('terminalKeys.regenerate')"
      :confirm-disabled="isRegenerating"
      :cancel-text="t('terminalKeys.cancelBtn')"
      @close="showConfirm = false"
      @confirm="regenerateKey"
    >
      <p>{{ t('terminalKeys.confirmMessage') }}</p>
    </BaseModal>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import axios from 'axios'
import BaseModal from '../Modals/BaseModal.vue'
import { useFormatters } from '../../composables/useFormatters'
import { useNotification } from '../../composables/useNotification'
import { useTranslations } from '../../composables/useTranslations'
import { extractErrorMessage } from '../../utils/formatters'

const { t } = useTranslations({
  en: {
    terminalKeys: {
      title: 'Terminal key',
      intro: 'Labinux uses it to open your terminals. Regenerate it if you think someone has seen it.',
      regenerate: 'Regenerate the key',
      labelId: 'Identifier',
      labelCreatedAt: 'Created on',
      labelStatus: 'State',
      statusActive: 'Active',
      statusInactive: 'Inactive',
      noKey: 'You have no terminal key yet. Regenerate one to create it.',
      confirmTitle: 'Regenerate your terminal key?',
      cancelBtn: 'Cancel',
      confirmMessage: 'The current key stops working at once.',
      loadError: 'Your terminal key could not be loaded.',
      regenerateSuccess: 'Key regenerated',
      regenerateError: 'The key could not be regenerated.',
      terminalsInUse: 'Delete your running and paused terminals before regenerating your key: they only work with the current key.',
      error: 'Error'
    }
  },
  fr: {
    terminalKeys: {
      title: 'Clé des terminaux',
      intro: "Labinux s'en sert pour ouvrir vos terminaux. Régénérez-la si vous pensez que quelqu'un l'a vue.",
      regenerate: 'Régénérer la clé',
      labelId: 'Identifiant',
      labelCreatedAt: 'Créée le',
      labelStatus: 'État',
      statusActive: 'Active',
      statusInactive: 'Inactive',
      noKey: "Vous n'avez pas encore de clé des terminaux. Régénérez-la pour la créer.",
      confirmTitle: 'Régénérer votre clé des terminaux ?',
      cancelBtn: 'Annuler',
      confirmMessage: 'La clé actuelle cesse de fonctionner tout de suite.',
      loadError: "Votre clé des terminaux n'a pas pu être chargée.",
      regenerateSuccess: 'Clé régénérée',
      regenerateError: "La clé n'a pas pu être régénérée.",
      terminalsInUse: "Supprimez vos terminaux en cours et en pause avant de régénérer votre clé : ils ne fonctionnent qu'avec la clé actuelle.",
      error: 'Erreur'
    }
  }
})

const { showSuccess, showError } = useNotification()
const { formatDateTime: formatDate } = useFormatters()

const currentKey = ref<any>(null)
const error = ref('')
const showConfirm = ref(false)
const isRegenerating = ref(false)

async function loadKey() {
  error.value = ''
  try {
    currentKey.value = (await axios.get('/user-terminal-keys/my-key')).data
  } catch (err) {
    error.value = extractErrorMessage(err, t('terminalKeys.loadError'))
  }
}

async function regenerateKey() {
  isRegenerating.value = true
  try {
    await axios.post('/user-terminal-keys/regenerate')
    await loadKey()
    showSuccess(t('terminalKeys.regenerateSuccess'))
  } catch (err: any) {
    const message = err.response?.data?.reason === 'terminals_in_use'
      ? t('terminalKeys.terminalsInUse')
      : extractErrorMessage(err, t('terminalKeys.regenerateError'))
    showError(message, t('terminalKeys.error'))
  } finally {
    isRegenerating.value = false
    showConfirm.value = false
  }
}

onMounted(loadKey)
</script>

<style scoped>
.labinux-key-facts {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.labinux-key-id {
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-control);
  overflow-wrap: anywhere;
}

@media (max-width: 640px) {
  .labinux-key-facts {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
