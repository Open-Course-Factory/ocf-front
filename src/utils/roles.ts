import type { MemberRole } from '../types/base'

// Mirrors ocf-core's roleHierarchy (src/auth/access/helpers.go) — one rank
// table for org and group roles. An unknown role ranks 0, as there.
const ROLE_PRIORITY: Record<MemberRole, number> = { member: 10, teacher: 30, manager: 50, owner: 100 }

export const isRoleAtLeast = (role: string | null | undefined, min: MemberRole): boolean =>
  !!role && (ROLE_PRIORITY[role as MemberRole] ?? 0) >= ROLE_PRIORITY[min]

/** The organisation roles, lowest first. */
export const ORGANIZATION_ROLES: MemberRole[] = ['member', 'teacher', 'manager', 'owner']

/**
 * May this person change or remove a member holding `targetRole`? Mirrors
 * ocf-core's member hooks (organizationHooks.go, memberRank.go with
 * ReachLowerRoles): they must manage the organisation; the owner's row is never
 * changed or removed here; the owner, or a platform administrator, reaches
 * every other member, anyone else only the roles theirs strictly outranks.
 */
export const canActOnMember = (
  actor: { canManage: boolean, isOwner: boolean, role: string | null },
  targetRole: string
): boolean =>
  actor.canManage && targetRole !== 'owner' &&
  (actor.isOwner || (ROLE_PRIORITY[actor.role as MemberRole] ?? 0) > (ROLE_PRIORITY[targetRole as MemberRole] ?? 0))

const rolesBelow = (role: string | null): MemberRole[] =>
  ORGANIZATION_ROLES.filter(r => ROLE_PRIORITY[r] < (ROLE_PRIORITY[role as MemberRole] ?? 0))

/*
 * The roles this person may give (board 457): those below their own; the owner
 * may also add another owner. Narrower than ocf-core's cap, which allows up to
 * the giver's own role, so the backend never refuses what is offered.
 */
export const rolesToChangeTo = (actor: { isOwner: boolean, role: string | null }): MemberRole[] =>
  rolesBelow(actor.isOwner ? 'owner' : actor.role)

export const rolesToAdd = (actor: { isOwner: boolean, role: string | null }): MemberRole[] =>
  actor.isOwner ? ORGANIZATION_ROLES : rolesBelow(actor.role)

/**
 * May this person reinstate or erase a former member holding `targetRole`?
 * Mirrors ocf-core's offboarding reach (memberRank.go, ReachPlainMembers): the
 * owner, or a platform administrator, reaches everyone; a manager only plain
 * members.
 */
export const canReachFormerMember = (actor: { canManage: boolean, isOwner: boolean }, targetRole: string): boolean =>
  actor.canManage && (actor.isOwner || targetRole === 'member')
