/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */
import { useStoreTranslations } from '../composables/useTranslations'

const { t } = useStoreTranslations({
  en: { personalOrganization: { name: 'Personal organisation', description: 'Your personal workspace' } },
  fr: { personalOrganization: { name: 'Organisation personnelle', description: 'Votre espace personnel' } }
})

/**
 * What ocf-core writes, in English, on the organization it creates with an
 * account (CreatePersonalOrganization). Rows keep it for good, so it is
 * translated where it is read; anything a user typed is shown as typed.
 */
const DEFAULT_NAME = /Personal Organization$/
const DEFAULT_DESCRIPTION = 'Your personal workspace'

type NamedOrganization = { name?: string; display_name?: string; description?: string } | null | undefined

export function organizationName(organization: NamedOrganization): string {
  const name = organization?.display_name || organization?.name || ''
  return name.replace(DEFAULT_NAME, () => t('personalOrganization.name'))
}

export function organizationDescription(organization: NamedOrganization): string {
  const description = organization?.description || ''
  return description === DEFAULT_DESCRIPTION ? t('personalOrganization.description') : description
}
