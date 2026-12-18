<!-- Préférences (board 458, Settings "preferences"): profile, language and
     display, home page, notifications on one page. Each change saves at once;
     "Enregistré" says so in a slot that is always there, so nothing moves. -->
<template>
  <PageFrame>
    <PageHeader :title="t('accountPreferences.title')" :intro="t('accountPreferences.intro')">
      <p class="labinux-prefs-status" :class="{ 'is-error': saveState === 'error' }" role="status" data-testid="prefs-status">
        {{ saveState === 'saved' ? t('accountPreferences.saved') : saveState === 'error' ? t('accountPreferences.saveError') : '' }}
      </p>
    </PageHeader>

    <section class="labinux-panel" aria-labelledby="prefs-profile">
      <h2 id="prefs-profile" class="labinux-panel-title">{{ t('accountPreferences.profile') }}</h2>
      <dl class="labinux-facts">
        <div><dt>{{ t('accountPreferences.name') }}</dt><dd data-testid="prefs-name">{{ currentUser.userDisplayName || currentUser.userName }}</dd></div>
        <div><dt>{{ t('accountPreferences.email') }}</dt><dd data-testid="prefs-email">{{ currentUser.userEmail }}</dd></div>
      </dl>
    </section>

    <section class="labinux-panel" aria-labelledby="prefs-display">
      <h2 id="prefs-display" class="labinux-panel-title">{{ t('accountPreferences.display') }}</h2>
      <div class="labinux-prefs-grid">
        <div class="labinux-field">
          <label for="prefs-language" class="labinux-field-label">{{ t('accountPreferences.language') }}</label>
          <select id="prefs-language" v-model="form.preferred_language" class="labinux-input" data-testid="prefs-language" @change="saveLanguage">
            <option v-for="lang in settingsStore.availableLanguages" :key="lang.value" :value="lang.value">{{ lang.label }}</option>
          </select>
        </div>
        <div class="labinux-field">
          <label for="prefs-timezone" class="labinux-field-label">{{ t('accountPreferences.timezone') }}</label>
          <select id="prefs-timezone" v-model="form.timezone" class="labinux-input" data-testid="prefs-timezone" @change="save({ timezone: form.timezone })">
            <option value="">{{ t('accountPreferences.timezoneAuto', { zone: browserTimezone }) }}</option>
            <option v-for="tz in settingsStore.availableTimezones" :key="tz.value" :value="tz.value">{{ tz.label }}</option>
          </select>
        </div>
        <div class="labinux-field">
          <span id="prefs-theme" class="labinux-field-label">{{ t('accountPreferences.theme') }}</span>
          <SegmentedControl class="labinux-prefs-theme" :model-value="form.theme" :label="t('accountPreferences.theme')" :options="themeOptions" data-testid="prefs-theme" @update:model-value="saveTheme" />
        </div>
        <div class="labinux-field">
          <label for="prefs-home" class="labinux-field-label">{{ t('accountPreferences.home') }}</label>
          <select id="prefs-home" v-model="form.default_landing_page" class="labinux-input" data-testid="prefs-home" @change="save({ default_landing_page: form.default_landing_page })">
            <option v-for="page in settingsStore.availablePages" :key="page.value" :value="page.value">{{ page.label }}</option>
          </select>
        </div>
      </div>
      <label class="labinux-check">
        <input v-model="form.compact_mode" type="checkbox" data-testid="prefs-compact" @change="saveCompact" />
        {{ t('accountPreferences.compact') }}
      </label>
    </section>

    <section class="labinux-panel labinux-prefs-notifications" aria-labelledby="prefs-notifications">
      <h2 id="prefs-notifications" class="labinux-panel-title">{{ t('accountPreferences.notifications') }}</h2>
      <label class="labinux-check">
        <input v-model="form.email_notifications" type="checkbox" @change="save({ email_notifications: form.email_notifications })" />
        {{ t('accountPreferences.emailNotifications') }}
      </label>
      <label class="labinux-check">
        <input v-model="form.desktop_notifications" type="checkbox" @change="save({ desktop_notifications: form.desktop_notifications })" />
        {{ t('accountPreferences.desktopNotifications') }}
      </label>
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import SegmentedControl from '../UI/SegmentedControl.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useUserSettingsStore } from '../../stores/userSettings'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useLocale } from '../../composables/useLocale'
import { useTheme } from '../../composables/useTheme'
import { resolveLandingPage } from '../../composables/useLandingPage'
import { getBrowserTimezone } from '../../utils/formatters'

const { t } = useTranslations({
  en: {
    accountPreferences: {
      title: 'Preferences',
      intro: 'Each change is saved right away.',
      saved: 'Saved',
      saveError: 'Not saved',
      profile: 'Profile',
      name: 'Name',
      email: 'Email address',
      display: 'Language and display',
      language: 'Language',
      timezone: 'Time zone',
      timezoneAuto: "The computer's ({zone})",
      theme: 'Theme',
      themes: { light: 'Light', dark: 'Dark', auto: 'Like the computer' },
      home: 'Home page',
      compact: 'Compact display, with less room between elements',
      notifications: 'Notifications',
      emailNotifications: 'Receive emails: invoices, end of trial, places assigned',
      desktopNotifications: 'Show notifications on the computer'
    }
  },
  fr: {
    accountPreferences: {
      title: 'Préférences',
      intro: 'Labinux enregistre chaque changement tout de suite.',
      saved: 'Enregistré',
      saveError: "Le changement n'a pas pu être enregistré",
      profile: 'Profil',
      name: 'Nom',
      email: 'Adresse e-mail',
      display: 'Langue et affichage',
      language: 'Langue',
      timezone: 'Fuseau horaire',
      timezoneAuto: "Celui de l'ordinateur ({zone})",
      theme: 'Thème',
      themes: { light: 'Clair', dark: 'Sombre', auto: "Comme l'ordinateur" },
      home: "Page d'accueil",
      compact: "Affichage compact, avec moins d'espace entre les éléments",
      notifications: 'Notifications',
      emailNotifications: "Recevoir un e-mail pour chaque facture, à la fin de l'essai et quand une place vous est attribuée",
      desktopNotifications: "Afficher des notifications sur l'ordinateur"
    }
  }
})

const settingsStore = useUserSettingsStore()
const currentUser = useCurrentUserStore()
// The top bar's language and theme toggles go through the same setters.
const { setLocale } = useLocale()
const { setTheme } = useTheme()

// An empty timezone means "follow the machine" — the same rule useFormatters applies.
const browserTimezone = getBrowserTimezone()
// shortcut: ocf-core stores 'UTC' as every user's default and dates read it as "not chosen", so it shows as Automatic; drop this once ocf-core stores '' by default (ocf-core #619).
const shownTimezone = (saved?: string) => (saved === 'UTC' ? '' : saved || '')

const form = reactive({
  preferred_language: 'en',
  timezone: '',
  theme: 'light',
  default_landing_page: '',
  compact_mode: false,
  email_notifications: false,
  desktop_notifications: false
})

// The form shows what is saved: on load, after a save, and after a failed one.
async function fillForm(settings: Record<string, any>) {
  form.preferred_language = settings.preferred_language || 'en'
  form.timezone = shownTimezone(settings.timezone)
  form.theme = settings.theme || 'light'
  form.compact_mode = settings.compact_mode || false
  form.email_notifications = settings.email_notifications || false
  form.desktop_notifications = settings.desktop_notifications || false
  form.default_landing_page = await resolveLandingPage()
}

watch(() => settingsStore.settings, fillForm, { immediate: true, deep: true })

const themeOptions = computed(() => (['light', 'dark', 'auto'] as const).map(value => ({
  value, label: t(`accountPreferences.themes.${value}`), text: t(`accountPreferences.themes.${value}`)
})))

const saveState = ref<'' | 'saved' | 'error'>('')

async function save(patch: Record<string, unknown>) {
  saveState.value = ''
  try {
    await settingsStore.updateSettings(patch)
    saveState.value = 'saved'
    return true
  } catch {
    saveState.value = 'error'
    await fillForm(settingsStore.settings)
    return false
  }
}

async function saveLanguage() {
  if (await save({ preferred_language: form.preferred_language })) setLocale(form.preferred_language)
}

async function saveTheme(theme: string) {
  form.theme = theme
  if (await save({ theme })) setTheme(theme as 'light' | 'dark' | 'auto')
}

async function saveCompact() {
  if (!(await save({ compact_mode: form.compact_mode }))) return
  if (form.compact_mode) document.documentElement.setAttribute('data-compact', 'true')
  else document.documentElement.removeAttribute('data-compact')
}
</script>

<style scoped>
.labinux-prefs-status {
  min-width: 120px;
  min-height: 1.5em;
  margin: 0;
  color: var(--color-success-text);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  text-align: right;
}

.labinux-prefs-status.is-error {
  color: var(--color-danger-text);
}

.labinux-prefs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 24px;
}

.labinux-prefs-theme {
  align-self: flex-start;
}

.labinux-prefs-notifications {
  gap: 6px;
}

@media (max-width: 640px) {
  .labinux-prefs-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
