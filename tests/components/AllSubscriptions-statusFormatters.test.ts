/**
 * Characterization pins for AllSubscriptions.vue status rendering.
 *
 * AllSubscriptions currently reimplements getStatusClass / getStatusIcon
 * locally (switch statements). The dedupe batch (#268, I7) delegates these to
 * the shared useStatusFormatters('subscription') composable.
 *
 * These pins capture the rendered class. The status badge no longer draws a
 * FontAwesome icon (board 458: lucide only), so only its class and text remain.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../../src/components/Subscription/composables/useSubscriptionTranslations', () => ({
  useSubscriptionTranslations: () => ({
    t: (key: string) => key,
  }),
}))

vi.mock('../../src/composables/useAdminViewMode', () => {
  const { ref } = require('vue')
  return {
    useAdminViewMode: () => ({
      isAdmin: ref(true),
    }),
  }
})

import AllSubscriptions from '../../src/components/Subscription/Dashboard/AllSubscriptions.vue'

async function mountExpanded(status: string) {
  const wrapper = mount(AllSubscriptions, {
    props: {
      subscriptions: [{ id: 's1', status, subscription_plan: { name: 'Plan A' } }],
      isLoading: false,
    },
    global: {
      stubs: {
        AdminBadge: { template: '<span class="admin-badge-stub" />' },
      },
    },
  })
  // Cards live behind the collapsed header — expand to render the status badge.
  await wrapper.find('.collapsible-header').trigger('click')
  return wrapper
}

describe('AllSubscriptions — status class (identical to shared composable, safe to delegate)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const classCases: Array<[string, string]> = [
    ['active', 'text-success'],
    ['trialing', 'text-info'],
    ['canceled', 'text-warning'],
    ['past_due', 'text-danger'],
    ['unpaid', 'text-danger'],
    ['incomplete', 'text-muted'],
    ['something-unknown', 'text-secondary'],
  ]

  it.each(classCases)('status "%s" → badge class "%s"', async (status, expectedClass) => {
    const wrapper = await mountExpanded(status)
    expect(wrapper.find('.status-badge').classes()).toContain(expectedClass)
  })
})
