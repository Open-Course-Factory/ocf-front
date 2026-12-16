/** Why ocf-core does not allow a size or a feature (its `reason`), in words. */
import { useTranslations } from './useTranslations'

export function useSessionOptionReason() {
  const { t } = useTranslations({
    en: {
      sessionOptionReason: {
        requiresUpgrade: 'Requires plan upgrade',
        belowMinSize: 'Below minimum for this environment',
        notInPlan: 'Not available in your plan',
        notSupported: 'Not supported by this environment',
        sizeTooSmall: 'Requires a larger size',
        planRestriction: 'Restricted by your plan',
        budgetExhausted: 'No capacity left for this size right now — pick a smaller size or stop a machine',
        unavailable: 'Unavailable'
      }
    },
    fr: {
      sessionOptionReason: {
        requiresUpgrade: 'Nécessite un plan supérieur',
        belowMinSize: 'En dessous du minimum pour cet environnement',
        notInPlan: 'Non disponible dans votre plan',
        notSupported: 'Non supporté par cet environnement',
        sizeTooSmall: 'Nécessite une taille supérieure',
        planRestriction: 'Restreint par votre forfait',
        budgetExhausted: 'Plus de capacité pour cette taille — choisissez une taille plus petite ou arrêtez une machine',
        unavailable: 'Indisponible'
      }
    }
  })

  // CPU and memory shortages read the same: the user only needs to know that
  // the size does not fit right now.
  const KEYS: Record<string, string> = {
    plan_limit: 'requiresUpgrade',
    min_size: 'belowMinSize',
    plan: 'notInPlan',
    plan_disabled: 'notInPlan',
    plan_restriction: 'planRestriction',
    not_supported: 'notSupported',
    size_too_small: 'sizeTooSmall',
    budget_cpu_exceeded: 'budgetExhausted',
    budget_memory_exceeded: 'budgetExhausted'
  }

  return {
    reasonText: (reason?: string) => t(`sessionOptionReason.${KEYS[reason ?? ''] ?? 'unavailable'}`)
  }
}
