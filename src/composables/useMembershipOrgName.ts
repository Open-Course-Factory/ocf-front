import { useTranslations } from './useTranslations'
import type { OrgMembership } from '../services/admin/usersService'

/**
 * What a person reads for an organisation in the admin lists: its name, never
 * its slug (ocf-core#704). A personal space is named as such, since its stored
 * name is "personal_<uuid>" and its stored display name is in English only.
 */
export function useMembershipOrgName() {
  const { t } = useTranslations({
    en: { membershipOrg: { personalSpace: 'Personal space' } },
    fr: { membershipOrg: { personalSpace: 'Espace personnel' } },
  })

  const membershipOrgName = (org: OrgMembership) =>
    org.organization_type === 'personal' ? t('membershipOrg.personalSpace') : org.display_name || org.name

  return { membershipOrgName }
}
