<!--
  Tells the user, before their first session, that their commands are
  recorded. Recording always happens (RGPD Art. 6.1.f, legitimate interest):
  the modal informs, it does not gate. Closing it counts as read.
-->
<template>
  <BaseModal
    :visible="visible"
    :title="t('recordingAcknowledgement.title')"
    :title-icon="CircleDot"
    size="medium"
    :show-close="true"
    @close="acknowledge()"
  >
    <p class="recording-consent-message">
      {{ t('recordingAcknowledgement.message') }}
    </p>
    <p class="recording-privacy-link">
      <router-link to="/privacy" target="_blank">
        <Shield :size="16" aria-hidden="true" /> {{ t('recordingAcknowledgement.privacyPolicyLink') }}
      </router-link>
    </p>
    <template #footer>
      <button class="btn btn-primary" @click="acknowledge()">
        <Check :size="16" aria-hidden="true" />
        {{ t('recordingAcknowledgement.understood') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { Check, CircleDot, Shield } from 'lucide-vue-next'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useUserSettingsStore } from '../../stores/userSettings'

defineProps<{ visible: boolean }>()
const emit = defineEmits<{ acknowledged: [] }>()

const { t } = useTranslations({
  en: {
    recordingAcknowledgement: {
      title: 'Command Recording',
      message: 'Your terminal commands are recorded for security and learning purposes. Administrators and instructors can view your command history. You can export or delete your history at any time.\n\nAvoid typing passwords or tokens directly in the terminal — they may be captured in your command history.',
      understood: 'I understand',
      privacyPolicyLink: 'Learn more about how your data is handled'
    }
  },
  fr: {
    recordingAcknowledgement: {
      title: 'Enregistrement des commandes',
      message: 'Vos commandes terminal sont enregistrées à des fins de sécurité et d\'apprentissage. Les administrateurs et encadrants peuvent consulter votre historique de commandes. Vous pouvez exporter ou supprimer votre historique à tout moment.\n\nÉvitez de saisir des mots de passe ou des jetons directement dans le terminal — ils pourraient être capturés dans votre historique de commandes.',
      understood: 'J\'ai compris',
      privacyPolicyLink: 'En savoir plus sur le traitement de vos données'
    }
  }
})

const userSettingsStore = useUserSettingsStore()

async function acknowledge() {
  try {
    await userSettingsStore.updateSettings({ recording_acknowledged_at: new Date().toISOString() })
  } catch (err) {
    // Non-fatal: the user still goes on; the modal shows again at the next
    // start until the record succeeds.
    console.warn('Failed to persist recording acknowledgement:', err)
  }
  emit('acknowledged')
}
</script>

<style scoped>
.recording-consent-message {
  color: var(--color-text-primary);
  line-height: 1.6;
  margin: 0;
  white-space: pre-line;
}

.recording-privacy-link {
  margin-top: var(--spacing-sm);
  margin-bottom: 0;
}

.recording-privacy-link a {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  color: var(--color-primary);
  text-decoration: none;
  font-size: var(--font-size-sm);
  transition: opacity 0.3s ease;
}

.recording-privacy-link a:hover {
  opacity: 0.8;
  text-decoration: underline;
}
</style>
