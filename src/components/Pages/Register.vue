<!-- The sign-up (board SignUp of #452). Every field says what it expects; the
     button stays active and a click shows what is missing (decision 6). A
     created account opens "Vérifiez votre adresse mail" (decision 7), which
     gets the address through the history state, never through the URL. -->
<template>
  <AuthLayout :title="t('register.title')" :lead="t('register.lead')" :error="errorMessage" wide>
    <template v-if="emailTaken" #error>
      <i18n-t keypath="register.taken" scope="global">
        <template #signIn><router-link to="/login">{{ t('register.takenSignIn') }}</router-link></template>
        <template #reset><router-link to="/forgot-password">{{ t('register.takenReset') }}</router-link></template>
      </i18n-t>
    </template>

    <form class="labinux-form" novalidate data-testid="register-form" @submit.prevent="handleSubmit">
      <div class="labinux-settings-grid">
        <AuthField id="firstName" v-model="form.firstName" :label="t('register.firstName')" autocomplete="given-name"
          hint="" :error="shownError('firstName')" testid="register-first-name" />
        <AuthField id="lastName" v-model="form.lastName" :label="t('register.lastName')" autocomplete="family-name"
          hint="" :error="shownError('lastName')" testid="register-last-name" />
      </div>
      <div class="labinux-settings-grid">
        <AuthField id="displayName" v-model="form.displayName" :label="t('register.displayName')" autocomplete="nickname"
          :hint="t('register.displayNameHint')" :hint-lines="2" :error="shownError('displayName')" testid="register-display-name" />
        <AuthField id="userName" v-model="form.userName" :label="t('register.userName')" autocomplete="username"
          :hint="t('register.userNameHint')" :hint-lines="2" :error="shownError('userName')" testid="register-user-name"
          @focusout="touched.add('userName')" />
      </div>
      <AuthField id="email" v-model="form.email" :label="t('register.email')" type="email" autocomplete="email"
        :hint="t('register.emailHint')" :error="shownError('email')" testid="register-email"
        @focusout="touched.add('email')" />
      <NewPasswordFields v-model:password="form.password" v-model:confirm="form.confirmPassword"
        :submitted="submitted" :label="t('register.password')" columns />
      <div class="labinux-auth-tos">
        <label class="labinux-check">
          <input
            id="tosAccepted"
            v-model="form.tosAccepted"
            type="checkbox"
            :aria-invalid="shownError('tosAccepted') ? 'true' : undefined"
            aria-describedby="tos-message"
            data-testid="register-tos"
          />
          <span>
            {{ t('register.tosBefore') }}
            <button type="button" class="labinux-auth-tos-link" @click="showTosModal = true">{{ t('register.tosLink') }}</button>.
          </span>
        </label>
        <p id="tos-message" class="labinux-field-help is-error labinux-auth-tos-message" data-testid="register-tos-message">
          <template v-if="shownError('tosAccepted')">
            <CircleAlert :size="16" aria-hidden="true" />{{ shownError('tosAccepted') }}
          </template>
        </p>
      </div>
      <SubmitButton :busy="isLoading" :label="isLoading ? t('register.creating') : t('register.submit')" testid="register-submit" />
    </form>
    <p class="labinux-auth-note">
      {{ t('register.haveAccount') }} <router-link to="/login">{{ t('register.signIn') }}</router-link>
    </p>

    <TermsOfServiceModal :is-open="showTosModal" @close="showTosModal = false" />
  </AuthLayout>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { CircleAlert } from 'lucide-vue-next'
import TermsOfServiceModal from '../Modals/TermsOfServiceModal.vue'
import { TOS_VERSION } from '../../config/company'
import { useTranslations } from '../../composables/useTranslations'
import { newPasswordChosen, passwordTooWeak } from '../../utils/passwordConfirmation'
import { usePasswordRule } from '../../composables/usePasswordRule'
import { looksLikeEmailAddress } from '../../utils/emailAddress'
import AuthLayout from '../Auth/AuthLayout.vue'
import AuthField from '../Auth/AuthField.vue'
import NewPasswordFields from '../Auth/NewPasswordFields.vue'
import SubmitButton from '../Auth/SubmitButton.vue'

const { t } = useTranslations({
  en: {
    register: {
      title: 'Create your Labinux account',
      lead: 'Every field is required. Labinux then sends you a link to verify your email address.',
      firstName: 'First name',
      lastName: 'Last name',
      displayName: 'Shown name',
      displayNameHint: 'The other members see this name.',
      userName: 'Username',
      userNameHint: 'At least 3 characters: letters, digits, - and _.',
      email: 'Email address',
      emailHint: 'Labinux sends the verification link there.',
      password: 'Password',
      tosBefore: 'I have read and accept the',
      tosLink: 'terms of use',
      submit: 'Create my account',
      creating: 'Creating the account',
      haveAccount: 'Already have an account?',
      signIn: 'Sign in',
      taken: 'An account already uses this email address. {signIn} or {reset}.',
      takenSignIn: 'Sign in',
      takenReset: 'choose a new password',
      failed: 'Labinux could not create the account. Try again in a moment.',
      errors: {
        firstName: 'Enter your first name.',
        lastName: 'Enter your last name.',
        displayName: 'Enter the name the other members will see.',
        userNameTooShort: 'Use at least 3 characters.',
        userNameCharacters: 'Use only letters, digits, - and _.',
        email: 'This email address is not valid.',
        tosAccepted: 'Accept the terms to create your account.'
      }
    }
  },
  fr: {
    register: {
      title: 'Créer votre compte Labinux',
      lead: 'Tous les champs sont obligatoires. Labinux vous envoie ensuite un lien pour vérifier votre adresse mail.',
      firstName: 'Prénom',
      lastName: 'Nom',
      displayName: 'Nom affiché',
      displayNameHint: 'Les autres membres voient ce nom.',
      userName: 'Nom d\'utilisateur',
      userNameHint: '3 caractères au moins\u00a0: lettres, chiffres, - et _.',
      email: 'Adresse mail',
      emailHint: 'Labinux y envoie le lien de vérification.',
      password: 'Mot de passe',
      tosBefore: 'J\'ai lu et j\'accepte les',
      tosLink: 'conditions générales d\'utilisation',
      submit: 'Créer mon compte',
      creating: 'Création du compte',
      haveAccount: 'Vous avez déjà un compte\u00a0?',
      signIn: 'Se connecter',
      taken: 'Un compte utilise déjà cette adresse mail. {signIn} ou {reset}.',
      takenSignIn: 'Connectez-vous',
      takenReset: 'choisissez un nouveau mot de passe',
      failed: 'Labinux n\'a pas pu créer le compte. Réessayez dans un instant.',
      errors: {
        firstName: 'Indiquez votre prénom.',
        lastName: 'Indiquez votre nom.',
        displayName: 'Indiquez le nom que les autres membres verront.',
        userNameTooShort: 'Utilisez 3 caractères au moins.',
        userNameCharacters: 'Utilisez seulement des lettres, des chiffres, - et _.',
        email: 'Cette adresse mail n\'est pas valide.',
        tosAccepted: 'Acceptez les conditions pour créer votre compte.'
      }
    }
  }
})

const { ruleSentence } = usePasswordRule()
const router = useRouter()

const form = reactive({
  firstName: '',
  lastName: '',
  userName: '',
  displayName: '',
  email: '',
  password: '',
  confirmPassword: '',
  tosAccepted: false
})

// A field shows its error after a click on the button, or once the person leaves it.
const submitted = ref(false)
const touched = reactive(new Set<string>())
const errorMessage = ref('')
const emailTaken = ref(false)
const isLoading = ref(false)
const showTosModal = ref(false)

watch([() => form.firstName, () => form.lastName], ([first, last]) => {
  if (first && last) form.displayName = `${first} ${last}`
})

function userNameError(userName: string): string {
  if (userName.length < 3) return t('register.errors.userNameTooShort')
  if (!/^[a-zA-Z0-9_-]+$/.test(userName)) return t('register.errors.userNameCharacters')
  return ''
}

const fieldErrors = computed<Record<string, string>>(() => ({
  firstName: form.firstName.trim() ? '' : t('register.errors.firstName'),
  lastName: form.lastName.trim() ? '' : t('register.errors.lastName'),
  displayName: form.displayName.trim() ? '' : t('register.errors.displayName'),
  userName: userNameError(form.userName),
  email: looksLikeEmailAddress(form.email) ? '' : t('register.errors.email'),
  tosAccepted: form.tosAccepted ? '' : t('register.errors.tosAccepted')
}))

function shownError(field: string): string {
  return submitted.value || touched.has(field) ? fieldErrors.value[field] : ''
}

const formReady = computed(() =>
  Object.values(fieldErrors.value).every(error => !error) && newPasswordChosen(form.password, form.confirmPassword)
)

async function handleSubmit() {
  if (isLoading.value) return
  submitted.value = true
  if (!formReady.value) return

  isLoading.value = true
  errorMessage.value = ''
  emailTaken.value = false
  try {
    await axios.post('/users', {
      email: form.email,
      password: form.password,
      firstName: form.firstName,
      lastName: form.lastName,
      userName: form.userName,
      displayName: form.displayName,
      // RGPD: the moment and the version of the terms the person accepted.
      tosAcceptedAt: new Date().toISOString(),
      tosVersion: TOS_VERSION
    })
    router.push({ name: 'VerifyEmail', state: { signedUpEmail: form.email } })
  } catch (error: any) {
    emailTaken.value = error.response?.status === 409
    // The error box takes the place of the line under the title; with a taken
    // address the #error slot adds the two ways out to the same sentence.
    if (emailTaken.value) {
      errorMessage.value = t('register.taken', { signIn: t('register.takenSignIn'), reset: t('register.takenReset') })
    } else {
      errorMessage.value = passwordTooWeak(error) ? ruleSentence() : t('register.failed')
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.labinux-auth-tos {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.labinux-auth-tos .labinux-check {
  align-items: flex-start;
  min-height: 0;
}

.labinux-auth-tos .labinux-check input {
  margin-top: 3px;
}

.labinux-auth-tos-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-link);
  font-weight: var(--font-weight-semibold);
  text-decoration: underline;
}

.labinux-auth-tos-message {
  display: flex;
  gap: 6px;
  min-height: 1.5em;
  margin: 0 0 0 28px;
}

.labinux-auth-tos-message svg {
  flex: none;
  margin-top: 2px;
}
</style>
