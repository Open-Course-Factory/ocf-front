<template>
  <AuthLayout :title="t('login.title')" :lead="t('login.lead')" :error="errorMessage">
    <form class="labinux-form" data-testid="login-form" novalidate @submit.prevent="handleSubmit">
      <AuthField id="email" v-model="loginStore.email" :label="t('login.emailLabel')" type="email" autocomplete="email" testid="login-email-input" />
      <AuthField
        id="password"
        v-model="loginStore.password"
        :label="t('login.passwordLabel')"
        type="password"
        autocomplete="current-password"
        testid="login-password-input"
        reveal
      >
        <template #aside>
          <router-link to="/forgot-password" data-testid="login-forgot-password">{{ t('login.forgotPassword') }}</router-link>
        </template>
      </AuthField>
      <label class="labinux-check labinux-auth-remember">
        <input v-model="loginStore.rememberMe" type="checkbox" data-testid="login-remember-me" />
        {{ t('login.rememberMe') }}
      </label>
      <button type="submit" class="btn btn-primary labinux-auth-action" data-testid="login-submit" :aria-busy="isLoading || undefined" :aria-disabled="isLoading || undefined">
        <Loader2 v-if="isLoading" :size="18" class="ocf-spin" aria-hidden="true" />
        {{ isLoading ? t('login.signingIn') : t('login.submitButton') }}
      </button>
    </form>
    <p class="labinux-auth-note" data-testid="login-register-link">
      {{ t('login.noAccount') }} <router-link to="/register">{{ t('login.registerLink') }}</router-link>
    </p>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import AuthLayout from '../Auth/AuthLayout.vue';
import AuthField from '../Auth/AuthField.vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
import { useLoginStore } from '../../stores/login.ts';
import { useCurrentUserStore } from '../../stores/currentUser.ts';
import { useUserSettingsStore } from '../../stores/userSettings.ts';
import { useLocale } from '../../composables/useLocale';
import { useTheme } from '../../composables/useTheme';
import { useFeatureFlags } from '../../composables/useFeatureFlags';
import { DEFAULT_LANDING_PAGE, resolveLandingPage } from '../../composables/useLandingPage';
import { useTranslations } from '../../composables/useTranslations';
import { inAppPath } from '../../utils/inAppPath';

const { t } = useTranslations({
  en: {
    login: {
      title: 'Sign in to Labinux',
      lead: 'Find your labs, your classes and your machines.',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      rememberMe: 'Stay signed in on this device',
      forgotPassword: 'Forgot your password?',
      submitButton: 'Sign in',
      signingIn: 'Signing in',
      noAccount: 'No account yet?',
      registerLink: 'Create an account',
      missingFields: 'Enter your email address and your password.',
      invalidCredentials: 'The email address or the password matches no account. Check them, then try again.',
      timeout: 'The server did not answer in time. Try again in a moment.'
    }
  },
  fr: {
    login: {
      title: 'Connexion à Labinux',
      lead: 'Retrouvez vos labs, vos classes et vos machines.',
      emailLabel: 'Adresse mail',
      passwordLabel: 'Mot de passe',
      rememberMe: 'Rester connecté sur cet appareil',
      forgotPassword: 'Mot de passe oublié\u00a0?',
      submitButton: 'Se connecter',
      signingIn: 'Connexion en cours',
      noAccount: 'Vous n\'avez pas encore de compte\u00a0?',
      registerLink: 'Créer un compte',
      missingFields: 'Indiquez votre adresse mail et votre mot de passe.',
      invalidCredentials: 'L\'adresse mail ou le mot de passe ne correspond à aucun compte. Vérifiez-les, puis réessayez.',
      timeout: 'Le serveur n\'a pas répondu à temps. Réessayez dans un instant.'
    }
  }
});

const route = useRoute();
const loginStore = useLoginStore();
const currentUserStore = useCurrentUserStore();
const settingsStore = useUserSettingsStore();
const { setLocale } = useLocale();
const { setTheme } = useTheme();
const { refreshAfterLogin, waitForInitialization } = useFeatureFlags();
const errorMessage = ref('');
const isLoading = ref(false);
const LOGIN_TIMEOUT_MS = 15000;

async function handleSubmit() {
  // The button stays clickable while waiting (it keeps its look): one request at a time.
  if (isLoading.value) return;
  if (!loginStore.email || !loginStore.password) {
    errorMessage.value = t('login.missingFields');
    return;
  }
  errorMessage.value = '';
  isLoading.value = true;
  try {
    // A bounded wait: a login whose answer never arrives must end on a
    // message the user can act on, not on a spinner that never stops.
    const responseLogin = await axios.post('/auth/login', {
      email: loginStore.email,
      password: loginStore.password
    }, { timeout: LOGIN_TIMEOUT_MS });

    currentUserStore.setSecretToken(responseLogin.data.access_token, loginStore.rememberMe);
    currentUserStore.userName = responseLogin.data.user_name;
    currentUserStore.userDisplayName = responseLogin.data.display_name || responseLogin.data.user_name;
    currentUserStore.userId = responseLogin.data.user_id;
    currentUserStore.userRoles = responseLogin.data.user_roles;
    currentUserStore.userEmail = responseLogin.data.email || loginStore.email;
    currentUserStore.emailVerified = responseLogin.data.email_verified || false;
    currentUserStore.emailVerifiedAt = responseLogin.data.email_verified_at || null;
  } catch (error) {
    console.error('Error during login:', error);
    errorMessage.value = t((error as { code?: string }).code === 'ECONNABORTED' ? 'login.timeout' : 'login.invalidCredentials');
    isLoading.value = false;
    return;
  }

  // Redirect separately so redirect errors don't show "invalid credentials"
  // Don't reset isLoading: the component unmounts on successful navigation
  await redirect();
}

async function redirect() {
  if (currentUserStore.secretToken) {
    try {
      await currentUserStore.loadUserData()
      await refreshAfterLogin()
      await waitForInitialization()
      await currentUserStore.loadPermissions()

      // Load user settings
      const settings = await settingsStore.loadSettings();

      // Apply settings
      if (settings.preferred_language) {
        setLocale(settings.preferred_language);
      }
      if (settings.theme) {
        setTheme(settings.theme as 'light' | 'dark' | 'auto');
      }

      const landingPage = await resolveLandingPage();

      // Go back where the user was (e.g. after session expiry), but only to a path inside the app
      const targetPage = inAppPath(route.query.redirect) ?? landingPage

      // Full page reload to cleanly transition from public to authenticated app shell
      window.location.href = targetPage;
    } catch (error) {
      console.error('Error during redirect:', error);
      window.location.href = DEFAULT_LANDING_PAGE;
    }
  }
}
</script>

<style scoped>
.labinux-auth-remember {
  margin: -8px 0;
  font-size: var(--font-size-control);
}
</style>
