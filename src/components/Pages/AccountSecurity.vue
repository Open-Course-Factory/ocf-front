<!-- Sécurité (board 458, Settings "security" and "delete"): the password, and
     deleting the account behind a typed word. -->
<template>
  <PageFrame>
    <PageHeader :title="t('accountSecurity.title')" :intro="t('accountSecurity.intro')" />

    <section class="labinux-panel" aria-labelledby="security-password">
      <div>
        <h2 id="security-password" class="labinux-panel-title">{{ t('accountSecurity.password') }}</h2>
        <p class="labinux-panel-intro">
          {{ settingsStore.settings.password_last_changed ? t('accountSecurity.lastChanged', { date: formatDate(settingsStore.settings.password_last_changed) }) : t('accountSecurity.neverChanged') }}
        </p>
      </div>
      <form class="labinux-form labinux-security-form" @submit.prevent="handleChangePassword">
        <div class="labinux-field">
          <label for="pw-current" class="labinux-field-label">{{ t('accountSecurity.current') }}<span class="labinux-required"> *</span></label>
          <input id="pw-current" v-model="passwordForm.current_password" type="password" class="labinux-input" autocomplete="current-password" required />
        </div>
        <div class="labinux-field">
          <label for="pw-new" class="labinux-field-label">{{ t('accountSecurity.new') }}<span class="labinux-required"> *</span></label>
          <input id="pw-new" v-model="passwordForm.new_password" type="password" class="labinux-input" autocomplete="new-password" aria-describedby="pw-new-help" required />
          <span id="pw-new-help" class="labinux-field-help">{{ t('accountSecurity.minLength') }}</span>
        </div>
        <div class="labinux-field">
          <label for="pw-confirm" class="labinux-field-label">{{ t('accountSecurity.confirm') }}<span class="labinux-required"> *</span></label>
          <input id="pw-confirm" v-model="passwordForm.confirm_password" type="password" class="labinux-input" autocomplete="new-password" required />
        </div>
        <p v-if="errorMessage" class="labinux-field-help is-error" role="alert" data-testid="password-error">{{ errorMessage }}</p>
        <p v-if="successMessage" class="labinux-security-success" role="status">{{ successMessage }}</p>
        <button type="submit" class="labinux-btn is-primary labinux-security-submit" :disabled="settingsStore.isLoading">
          {{ settingsStore.isLoading ? t('accountSecurity.changing') : t('accountSecurity.change') }}
        </button>
      </form>
    </section>

    <section class="labinux-panel is-danger labinux-security-delete" aria-labelledby="security-delete">
      <div>
        <h2 id="security-delete" class="labinux-panel-title">{{ t('accountSecurity.deleteTitle') }}</h2>
        <p class="labinux-panel-intro">{{ t('accountSecurity.deleteIntro') }}</p>
      </div>
      <button type="button" class="labinux-btn labinux-security-delete-btn" data-testid="delete-account" @click="showDeleteModal = true">
        {{ t('accountSecurity.deleteTitle') }}
      </button>
    </section>

    <BaseModal
      :visible="showDeleteModal"
      role="alertdialog"
      size="medium"
      :title="t('accountSecurity.deleteDialogTitle')"
      :close-on-overlay-click="!isDeleting"
      @close="closeDeleteModal"
    >
      <div class="labinux-form">
        <p class="labinux-security-dialog-text">{{ t('accountSecurity.deleteDialogText') }}</p>
        <p class="labinux-security-dialog-text">{{ t('accountSecurity.mustTransfer') }}</p>
        <div class="labinux-field">
          <label for="delete-word" class="labinux-field-label">{{ t('accountSecurity.typeWord', { word: confirmWord }) }}</label>
          <input id="delete-word" v-model="confirmationInput" type="text" class="labinux-input" autocomplete="off" :disabled="isDeleting" data-testid="delete-word" />
        </div>
        <p v-if="deleteError" class="labinux-field-help is-error" role="alert">{{ deleteError }}</p>
      </div>
      <template #footer>
        <button type="button" class="labinux-btn" :disabled="isDeleting" @click="closeDeleteModal">{{ t('accountSecurity.keep') }}</button>
        <button type="button" class="labinux-btn is-danger" :disabled="!isConfirmationValid || isDeleting" data-testid="delete-confirm" @click="handleDeleteAccount">
          {{ t('accountSecurity.deleteForGood') }}
        </button>
      </template>
    </BaseModal>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import axios from 'axios'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useUserSettingsStore } from '../../stores/userSettings'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useFormatters } from '../../composables/useFormatters'
import { extractErrorMessage } from '../../utils/formatters'

const { t } = useTranslations({
  en: {
    accountSecurity: {
      title: 'Security',
      intro: 'Your password and deleting the account.',
      password: 'Password',
      lastChanged: 'Last changed on {date}.',
      neverChanged: 'Never changed.',
      current: 'Current password',
      new: 'New password',
      minLength: '8 characters at least.',
      confirm: 'New password, a second time',
      change: 'Change the password',
      changing: 'Changing…',
      mismatch: 'The two new passwords differ.',
      tooShort: 'The new password needs 8 characters at least.',
      changed: 'Your password is changed.',
      changeError: 'The password could not be changed.',
      deleteTitle: 'Delete my account',
      deleteIntro: 'Your terminal sessions, SSH keys, lab history and memberships are deleted. Your invoices are kept without your name, as the law requires.',
      deleteDialogTitle: 'Delete your account?',
      deleteDialogText: 'This is final. Labinux deletes your terminal sessions, your SSH keys, your lab history and your memberships. Your invoices and payments are kept without your name, as the law requires.',
      mustTransfer: 'If you own an organization, hand it over to someone else first.',
      // The word the user types. ocf-core always receives DELETE_MY_ACCOUNT.
      word: 'DELETE',
      typeWord: 'To confirm, type {word}',
      keep: 'Keep my account',
      deleteForGood: 'Delete for good',
      deleteError: 'The account could not be deleted.'
    }
  },
  fr: {
    accountSecurity: {
      title: 'Sécurité',
      intro: 'Changez votre mot de passe ou supprimez votre compte.',
      password: 'Mot de passe',
      lastChanged: 'Changé pour la dernière fois le {date}.',
      neverChanged: "Vous ne l'avez jamais changé.",
      current: 'Mot de passe actuel',
      new: 'Nouveau mot de passe',
      minLength: '8 caractères au moins.',
      confirm: 'Confirmer le nouveau mot de passe',
      change: 'Changer le mot de passe',
      changing: 'Changement…',
      mismatch: 'Les deux nouveaux mots de passe sont différents.',
      tooShort: 'Le nouveau mot de passe doit avoir 8 caractères au moins.',
      changed: 'Labinux a enregistré votre nouveau mot de passe.',
      changeError: "Le mot de passe n'a pas pu être changé.",
      deleteTitle: 'Supprimer mon compte',
      deleteIntro: "Labinux supprime vos sessions de terminal, vos clés SSH et votre historique de labs, et vous retire de vos organisations et de vos classes. Labinux garde vos factures sans votre nom, comme la loi l'exige.",
      deleteDialogTitle: 'Supprimer votre compte ?',
      deleteDialogText: "C'est définitif. Labinux supprime vos sessions de terminal, vos clés SSH et votre historique de labs, et vous retire de vos organisations et de vos classes. Labinux garde vos factures et vos paiements sans votre nom, comme la loi l'exige.",
      mustTransfer: "Si vous êtes propriétaire d'une organisation, confiez-la d'abord à quelqu'un d'autre.",
      word: 'SUPPRIMER',
      typeWord: 'Pour confirmer, tapez {word}',
      keep: 'Garder mon compte',
      deleteForGood: 'Supprimer définitivement',
      deleteError: "Le compte n'a pas pu être supprimé."
    }
  }
})

// ocf-core reads exactly this (usersRoutes/deleteMyAccount.go); the user types the word of their language.
const BACKEND_CONFIRMATION = 'DELETE_MY_ACCOUNT'

const settingsStore = useUserSettingsStore()
const currentUserStore = useCurrentUserStore()
const { formatDate } = useFormatters()

const passwordForm = ref({ current_password: '', new_password: '', confirm_password: '' })
const errorMessage = ref('')
const successMessage = ref('')

const showDeleteModal = ref(false)
const confirmationInput = ref('')
const isDeleting = ref(false)
const deleteError = ref('')
const confirmWord = computed(() => t('accountSecurity.word'))
const isConfirmationValid = computed(() => confirmationInput.value.trim() === confirmWord.value)

async function handleChangePassword() {
  errorMessage.value = ''
  successMessage.value = ''
  if (passwordForm.value.new_password !== passwordForm.value.confirm_password) {
    errorMessage.value = t('accountSecurity.mismatch')
    return
  }
  if (passwordForm.value.new_password.length < 8) {
    errorMessage.value = t('accountSecurity.tooShort')
    return
  }
  try {
    await settingsStore.changePassword({ ...passwordForm.value })
    successMessage.value = t('accountSecurity.changed')
    passwordForm.value = { current_password: '', new_password: '', confirm_password: '' }
  } catch (error) {
    errorMessage.value = extractErrorMessage(error, t('accountSecurity.changeError'))
  }
}

function closeDeleteModal() {
  if (isDeleting.value) return
  showDeleteModal.value = false
  confirmationInput.value = ''
  deleteError.value = ''
}

async function handleDeleteAccount() {
  if (!isConfirmationValid.value) return
  isDeleting.value = true
  deleteError.value = ''
  try {
    await axios.delete('/users/me/account', { data: { confirmation: BACKEND_CONFIRMATION } })
    currentUserStore.logout()
  } catch (error) {
    // A 409 ownership conflict explains itself in the body.
    deleteError.value = extractErrorMessage(error, t('accountSecurity.deleteError'))
  } finally {
    isDeleting.value = false
  }
}
</script>

<style scoped>
.labinux-security-form {
  gap: 14px;
}

.labinux-security-form .labinux-field {
  max-width: 420px;
}

.labinux-security-submit {
  width: fit-content;
}

.labinux-security-success {
  margin: 0;
  color: var(--color-success-text);
  font-size: var(--font-size-control);
}

.labinux-security-delete {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 24px;
}

.labinux-security-delete > div {
  flex: 1 1 360px;
}

.labinux-security-delete-btn {
  border-color: var(--color-danger-border);
  color: var(--color-danger-text);
}

.labinux-security-dialog-text {
  margin: 0;
  color: var(--color-text-secondary);
}
</style>
