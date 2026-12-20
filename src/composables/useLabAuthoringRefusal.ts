/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

import { useStoreTranslations } from './useTranslations'

/**
 * A lab write ocf-core refuses because the plan does not include writing labs
 * (ocf-core #710, LabAuthoringDeniedReason). The custom routes put the reason
 * beside the message; the entity hooks put it in the error's details.
 */
export function isLabAuthoringRefusal(err: any): boolean {
  const data = err?.response?.data
  return err?.response?.status === 403 &&
    (data?.reason === 'plan_lacks_lab_authoring' || data?.error?.details?.reason === 'plan_lacks_lab_authoring')
}

/** What the person is told when their plan does not let them write labs: the editor guard and a refused save. */
export function useLabAuthoringRefusal() {
  const { t } = useStoreTranslations({
    en: { labAuthoringRefusal: { message: 'Writing labs is available with a paid plan.', seePlans: 'See the plans' } },
    fr: { labAuthoringRefusal: { message: 'Écrire des labs est disponible avec une offre payante.', seePlans: 'Voir les offres' } }
  })
  return {
    message: () => t('labAuthoringRefusal.message'),
    seePlansLabel: () => t('labAuthoringRefusal.seePlans')
  }
}
