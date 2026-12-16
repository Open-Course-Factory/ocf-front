/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

import { ref } from 'vue'
import { useRouter, type RouteLocationNormalizedLoaded } from 'vue-router'
import { useUserSettingsStore } from '../stores/userSettings'
import { DEFAULT_LANDING_PAGE } from './useLandingPage'

const previousRoute = ref<string | null>(null)

export function useSettingsNavigation() {
  const router = useRouter()

  const storePreviousRoute = (from: RouteLocationNormalizedLoaded) => {
    // Only store if not coming from another settings page
    if (!from.meta.isSettings) {
      previousRoute.value = from.fullPath
    }
  }

  const goBackFromSettings = () => {
    if (previousRoute.value) {
      router.push(previousRoute.value)
    } else {
      // Use the user's default landing page from settings, or the common one as fallback
      const settingsStore = useUserSettingsStore()
      const defaultPage = settingsStore.settings.default_landing_page || DEFAULT_LANDING_PAGE
      router.push(defaultPage)
    }
  }

  return {
    storePreviousRoute,
    goBackFromSettings,
    previousRoute
  }
}
