/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

import { onMounted, ref } from 'vue'
import { useVisiblePolling } from './useVisiblePolling'

/**
 * The refresh of a monitoring page: one load on mount, then one every
 * `intervalMs` while the tab is shown. A failed load keeps the figures already
 * on screen: `refreshedAt` stays the time of the last good one, and `failed`
 * says the page is showing older figures.
 */
export function useLiveRefresh(load: () => Promise<void>, intervalMs: number) {
  const refreshedAt = ref<Date | null>(null)
  const failed = ref(false)
  const refreshing = ref(false)

  async function refresh() {
    refreshing.value = true
    try {
      await load()
      refreshedAt.value = new Date()
      failed.value = false
    } catch {
      failed.value = true
    } finally {
      refreshing.value = false
    }
  }

  onMounted(refresh)
  useVisiblePolling(refresh, intervalMs)

  return { refreshedAt, failed, refreshing, refresh }
}
