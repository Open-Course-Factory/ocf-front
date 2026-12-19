<!-- "Mot de passe oublié" and "Nouveau mot de passe" (boards ForgotPassword
     and NewPassword of #452). /forgot-password and /password-reset ask for a
     link; /reset-password?token= chooses the password. The mails already sent
     use all three. -->
<template>
  <AuthLayout
    v-if="step === 'request'"
    :title="t('passwordReset.request.title')"
    :lead="t('passwordReset.request.lead')"
    :error="errorMessage"
  >
    <form class="labinux-form" novalidate data-testid="reset-request-form" @submit.prevent="requestLink">
      <AuthField
        id="email"
        v-model="email"
        :label="t('passwordReset.emailLabel')"
        type="email"
        autocomplete="email"
        hint=""
        :error="emailError"
        testid="reset-email"
      />
      <SubmitButton :busy="isLoading" :label="t('passwordReset.request.submit')" testid="reset-request-submit" />
    </form>
    <BackToLogin />
  </AuthLayout>

  <AuthLayout v-else-if="step === 'sent'" :title="t('passwordReset.sent.title')" :icon="MailCheck">
    <i18n-t keypath="passwordReset.sent.text" tag="p" scope="global" class="labinux-auth-text">
      <template #email><strong>{{ email }}</strong></template>
    </i18n-t>
    <p class="labinux-auth-text labinux-auth-text--muted">{{ t('passwordReset.sent.nothing') }}</p>
    <button
      type="button"
      class="btn btn-neutral labinux-auth-action"
      :disabled="resendCooldown > 0"
      data-testid="reset-resend"
      @click="requestLink"
    >
      {{ resendCooldown > 0 ? t('passwordReset.sent.resendIn', { time: formatClock(resendCooldown) }) : t('passwordReset.sent.resend') }}
    </button>
    <BackToLogin />
  </AuthLayout>

  <AuthLayout
    v-else-if="step === 'reset'"
    :title="t('passwordReset.reset.title')"
    :lead="t('passwordReset.reset.lead')"
    :error="errorMessage"
  >
    <form class="labinux-form" novalidate data-testid="reset-password-form" @submit.prevent="saveNewPassword">
      <NewPasswordFields v-model:password="newPassword" v-model:confirm="confirmPassword" :submitted="submitted" />
      <SubmitButton :busy="isLoading" :label="t('passwordReset.reset.submit')" testid="reset-password-submit" />
    </form>
    <BackToLogin />
  </AuthLayout>

  <AuthLayout v-else-if="step === 'success'" :title="t('passwordReset.success.title')" :icon="CircleCheck" tone="success">
    <p class="labinux-auth-text">{{ t('passwordReset.success.text') }}</p>
    <router-link to="/login" class="btn btn-primary labinux-auth-action" data-testid="reset-sign-in">
      {{ t('passwordReset.signIn') }}
    </router-link>
  </AuthLayout>

  <AuthLayout v-else :title="t('passwordReset.invalid.title')" :icon="Unlink" tone="danger">
    <p class="labinux-auth-text">{{ t('passwordReset.invalid.text') }}</p>
    <router-link to="/forgot-password" class="btn btn-primary labinux-auth-action" data-testid="reset-new-link">
      {{ t('passwordReset.invalid.newLink') }}
    </router-link>
    <BackToLogin />
  </AuthLayout>
</template>

<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import axios from 'axios'
import { CircleCheck, MailCheck, Unlink } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { newPasswordChosen, passwordTooWeak } from '../../utils/passwordConfirmation'
import { usePasswordRule } from '../../composables/usePasswordRule'
import { looksLikeEmailAddress } from '../../utils/emailAddress'
import { formatClock } from '../../utils/labPreparation'
import AuthLayout from '../Auth/AuthLayout.vue'
import AuthField from '../Auth/AuthField.vue'
import NewPasswordFields from '../Auth/NewPasswordFields.vue'
import SubmitButton from '../Auth/SubmitButton.vue'
import BackToLogin from '../Auth/BackToLogin.vue'

const { t } = useTranslations({
  en: {
    passwordReset: {
      emailLabel: 'Email address',
      invalidEmail: 'This email address is not valid.',
      signIn: 'Sign in',
      request: {
        title: 'Forgot your password',
        lead: 'Enter your email address. Labinux sends you a link to choose a new password.',
        submit: 'Send the link',
        failed: 'Labinux could not send the message. Try again in a moment.'
      },
      sent: {
        title: 'Check your mailbox',
        text: 'If a Labinux account uses {email}, a message has just been sent there. Its link stays valid for 1 hour.',
        nothing: 'Nothing arrived? Look in your spam, then ask for a new link.',
        resend: 'Send the link again',
        resendIn: 'Send the link again in {time}'
      },
      reset: {
        title: 'New password',
        lead: 'The link in the message stays valid for 1 hour. Choose a password you use nowhere else.',
        submit: 'Save the password',
        failed: 'Labinux could not save the password. Try again in a moment.'
      },
      success: {
        title: 'Your password has changed',
        text: 'Sign in with your new password.'
      },
      invalid: {
        title: 'This link no longer works',
        text: 'The link expired after one hour, or it was already used. Ask for a new link: Labinux sends you another message.',
        newLink: 'Ask for a new link'
      }
    }
  },
  fr: {
    passwordReset: {
      emailLabel: 'Adresse mail',
      invalidEmail: 'Cette adresse mail n\'est pas valide.',
      signIn: 'Se connecter',
      request: {
        title: 'Mot de passe oublié',
        lead: 'Indiquez votre adresse mail. Labinux vous envoie un lien pour choisir un nouveau mot de passe.',
        submit: 'Envoyer le lien',
        failed: 'Labinux n\'a pas pu envoyer le message. Réessayez dans un instant.'
      },
      sent: {
        title: 'Regardez votre boîte mail',
        text: 'Si un compte Labinux utilise {email}, un message vient d\'y partir. Son lien reste valable 1 heure.',
        nothing: 'Vous n\'avez rien reçu\u00a0? Regardez dans vos spams, puis demandez un nouveau lien.',
        resend: 'Renvoyer le lien',
        resendIn: 'Renvoyer le lien dans {time}'
      },
      reset: {
        title: 'Nouveau mot de passe',
        lead: 'Le lien du message reste valable 1 heure. Choisissez un mot de passe que vous n\'utilisez nulle part ailleurs.',
        submit: 'Enregistrer le mot de passe',
        failed: 'Labinux n\'a pas pu enregistrer le mot de passe. Réessayez dans un instant.'
      },
      success: {
        title: 'Votre mot de passe a changé',
        text: 'Connectez-vous avec votre nouveau mot de passe.'
      },
      invalid: {
        title: 'Ce lien ne fonctionne plus',
        text: 'Le lien a expiré au bout d\'une heure, ou il a déjà servi. Demandez un nouveau lien\u00a0: Labinux vous envoie un autre message.',
        newLink: 'Demander un nouveau lien'
      }
    }
  }
})

const { ruleSentence } = usePasswordRule()
const route = useRoute()
const resetToken = typeof route.query.token === 'string' ? route.query.token : ''

const step = ref<'request' | 'sent' | 'reset' | 'success' | 'invalid'>(resetToken ? 'reset' : 'request')
const email = ref('')
const emailError = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const submitted = ref(false)
const errorMessage = ref('')
const isLoading = ref(false)
const resendCooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | undefined

onUnmounted(() => clearInterval(cooldownTimer))

async function requestLink() {
  if (isLoading.value) return
  emailError.value = looksLikeEmailAddress(email.value) ? '' : t('passwordReset.invalidEmail')
  if (emailError.value) return

  isLoading.value = true
  errorMessage.value = ''
  try {
    // ocf-core answers the same whether the address has an account or not (decision 13).
    await axios.post('/auth/password-reset/request', { email: email.value })
    step.value = 'sent'
    startResendCooldown()
  } catch {
    step.value = 'request'
    errorMessage.value = t('passwordReset.request.failed')
  } finally {
    isLoading.value = false
  }
}

async function saveNewPassword() {
  if (isLoading.value) return
  submitted.value = true
  if (!newPasswordChosen(newPassword.value, confirmPassword.value)) return

  isLoading.value = true
  errorMessage.value = ''
  try {
    await axios.post('/auth/password-reset/confirm', { token: resetToken, new_password: newPassword.value })
    step.value = 'success'
  } catch (error: any) {
    // ocf-core answers 400 for a password that misses the rule (password_too_weak,
    // the link still works) and for an expired, used or unknown link (decision 12),
    // with an English sentence the page never shows.
    if (passwordTooWeak(error)) {
      errorMessage.value = ruleSentence()
    } else if (error.response?.status === 400) {
      step.value = 'invalid'
    } else {
      errorMessage.value = t('passwordReset.reset.failed')
    }
  } finally {
    isLoading.value = false
  }
}

function startResendCooldown() {
  resendCooldown.value = 60
  clearInterval(cooldownTimer)
  cooldownTimer = setInterval(() => {
    resendCooldown.value--
    if (resendCooldown.value <= 0) clearInterval(cooldownTimer)
  }, 1000)
}
</script>
