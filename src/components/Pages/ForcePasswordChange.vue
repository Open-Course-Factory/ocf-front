<!-- The forced change (board ForceChange of #452). An organisation imposes it,
     by an import or by regenerating a class's passwords (decision 14). Every
     signed-in route leads here until the password is changed. -->
<template>
  <AuthLayout :title="t('forcePassword.title')" :lead="t('forcePassword.lead')" :error="error">
    <form class="labinux-form" novalidate data-testid="force-password-form" @submit.prevent="handleSubmit">
      <NewPasswordFields v-model:password="newPassword" v-model:confirm="confirmPassword" :submitted="submitted" />
      <SubmitButton :busy="isSubmitting" :label="t('forcePassword.submit')" testid="force-password-submit" />
    </form>
    <button type="button" class="labinux-auth-back labinux-auth-back--muted" data-testid="force-password-logout" @click="userStore.logout()">
      <LogOut :size="16" aria-hidden="true" />{{ t('forcePassword.logout') }}
    </button>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { LogOut } from 'lucide-vue-next'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useTranslations } from '../../composables/useTranslations'
import { landingPageOutsideTheApp } from '../../composables/useLandingPage'
import { newPasswordChosen, passwordTooWeak } from '../../utils/passwordConfirmation'
import { usePasswordRule } from '../../composables/usePasswordRule'
import AuthLayout from '../Auth/AuthLayout.vue'
import NewPasswordFields from '../Auth/NewPasswordFields.vue'
import SubmitButton from '../Auth/SubmitButton.vue'

const { t } = useTranslations({
  en: {
    forcePassword: {
      title: 'Choose a password',
      lead: 'Your organisation asks you to choose your own password before you go on.',
      submit: 'Save and continue',
      logout: 'Sign out',
      failed: 'Labinux could not save the password. Try again in a moment.'
    }
  },
  fr: {
    forcePassword: {
      title: 'Choisir un mot de passe',
      lead: 'Votre organisation vous demande de choisir votre propre mot de passe avant de continuer.',
      submit: 'Enregistrer et continuer',
      logout: 'Se déconnecter',
      failed: 'Labinux n\'a pas pu enregistrer le mot de passe. Réessayez dans un instant.'
    }
  }
})

const { ruleSentence } = usePasswordRule()
const router = useRouter()
const userStore = useCurrentUserStore()

const newPassword = ref('')
const confirmPassword = ref('')
const submitted = ref(false)
const error = ref('')
const isSubmitting = ref(false)

async function handleSubmit() {
  if (isSubmitting.value) return
  submitted.value = true
  if (!newPasswordChosen(newPassword.value, confirmPassword.value)) return

  isSubmitting.value = true
  error.value = ''
  try {
    await axios.post('/users/me/force-change-password', {
      new_password: newPassword.value,
      confirm_password: confirmPassword.value
    })
  } catch (err) {
    // Decision 12: ocf-core's own words are English and technical; the page says what to do.
    error.value = passwordTooWeak(err) ? ruleSentence() : t('forcePassword.failed')
    isSubmitting.value = false
    return
  }

  userStore.clearForcePasswordChange()
  router.push(await landingPageOutsideTheApp())
}
</script>
