/**
 * The help names the organisation roles as the product does (board 457,
 * decision 8): Membre, Intervenant, Responsable, Propriétaire; Member,
 * Instructor, Manager, Owner. "Formateur" is the name of a plan; the class
 * roles keep their own vocabulary.
 */
import { describe, it, expect } from 'vitest'
import { helpFr } from '../../src/locales/help/fr'
import { helpEn } from '../../src/locales/help/en'

/** Sentences about organisation roles only. */
const ORG_ROLE_TEXTS = (help: typeof helpFr) => {
  const roles = help.help.account.rolesAndPermissions
  const org = help.help.organizations
  return [
    roles.platformLevelDesc, roles.organizationLevelDesc, roles.cannotPromoteToOwner, roles.noTeacherInClassTitle,
    roles.scenario2Answer, roles.scenario4Answer, org.overview.members.teacher, org.overview.members.manager, org.groups.page.access,
  ].join('\n')
}

/** Sentences that name both kinds: a class keeps its "gestionnaire". */
const MIXED_TEXTS = (help: typeof helpFr) => {
  const roles = help.help.account.rolesAndPermissions
  return [roles.noTeacherInClassDesc, roles.orgManagersManageAllClasses].join('\n')
}

describe('the organisation roles in the help', () => {
  it.each([
    ['fr', helpFr, ['Membre', 'Intervenant', 'Responsable', 'Propriétaire'], /[Ff]ormateur/, /[Gg]estionnaire/],
    ['en', helpEn as unknown as typeof helpFr, ['Member', 'Instructor', 'Manager', 'Owner'], /\b([Tt]eacher|Trainer)\b/, /\b([Tt]eacher|Trainer)\b/],
  ])('are named the product way in %s', (_, help, [member, teacher, manager, owner], oldTeacher, oldManager) => {
    const roles = help.help.account.rolesAndPermissions

    expect([roles.member, roles.teacher, roles.manager, roles.owner]).toEqual([member, teacher, manager, owner])
    expect(ORG_ROLE_TEXTS(help)).not.toMatch(oldTeacher)
    expect(ORG_ROLE_TEXTS(help)).not.toMatch(oldManager)
    expect(MIXED_TEXTS(help)).not.toMatch(oldTeacher)
  })
})
