<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Light, dark or automatic, as three pills. It applies the choice through
 * useTheme, like the settings page. A signed-in user's choice is also saved to
 * their settings, which Layout applies on every load: kept only in this
 * browser, it would be overwritten on the next page.
 */
-->

<template>
  <SegmentedControl :model-value="currentTheme" :options="options" :label="t('themeToggle.label')" @update:model-value="choose" />
</template>

<script setup lang="ts">
import { Moon, Sun, SunMoon } from 'lucide-vue-next'
import { computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useTheme } from '../../composables/useTheme'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useUserSettingsStore } from '../../stores/userSettings'
import SegmentedControl from './SegmentedControl.vue'

type Theme = 'light' | 'dark' | 'auto'

const { t } = useTranslations({
  en: { themeToggle: { label: 'Theme', light: 'Light theme', dark: 'Dark theme', auto: 'Automatic theme' } },
  fr: { themeToggle: { label: 'Thème', light: 'Thème clair', dark: 'Thème sombre', auto: 'Thème automatique' } }
})

const { currentTheme, setTheme } = useTheme()
const options = computed(() => [
  { value: 'light', icon: Sun, label: t('themeToggle.light') },
  { value: 'dark', icon: Moon, label: t('themeToggle.dark') },
  { value: 'auto', icon: SunMoon, label: t('themeToggle.auto') }
])

function choose(value: string) {
  setTheme(value as Theme)
  if (useCurrentUserStore().isAuthenticated) {
    // The page already shows the choice; a failed save only means the next load shows the old one.
    useUserSettingsStore().updateSettings({ theme: value }).catch(() => {})
  }
}
</script>
