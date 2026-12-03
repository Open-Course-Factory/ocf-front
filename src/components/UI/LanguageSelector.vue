<template>
  <SegmentedControl
    :model-value="currentLocale"
    :options="supportedLocales.map(code => ({ value: code, text: code.toUpperCase(), label: getLocaleInfo(code).name }))"
    :label="t('languageSelector.label')"
    @update:model-value="choose"
  />
</template>

<script setup lang="ts">
import { useLocale } from '../../composables/useLocale'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useUserSettingsStore } from '../../stores/userSettings'
import { useTranslations } from '../../composables/useTranslations'
import SegmentedControl from './SegmentedControl.vue'

const { t } = useTranslations({
  en: { languageSelector: { label: 'Language' } },
  fr: { languageSelector: { label: 'Langue' } }
})

const { currentLocale, supportedLocales, setLocale, getLocaleInfo } = useLocale()

// A signed-in user's language is also saved to their
// settings, which Layout and Login apply on every load; a visitor's stays in
// this browser (setLocale). Not in setLocale itself: Layout calls it to apply
// the saved value, and it would send it straight back.
function choose(code: string) {
  setLocale(code)
  if (useCurrentUserStore().isAuthenticated) {
    // The page already speaks the choice; a failed save only means the next load speaks the old one.
    useUserSettingsStore().updateSettings({ preferred_language: code }).catch(() => {})
  }
}
</script>
