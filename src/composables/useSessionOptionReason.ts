/** Why ocf-core does not allow a size or a feature (its `reason`), in words. */
import { useTranslations } from './useTranslations'

/**
 * The refusals a larger plan lifts, from the session options (a size's
 * plan_limit, a feature's plan_disabled) and from the start options of the
 * machine templates (size_over_plan), and the free plan, which runs nothing on
 * our servers (needs_paid_plan). Nothing else is worth a link to the plans.
 */
const LIFTED_BY_PLAN = ['plan_limit', 'plan_disabled', 'size_over_plan', 'needs_paid_plan']
export const liftedByPlan = (reason?: string) => LIFTED_BY_PLAN.includes(reason ?? '')

export function useSessionOptionReason() {
  const { t } = useTranslations({
    en: {
      sessionOptionReason: {
        sizeNotInPlan: 'Your plan does not include this size.',
        belowMinSize: 'This system needs a larger size.',
        optionNotInPlan: 'Your plan does not include this option.',
        notSupported: 'This system does not offer this option.',
        sizeTooSmall: 'This option needs a larger size.',
        planRestriction: 'Your plan does not allow it.',
        budgetExhausted: 'No room is left for this size: choose a smaller one or stop a machine.',
        needsPaidPlan: 'Your free plan runs labs in your browser. This machine needs our servers.',
        unavailable: 'Not available for now.'
      }
    },
    fr: {
      sessionOptionReason: {
        sizeNotInPlan: 'Votre offre ne comprend pas cette taille.',
        belowMinSize: 'Ce système demande une taille plus grande.',
        optionNotInPlan: 'Votre offre ne comprend pas cette option.',
        notSupported: 'Ce système ne propose pas cette option.',
        sizeTooSmall: 'Cette option demande une taille plus grande.',
        planRestriction: 'Votre offre ne le permet pas.',
        budgetExhausted: 'Il ne reste plus de place pour cette taille\u00A0: choisissez-en une plus petite ou arrêtez une machine.',
        needsPaidPlan: 'Votre offre gratuite fait tourner les labs dans votre navigateur. Cette machine a besoin de nos serveurs.',
        unavailable: 'Pas disponible pour le moment.'
      }
    }
  })

  const KEYS: Record<string, string> = {
    plan_limit: 'sizeNotInPlan',
    min_size: 'belowMinSize',
    plan: 'optionNotInPlan',
    plan_disabled: 'optionNotInPlan',
    plan_restriction: 'planRestriction',
    not_supported: 'notSupported',
    size_too_small: 'sizeTooSmall',
    budget_cpu_exceeded: 'budgetExhausted',
    budget_memory_exceeded: 'budgetExhausted',
    needs_paid_plan: 'needsPaidPlan'
  }

  return {
    reasonText: (reason?: string) => t(`sessionOptionReason.${KEYS[reason ?? ''] ?? 'unavailable'}`)
  }
}
