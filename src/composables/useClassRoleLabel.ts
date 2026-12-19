import { useTranslations } from './useTranslations'

/**
 * The name of a class role, in the class pages' words (#460: Membre,
 * Gestionnaire, Propriétaire). GroupMembersManager and ClassConsoleRow still
 * carry their own copy of these words.
 */
export function useClassRoleLabel() {
  const { t } = useTranslations({
    en: { classRoles: { member: 'Member', manager: 'Manager', owner: 'Owner' } },
    fr: { classRoles: { member: 'Membre', manager: 'Gestionnaire', owner: 'Propriétaire' } },
  })

  const classRoleLabel = (role: string | null | undefined) => (role ? t(`classRoles.${role}`) : '')

  return { classRoleLabel }
}
