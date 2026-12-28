/**
 * Where "manage learning paths" leads, the one answer the menu and the
 * Parcours page share: a trainer writes their organization's paths, an
 * administrator the platform's.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const { canRunClassrooms, isAdmin } = vi.hoisted(() => ({ canRunClassrooms: { value: false }, isAdmin: { value: false } }))
vi.mock('../../src/composables/useClassroomEntitlement', () => ({ useClassroomEntitlement: () => ({ canRunClassrooms }) }))
vi.mock('../../src/composables/useAdminViewMode', () => ({ useAdminViewMode: () => ({ isAdmin }) }))

import { useManagePathsPage } from '../../src/composables/useManagePathsPage'

describe('useManagePathsPage', () => {
  beforeEach(() => {
    canRunClassrooms.value = false
    isAdmin.value = false
  })

  it('leads a learner nowhere', () => {
    expect(useManagePathsPage().managePage.value).toBe('')
  })

  it('leads a trainer to their organization\'s paths, even an administrator who teaches', () => {
    canRunClassrooms.value = true
    isAdmin.value = true
    const { managePage, adminOnly } = useManagePathsPage()
    expect(managePage.value).toBe('/manage-paths')
    expect(adminOnly.value).toBe(false)
  })

  it('leads an administrator who does not teach here to the platform\'s paths, as an admin-only page', () => {
    isAdmin.value = true
    const { managePage, adminOnly } = useManagePathsPage()
    expect(managePage.value).toBe('/admin/learning-paths')
    expect(adminOnly.value).toBe(true)
  })
})
