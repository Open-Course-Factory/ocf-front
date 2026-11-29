<template>
  <!-- Pills where there is room and few languages (public pages), the list elsewhere. -->
  <SegmentedControl
    v-if="variant === 'segmented'"
    :model-value="currentLocale"
    :options="supportedLocales.map(code => ({ value: code, text: code.toUpperCase(), label: getLocaleInfo(code).name }))"
    :label="t('languageSelector.label')"
    @update:model-value="choose"
  />
  <div v-else class="language-selector">
    <select :value="currentLocale" @change="handleLocaleChange" class="language-select">
      <option v-for="localeCode in supportedLocales" :key="`locale-${localeCode}`" :value="localeCode">
        {{ getLocaleInfo(localeCode).flag }} {{ getLocaleInfo(localeCode).name }}
      </option>
    </select>
  </div>
</template>

<script setup lang="ts">
import { useLocale } from '../../composables/useLocale'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useUserSettingsStore } from '../../stores/userSettings'
import { useTranslations } from '../../composables/useTranslations'
import SegmentedControl from './SegmentedControl.vue'

withDefaults(defineProps<{ variant?: 'select' | 'segmented' }>(), { variant: 'select' })

const { t } = useTranslations({
  en: { languageSelector: { label: 'Language' } },
  fr: { languageSelector: { label: 'Langue' } }
})

const { currentLocale, supportedLocales, setLocale, getLocaleInfo } = useLocale()

// Both variants choose here. A signed-in user's language is also saved to their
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

function handleLocaleChange(event: Event) {
  choose((event.target as HTMLSelectElement).value)
}
</script>

<style scoped>
.language-selector {
  display: inline-block;
}

.language-select {
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-md);
  border: var(--border-width-thin) solid var(--color-border-medium);
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: border-color var(--transition-base), box-shadow var(--transition-base);
  min-width: 140px;
}

.language-select:hover {
  border-color: var(--color-border-dark);
}

.language-select:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-primary);
}

.language-select option {
  padding: var(--spacing-sm);
  font-size: var(--font-size-sm);
}
</style>
