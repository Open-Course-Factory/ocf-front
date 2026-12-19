<!-- "Vérifier son adresse mail" (board VerifyEmail of #452). Four ways in:
     the sign-up (the address comes in the history state, decision 7), the
     link of the message (?token=), the billing pages' guard (signed in, not
     verified), and a direct visit, which opens the code form (decision 8).
     The verification never blocks the sign-in: only subscriptions need it. -->
<template>
  <AuthLayout :title="t(`verifyEmail.${screen.key}.title`)" :icon="screen.icon" :tone="screen.tone" :icon-spins="state === 'checking'">
    <i18n-t v-if="state === 'sent'" keypath="verifyEmail.sent.text" tag="p" scope="global" class="labinux-auth-text">
      <template #email><strong>{{ email }}</strong></template>
    </i18n-t>
    <p v-else class="labinux-auth-text">{{ t(`verifyEmail.${screen.key}.text`) }}</p>

    <template v-if="state === 'sent'">
      <p v-if="resent" class="labinux-notice labinux-notice--success" role="status" data-testid="verify-resent">
        <CircleCheck :size="18" aria-hidden="true" />{{ t('verifyEmail.sent.resent') }}
      </p>
      <p v-else-if="error" class="labinux-notice labinux-notice--danger" role="alert">
        <CircleAlert :size="18" aria-hidden="true" />{{ t(`verifyEmail.errors.${error}`) }}
      </p>
      <p v-else class="labinux-auth-text labinux-auth-text--muted">{{ t('verifyEmail.sent.notArrived') }}</p>
    </template>
    <p v-if="state === 'verified'" class="labinux-auth-text labinux-auth-text--muted">
      {{ t(userStore.isAuthenticated ? 'verifyEmail.verified.countdown' : 'verifyEmail.verified.countdownSignedOut', { seconds: countdown }) }}
    </p>

    <template v-if="state === 'sent' || state === 'verified' || state === 'already'">
      <button v-if="userStore.isAuthenticated" type="button" class="btn btn-primary labinux-auth-action" data-testid="verify-continue" @click="goOn">
        {{ t('verifyEmail.continue') }}
      </button>
      <router-link v-else to="/login" class="btn btn-primary labinux-auth-action" data-testid="verify-sign-in">
        {{ t('verifyEmail.signIn') }}
      </router-link>
    </template>

    <template v-if="state === 'sent'">
      <button type="button" class="btn btn-neutral labinux-auth-action" :disabled="!canResend" data-testid="verify-resend" @click="resend">
        {{ resendLabel }}
      </button>
      <p class="labinux-auth-note">
        {{ t('verifyEmail.sent.codeToo') }}
        <button type="button" data-testid="verify-enter-code" @click="state = 'code'">{{ t('verifyEmail.sent.enterCode') }}</button>
      </p>
    </template>

    <template v-if="state === 'code'">
      <form class="labinux-form" novalidate data-testid="verify-code-form" @submit.prevent="verifyCode">
        <AuthField id="code" v-model="code" :label="t('verifyEmail.code.label')" :hint="t('verifyEmail.code.hint')"
          :error="codeError" testid="verify-code" mono />
        <SubmitButton :busy="false" :label="t('verifyEmail.code.submit')" testid="verify-code-submit" />
      </form>
      <hr class="labinux-auth-divider" />
      <h2 class="labinux-auth-subtitle">{{ t('verifyEmail.code.notReceived') }}</h2>
    </template>

    <form v-if="state === 'code' || state === 'expired' || state === 'invalid'" class="labinux-form" novalidate
      data-testid="verify-resend-form" @submit.prevent="resend">
      <AuthField id="resend-email" v-model="email" :label="t('verifyEmail.emailLabel')" type="email" autocomplete="email"
        hint="" :error="resendError" testid="verify-resend-email" />
      <button v-if="state === 'code'" type="submit" class="btn btn-neutral labinux-auth-action" :disabled="!canResend" data-testid="verify-resend-submit">
        {{ resendLabel }}
      </button>
      <SubmitButton v-else :busy="isResending" :label="t('verifyEmail.newLink')" testid="verify-resend-submit" />
    </form>
  </AuthLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CircleAlert, CircleCheck, Clock, Loader2, Mail, Unlink } from 'lucide-vue-next'
import { useEmailVerification } from '../../composables/useEmailVerification'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useTranslations } from '../../composables/useTranslations'
import { landingPageOutsideTheApp } from '../../composables/useLandingPage'
import { inAppPath } from '../../utils/inAppPath'
import { looksLikeEmailAddress } from '../../utils/emailAddress'
import AuthLayout from '../Auth/AuthLayout.vue'
import AuthField from '../Auth/AuthField.vue'
import SubmitButton from '../Auth/SubmitButton.vue'

// ponytail: "48 heures" is written in the copy, as ocf-core does not send the
// link's lifetime yet (decision 11 kept the text, see #452).
const { t } = useTranslations({
  en: {
    verifyEmail: {
      resend: 'Send the link again',
      resendIn: 'Send the link again in {time}',
      signIn: 'Sign in',
      continue: 'Continue',
      emailLabel: 'Email address',
      invalidEmail: 'This email address is not valid.',
      sent: {
        title: 'Verify your email address',
        text: 'Labinux sent a link to {email}. Click it to turn on every feature of your account. The link stays valid for 48 hours.',
        notArrived: 'The message has not arrived? Look in your spam, then ask for a new link.',
        resent: 'Labinux has just sent the link again. Look in your mailbox.',
        codeToo: 'The message also holds a code.',
        enterCode: 'Enter the code'
      },
      newLink: 'Send a new link',
      code: {
        title: 'Verify your email address',
        text: 'Click the link in the message Labinux sent you, or paste here the code it holds.',
        label: 'Verification code',
        hint: 'The code has 64 characters.',
        incomplete: 'Paste the whole code: it has 64 characters.',
        submit: 'Check the code',
        notReceived: 'You did not get the message?'
      },
      checking: { title: 'Checking your address', text: 'Labinux is checking the link. It takes a few seconds.' },
      verified: {
        title: 'Email address verified',
        text: 'You now have every feature of Labinux, subscriptions included.',
        countdown: 'Labinux takes you to your home page in {seconds} seconds.',
        countdownSignedOut: 'Labinux takes you to the sign-in page in {seconds} seconds.'
      },
      expired: {
        title: 'This link has expired',
        text: 'A verification link stays valid for 48 hours. Ask for a new one: Labinux sends it to the address below.'
      },
      invalid: {
        title: 'This link does not work',
        text: 'The link is incomplete, or it was already used. Enter your email address: Labinux sends you a new link.'
      },
      already: { title: 'Email address already verified', text: 'You have every feature of Labinux. Sign in to go on.' },
      alreadySignedIn: { title: 'Email address already verified', text: 'You have every feature of Labinux.' },
      errors: {
        tooManyAttempts: 'You asked for too many links. Try again in a few minutes.',
        resendFailed: 'Labinux could not send the link. Try again in a moment.'
      }
    }
  },
  fr: {
    verifyEmail: {
      resend: 'Renvoyer le lien',
      resendIn: 'Renvoyer le lien dans {time}',
      signIn: 'Se connecter',
      continue: 'Continuer',
      emailLabel: 'Adresse mail',
      invalidEmail: 'Cette adresse mail n\'est pas valide.',
      sent: {
        title: 'Vérifiez votre adresse mail',
        text: 'Labinux a envoyé un lien à {email}. Cliquez dessus pour activer toutes les fonctions de votre compte. Le lien reste valable 48 heures.',
        notArrived: 'Le message n\'est pas arrivé\u00a0? Regardez dans vos spams, puis demandez un nouveau lien.',
        resent: 'Labinux vient de renvoyer le lien. Regardez dans votre boîte mail.',
        codeToo: 'Le message contient aussi un code.',
        enterCode: 'Saisir le code'
      },
      newLink: 'Envoyer un nouveau lien',
      code: {
        title: 'Vérifiez votre adresse mail',
        text: 'Cliquez sur le lien du message que Labinux vous a envoyé, ou collez ici le code qu\'il contient.',
        label: 'Code de vérification',
        hint: 'Le code compte 64 caractères.',
        incomplete: 'Collez le code en entier\u00a0: il compte 64 caractères.',
        submit: 'Valider le code',
        notReceived: 'Vous n\'avez pas reçu le message\u00a0?'
      },
      checking: { title: 'Vérification de votre adresse', text: 'Labinux vérifie le lien. Cela prend quelques secondes.' },
      verified: {
        title: 'Adresse mail vérifiée',
        text: 'Vous avez maintenant accès à toutes les fonctions de Labinux, dont les abonnements.',
        countdown: 'Labinux vous emmène sur votre page d\'accueil dans {seconds} secondes.',
        countdownSignedOut: 'Labinux vous emmène sur la page de connexion dans {seconds} secondes.'
      },
      expired: {
        title: 'Ce lien a expiré',
        text: 'Un lien de vérification reste valable 48 heures. Demandez-en un nouveau\u00a0: Labinux l\'envoie à l\'adresse ci-dessous.'
      },
      invalid: {
        title: 'Ce lien ne fonctionne pas',
        text: 'Le lien est incomplet, ou il a déjà servi. Indiquez votre adresse mail\u00a0: Labinux vous envoie un nouveau lien.'
      },
      already: { title: 'Adresse mail déjà vérifiée', text: 'Vous avez accès à toutes les fonctions de Labinux. Connectez-vous pour continuer.' },
      alreadySignedIn: { title: 'Adresse mail déjà vérifiée', text: 'Vous avez accès à toutes les fonctions de Labinux.' },
      errors: {
        tooManyAttempts: 'Vous avez demandé trop de liens. Réessayez dans quelques minutes.',
        resendFailed: 'Labinux n\'a pas pu envoyer le lien. Réessayez dans un instant.'
      }
    }
  }
})

// The token of the link and the code of the message are the same 64 hex characters.
const VERIFICATION_CODE = /^[a-f0-9]{64}$/

type State = 'sent' | 'code' | 'checking' | 'verified' | 'expired' | 'invalid' | 'already'

const route = useRoute()
const router = useRouter()
const userStore = useCurrentUserStore()
const { error, isResending, canResend, formatCooldown, verifyEmail, resendVerification, startCooldown, clearError } = useEmailVerification()

const state = ref<State>('checking')
const email = ref('')
const resent = ref(false)
const emailError = ref('')
const code = ref('')
const codeError = ref('')
const countdown = ref(5)
let countdownTimer: ReturnType<typeof setInterval> | undefined

// The header of each screen: the code form and the sent screen share theirs.
const SCREENS = {
  sent: { key: 'sent', icon: Mail, tone: 'info' },
  code: { key: 'code', icon: Mail, tone: 'info' },
  checking: { key: 'checking', icon: Loader2, tone: 'info' },
  verified: { key: 'verified', icon: CircleCheck, tone: 'success' },
  expired: { key: 'expired', icon: Clock, tone: 'warning' },
  invalid: { key: 'invalid', icon: Unlink, tone: 'danger' },
  already: { key: userStore.isAuthenticated ? 'alreadySignedIn' : 'already', icon: CircleCheck, tone: 'success' }
} as const
const screen = computed(() => SCREENS[state.value])

const resendLabel = computed(() => canResend.value ? t('verifyEmail.resend') : t('verifyEmail.resendIn', { time: formatCooldown.value }))
const resendError = computed(() => emailError.value || (error.value ? t(`verifyEmail.errors.${error.value}`) : ''))

onUnmounted(() => clearInterval(countdownTimer))

onMounted(async () => {
  const token = typeof route.query.token === 'string' ? route.query.token : ''
  if (token) {
    await verify(token)
    return
  }

  const signedUpEmail = window.history.state?.signedUpEmail
  if (typeof signedUpEmail === 'string' && signedUpEmail) {
    email.value = signedUpEmail
    state.value = 'sent'
    // The sign-up has just sent the first link.
    startCooldown()
    return
  }

  if (!userStore.isAuthenticated) {
    state.value = 'code'
    return
  }

  // The billing pages' guard may have read a stale "not verified": ask
  // ocf-core before showing anything (a spent link cannot be resent).
  email.value = userStore.userEmail || ''
  try {
    const status = await userStore.refreshVerificationStatus()
    if (status.verified) {
      // A `redirect` means the guard bounced them here: send them on.
      if (route.query.redirect) {
        await goOn()
        return
      }
      state.value = 'already'
      return
    }
  } catch (statusError) {
    console.warn('Could not confirm verification status:', statusError)
  }
  state.value = 'sent'
})

async function verify(token: string) {
  if (!VERIFICATION_CODE.test(token)) {
    state.value = 'invalid'
    return
  }
  state.value = 'checking'
  try {
    await verifyEmail(token)
    state.value = 'verified'
    if (userStore.isAuthenticated) {
      userStore.emailVerified = true
      userStore.refreshVerificationStatus().catch(() => {})
    }
    startCountdown()
  } catch (err: any) {
    const status = err.response?.status
    if (status === 410) {
      email.value = err.response?.data?.email || userStore.userEmail || email.value
      state.value = 'expired'
    } else if (status === 409) {
      state.value = 'already'
    } else {
      state.value = 'invalid'
    }
  }
}

async function verifyCode() {
  codeError.value = VERIFICATION_CODE.test(code.value.trim()) ? '' : t('verifyEmail.code.incomplete')
  if (!codeError.value) await verify(code.value.trim())
}

async function resend() {
  clearError()
  emailError.value = looksLikeEmailAddress(email.value) ? '' : t('verifyEmail.invalidEmail')
  if (emailError.value) return
  if (await resendVerification(email.value)) {
    resent.value = true
    state.value = 'sent'
  }
}

// Decision 9: the same home as the sign-in; a signed-out person signs in first.
async function goOn() {
  clearInterval(countdownTimer)
  const redirect = inAppPath(route.query.redirect)
  if (redirect) router.push(redirect)
  else if (userStore.isAuthenticated) router.push(await landingPageOutsideTheApp())
  else router.push('/login')
}

function startCountdown() {
  countdown.value = 5
  countdownTimer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0) goOn()
  }, 1000)
}
</script>

<style scoped>
.labinux-auth-divider {
  margin: 0;
  border: 0;
  border-top: var(--border-width-thin) solid var(--color-border-light);
  opacity: 1;
}

.labinux-auth-subtitle {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
}
</style>
