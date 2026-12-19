/**
 * The organisation space reads the organisation once and shares it between the
 * menu and the page. Reading it again after a save keeps the page shown: the
 * other sections keep what the person typed.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('vue-router', () => ({ useRoute: () => ({ params: { id: 'org-1' } }), useRouter: () => ({ replace: vi.fn() }) }))
const loadOrganization = vi.fn()
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ loadOrganization: (id: string) => loadOrganization(id) }),
  isPersonalOrganizationRecord: () => false,
}))
vi.mock('../../src/stores/userMemberships', () => ({
  useUserMembershipsStore: () => ({ getOrgRole: () => 'owner', canAuthorInOrg: () => true, loadMemberships: async () => {} }),
}))
vi.mock('../../src/stores/permissions', () => ({
  usePermissionsStore: () => ({ canManageOrganization: () => true, isOrganizationOwner: () => true, classroomVerdictFor: async () => true }),
}))
vi.mock('../../src/composables/useAdminViewMode', () => ({ useAdminViewMode: () => ({ isAdmin: ref(false) }) }))

import { resetOrganizationSpace, useOrganizationSpace } from '../../src/composables/useOrganizationSpace'

describe('the organisation space', () => {
  beforeEach(() => {
    resetOrganizationSpace()
    loadOrganization.mockResolvedValue({ id: 'org-1', display_name: 'Solution Exemple' })
  })

  it('keeps the page shown while it reads the same organisation again', async () => {
    const space = useOrganizationSpace()
    await space.load()
    expect(space.isLoaded.value).toBe(true)

    const again = space.reload()
    expect(space.isLoaded.value).toBe(true)
    await again
    await flushPromises()
    expect(space.organization.value?.display_name).toBe('Solution Exemple')
  })
})
