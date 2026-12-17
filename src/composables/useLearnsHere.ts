/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Whether the current organization is, for this person, a place to learn: they
 * neither teach there nor run a class. It decides what is offered, never what
 * is allowed. Their personal space, where everyone may author a lab and create
 * a class, is not one.
 */
import { computed } from 'vue'
import { useCurrentUserStore } from '../stores/currentUser'
import { useOrganizationsStore } from '../stores/organizations'
import { useUserMembershipsStore } from '../stores/userMemberships'

export function useLearnsHere() {
  const currentUser = useCurrentUserStore()
  const organizations = useOrganizationsStore()
  const memberships = useUserMembershipsStore()

  const learnsHere = computed(() => {
    const organization = organizations.currentOrganization
    if (!organization || organizations.isPersonalOrganizationContext || !memberships.isLoaded) return false
    if (currentUser.userRoles?.includes('administrator') || organization.owner_user_id === currentUser.userId) return false
    return !memberships.canAuthorInOrg(organization.id) && !memberships.groupMemberships.some(membership => memberships.canManageGroup(membership.group_id))
  })
  return { learnsHere }
}
