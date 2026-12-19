<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A challenge's weekly e-mail, for an administrator: open it as subscribers
 * will read it, in French or English, or mail it to oneself. The sent e-mails
 * show these two buttons; the schedule hides them (`hide-buttons`) and calls
 * `openPreview` and `sendToMe` from its row menu, which closes on click and so
 * cannot hold the preview.
 */
-->

<template>
  <template v-if="!hideButtons">
  <button
    type="button"
    class="btn btn-secondary"
    data-testid="challenge-mail-preview"
    :disabled="!challengeId"
    @click="openPreview"
  >
    <MailOpen :size="16" aria-hidden="true" />
    {{ t('challengeMail.preview') }}
  </button>
  <button
    type="button"
    class="btn btn-secondary"
    data-testid="challenge-mail-send-to-me"
    :disabled="!challengeId || sending"
    @click="sendToMe"
  >
    <component :is="sending ? Loader2 : Send" :size="16" :class="{ 'ocf-spin': sending }" aria-hidden="true" />
    {{ t('challengeMail.sendToMe') }}
  </button>
  </template>

  <BaseModal
    :visible="previewOpen"
    :title="preview?.subject || t('challengeMail.previewTitle')"
    :title-icon="MailOpen"
    size="large"
    @close="previewOpen = false"
  >
    <SegmentedControl
      v-model="lang"
      :options="langOptions"
      :label="t('challengeMail.language')"
      data-testid="challenge-mail-preview-lang"
    />
    <!-- The frame keeps its size while a language loads or fails: the switch never moves. -->
    <div class="ocf-challenge-mail-view">
      <!-- sandbox="": the e-mail's HTML runs no script and reaches nothing of the app. -->
      <iframe
        class="ocf-challenge-mail-frame"
        sandbox=""
        :srcdoc="preview?.html ?? ''"
        :title="preview?.subject || t('challengeMail.previewTitle')"
        data-testid="challenge-mail-preview-frame"
      ></iframe>
      <p v-if="loading || error" class="ocf-challenge-mail-overlay" :class="{ 'alert alert-danger': error && !loading }">
        <component :is="loading ? Loader2 : TriangleAlert" :size="16" :class="{ 'ocf-spin': loading }" aria-hidden="true" />
        {{ loading ? '' : error }}
      </p>
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { Loader2, MailOpen, Send, TriangleAlert } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import SegmentedControl from '../UI/SegmentedControl.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useNotification } from '../../composables/useNotification'
import { extractErrorMessage } from '../../utils/formatters'
import { challengeMailService, type MailLang, type WeeklyMailPreview } from '../../services/domain/challenges/challengeMailService'

/** Undefined when the challenge is gone: nothing to render then. */
const props = defineProps<{ challengeId?: string; hideButtons?: boolean }>()

const { t, locale } = useTranslations({
  en: {
    challengeMail: {
      preview: 'Preview the e-mail',
      previewTitle: 'The weekly e-mail',
      language: 'Language of the e-mail',
      french: 'French',
      english: 'English',
      previewError: 'Could not render the e-mail',
      sendToMe: 'Send it to me',
      sent: 'The e-mail is on its way to {address}.',
      sendError: 'Could not send the e-mail'
    }
  },
  fr: {
    challengeMail: {
      preview: 'Aperçu de l\'e-mail',
      previewTitle: 'L\'e-mail de la semaine',
      language: 'Langue de l\'e-mail',
      french: 'Français',
      english: 'Anglais',
      previewError: 'Impossible d\'afficher l\'e-mail',
      sendToMe: 'Me l\'envoyer',
      sent: 'L\'e-mail part vers {address}.',
      sendError: 'Impossible d\'envoyer l\'e-mail'
    }
  }
})

const langOptions = computed(() => [
  { value: 'fr', label: t('challengeMail.french'), text: 'FR' },
  { value: 'en', label: t('challengeMail.english'), text: 'EN' }
])

const pageLang = (): MailLang => (locale.value.startsWith('en') ? 'en' : 'fr')

const previewOpen = ref(false)
const lang = ref<MailLang>('fr')
const preview = ref<WeeklyMailPreview | null>(null)
const loading = ref(false)
const error = ref('')

async function loadPreview() {
  if (!props.challengeId) return
  loading.value = true
  error.value = ''
  try {
    preview.value = await challengeMailService.preview(props.challengeId, lang.value)
  } catch (err) {
    preview.value = null
    error.value = extractErrorMessage(err, t('challengeMail.previewError'))
  } finally {
    loading.value = false
  }
}

function openPreview() {
  lang.value = pageLang()
  previewOpen.value = true
}

const { showSuccess, showError } = useNotification()
const sending = ref(false)

/** In the page's language; the preview shows either. */
async function sendToMe() {
  if (!props.challengeId) return
  sending.value = true
  try {
    const address = await challengeMailService.sendToMe(props.challengeId, pageLang())
    showSuccess(t('challengeMail.sent', { address }))
  } catch (err) {
    showError(extractErrorMessage(err, t('challengeMail.sendError')))
  } finally {
    sending.value = false
  }
}

defineExpose({ openPreview, sendToMe })

watch([previewOpen, lang], ([open]) => { if (open) loadPreview() })
</script>

<style scoped>
.ocf-challenge-mail-view {
  position: relative;
  margin-top: var(--spacing-md);
}

/* An e-mail is drawn on white, whatever the app's theme. */
.ocf-challenge-mail-frame {
  display: block;
  width: 100%;
  height: 60vh;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-white);
}

.ocf-challenge-mail-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  margin: 0;
  background: var(--color-bg-primary);
  color: var(--color-text-muted);
}
</style>
