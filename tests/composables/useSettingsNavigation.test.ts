/**
 * "Retour à l'application" goes back to the page the user left for the account
 * area, never to a page that only passes through: the return from Stripe.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('../../src/stores/userSettings', () => ({ useUserSettingsStore: () => ({ settings: {} }) }))
vi.mock('../../src/composables/useLandingPage', () => ({ DEFAULT_LANDING_PAGE: '/my-machines' }))

import { useSettingsNavigation } from '../../src/composables/useSettingsNavigation'

const page = (fullPath: string, meta: Record<string, unknown> = {}) => ({ fullPath, meta }) as any

describe('useSettingsNavigation', () => {
  beforeEach(() => {
    push.mockReset()
    useSettingsNavigation().previousRoute.value = null
  })

  it('goes back to the page the user came from', () => {
    const nav = useSettingsNavigation()
    nav.storePreviousRoute(page('/labs'))
    nav.goBackFromSettings()
    expect(push).toHaveBeenCalledWith('/labs')
  })

  it('does not go back to the return from Stripe', () => {
    const nav = useSettingsNavigation()
    nav.storePreviousRoute(page('/labs'))
    nav.storePreviousRoute(page('/account/checkout/success', { passThrough: true }))
    nav.goBackFromSettings()
    expect(push).toHaveBeenCalledWith('/labs')
  })
})
