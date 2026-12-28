/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

import { useStoreTranslations } from './useTranslations'
import { useToast } from './useToast'
import { plansFor } from '../router/accountRoutes'
import { useSubscriptionsStore } from '../stores/subscriptions'
import { isAssignedSubscription } from '../utils/subscriptionHelpers'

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

/**
 * What the person is told when their plan does not let them write labs: the
 * editor guard and a refused save. Whoever holds a plan an organization
 * provides cannot buy another, so they are sent to their organization, not to
 * the plans.
 */
export function useLabAuthoringRefusal() {
  const { t } = useStoreTranslations({
    en: { labAuthoringRefusal: {
      message: 'To write your own labs, switch to a paid plan.',
      askOrganization: 'To write your own labs, ask your organization for a plan that includes it.',
      seePlans: 'See the plans'
    } },
    fr: { labAuthoringRefusal: {
      message: 'Pour écrire vos propres labs, passez à une offre payante.',
      askOrganization: 'Pour écrire vos propres labs, demandez à votre organisation une offre qui le permet.',
      seePlans: 'Voir les offres'
    } }
  })
  const subscriptions = useSubscriptionsStore()
  const providedPlan = () => isAssignedSubscription(subscriptions.currentSubscription)
  const message = () => t(providedPlan() ? 'labAuthoringRefusal.askOrganization' : 'labAuthoringRefusal.message')

  /**
   * The editor's words for a save the plan refused, with a toast that opens the
   * plans on one that writes labs; '' for any other error. The router is loaded
   * on the click: it imports the editor guard, which imports this file.
   */
  function explainRefusedSave(err: unknown): string {
    if (!isLabAuthoringRefusal(err)) return ''
    useToast().show(message(), 'info', 8000, providedPlan() ? undefined : {
      action: {
        label: t('labAuthoringRefusal.seePlans'),
        callback: async () => { await (await import('../router')).default.push(plansFor('authoring')) }
      }
    })
    return message()
  }

  return { message, providedPlan, explainRefusedSave }
}
