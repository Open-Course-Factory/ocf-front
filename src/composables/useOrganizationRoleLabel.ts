import { useTranslations } from './useTranslations'

/**
 * The name of an organisation role, the one shown everywhere (decision 8): the
 * teacher role is "Intervenant"; "Formateur" stays the name of a plan.
 */
export function useOrganizationRoleLabel() {
  const { t } = useTranslations({
    en: { organizationRoles: { member: 'Member', teacher: 'Instructor', manager: 'Manager', owner: 'Owner' } },
    fr: { organizationRoles: { member: 'Membre', teacher: 'Intervenant', manager: 'Responsable', owner: 'Propriétaire' } },
  })

  const roleLabel = (role: string | null | undefined) => (role ? t(`organizationRoles.${role}`) : '')

  return { roleLabel }
}
