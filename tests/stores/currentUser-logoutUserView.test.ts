/**
 * The user view is remembered by the browser. Left on at sign-out, it would
 * hide the administrator's data at the next sign-in, with nothing said.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../../src/router', () => ({
  default: { currentRoute: { value: { meta: {}, path: '/' } }, push: vi.fn() }
}))

import { useCurrentUserStore } from '../../src/stores/currentUser'
import { useAdminViewMode } from '../../src/composables/useAdminViewMode'

describe('signing out of the user view', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useAdminViewMode().setViewAsStandardUser(true)
  })

  it.each(['logout', 'autoLogout'] as const)('%s gives the administrator view back', async (signOut) => {
    await useCurrentUserStore()[signOut]()

    // What the next page load reads from the browser.
    useAdminViewMode().initViewMode()
    expect(useAdminViewMode().viewAsStandardUser.value).toBe(false)
    expect(localStorage.getItem('adminViewAsStandardUser')).toBeNull()
  })
})
