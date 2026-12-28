/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

import { useStoreTranslations } from './useTranslations'
import { useToast } from './useToast'
import { plansFor } from '../router/accountRoutes'

/**
 * A lab write ocf-core refuses because the plan does not include writing labs
 * (ocf-core #710, LabAuthoringDeniedReason). The custom routes put the reason
 * beside the message; the entity hooks put it in the error's details.
 */
function isLabAuthoringRefusal(err: any): boolean {
  const data = err?.response?.data
  return err?.response?.status === 403 &&
    (data?.reason === 'plan_lacks_lab_authoring' || data?.error?.details?.reason === 'plan_lacks_lab_authoring')
}

/** What the person is told when their plan does not let them write labs: the editor guard and a refused save. */
export function useLabAuthoringRefusal() {
  const { t } = useStoreTranslations({
    en: { labAuthoringRefusal: { message: 'To write your own labs, switch to a paid plan.', seePlans: 'See the plans' } },
    fr: { labAuthoringRefusal: { message: 'Pour écrire vos propres labs, passez à une offre payante.', seePlans: 'Voir les offres' } }
  })
  const message = () => t('labAuthoringRefusal.message')

  /**
   * The editor's words for a save the plan refused, with a toast that opens the
   * plans on one that writes labs; '' for any other error. The router is loaded
   * on the click: it imports the editor guard, which imports this file.
   */
  function explainRefusedSave(err: unknown): string {
    if (!isLabAuthoringRefusal(err)) return ''
    useToast().show(message(), 'info', 8000, {
      action: {
        label: t('labAuthoringRefusal.seePlans'),
        callback: async () => { await (await import('../router')).default.push(plansFor('authoring')) }
      }
    })
    return message()
  }

  return { message, explainRefusedSave }
}
