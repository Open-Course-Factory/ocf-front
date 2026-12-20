/**
 * Composable: useComposedStartRejection
 *
 * The one answer to a refused composed-session start: the session creation
 * page and the machine catalogue both start one (POST
 * /terminals/start-composed-session, POST /machine-templates/:id/start-session)
 * and ocf-core refuses both with the same plan and limit errors.
 *
 * Order matters: dunning (402) first, then a free plan (needs_paid_plan),
 * then a session block, a budget
 * rejection, a full server, a size outside the plan, a persistence mode
 * outside the plan, and finally ocf-core's message.
 */

import { useRouter } from 'vue-router'
import { plansFor } from '../router/accountRoutes'
import { terminalService } from '../services/domain/terminal'
import { summarizeRemaining } from '../utils/quotaFormatters'
import { useTranslations } from './useTranslations'
import { useNotification } from './useNotification'
import { useComposeErrorMessage } from './useComposeErrorMessage'
import { useSessionOptionReason } from './useSessionOptionReason'
import { useDunningRejection } from './useDunningRejection'
import { isBudgetRejection } from './useBudgetRejection'
import { isSessionBlockRejection, useSessionBlockRejection } from './useSessionBlockRejection'

/** What was being started, to name the server and count what is left. */
export interface ComposedStartContext {
  distribution?: string
  backendId?: string
  backendName?: string
  organizationId?: string
}

/**
 * A refusal because the plan does not allow persistent sessions. ocf-core
 * wraps it as "persistence_mode is not allowed: plan_disabled: ..." with a
 * 400 or 403 depending on the layer; the two markers together keep the match
 * from swallowing a machine size's plan_disabled.
 */
function isPersistencePlanDisabledError(err: any): boolean {
  const status = err?.response?.status
  if (status !== 400 && status !== 403) return false
  const data = err?.response?.data
  const haystacks = [
    typeof data === 'string' ? data : '',
    data?.error_message,
    data?.error,
    data?.message,
    err?.message
  ].filter(Boolean).join(' ').toLowerCase()
  return haystacks.includes('plan_disabled') && haystacks.includes('persistence')
}

export function useComposedStartRejection() {
  const { t } = useTranslations({
    en: {
      composedStartRejection: {
        errorStarting: 'Startup Error',
        errorStartingSession: 'Error starting session',
        errorDismiss: 'Dismiss',
        errorInstanceRestricted: 'Machine Not Allowed',
        errorUpgradePrompt: 'Would you like to view available plans to unlock this instance?',
        errorViewPlans: 'View Plans',
        errorServerCapacity: 'Server at Capacity',
        errorServerCapacityBody: 'The server has insufficient resources to start a new session. Try again later or pick a smaller distribution.',
        backendOffline: 'Server "{name}" is offline. Please select another server or try again later.',
        errorPersistencePlanDisabled: 'Persistent sessions are not available on your current plan. Choose ephemeral mode or upgrade.',
        budgetExhausted: "You've reached your plan's session limit",
        budgetExhaustedHint: 'You can still launch: {summary}. Stop a session to free capacity.',
        budgetExhaustedHintAll: 'Stop a running session to free capacity.',
        budgetExhaustedActionUsage: 'View my usage',
        planRestriction: "This size isn't included in your plan",
        planRestrictionTitle: 'Size not in plan',
        seePlans: 'See the plans',
        or: 'or'
      }
    },
    fr: {
      composedStartRejection: {
        errorStarting: 'Erreur de démarrage',
        errorStartingSession: 'Erreur lors du démarrage de la session',
        errorDismiss: 'Fermer',
        errorInstanceRestricted: 'Machine non autorisée',
        errorUpgradePrompt: 'Souhaitez-vous voir les plans disponibles pour débloquer cette instance ?',
        errorViewPlans: 'Voir les plans',
        errorServerCapacity: 'Serveur à Capacité Maximale',
        errorServerCapacityBody: 'Le serveur n\'a pas assez de ressources pour démarrer une nouvelle session. Réessayez plus tard ou choisissez une distribution plus légère.',
        backendOffline: 'Le serveur « {name} » est hors ligne. Veuillez sélectionner un autre serveur ou réessayer plus tard.',
        errorPersistencePlanDisabled: 'Les sessions persistantes ne sont pas disponibles sur votre offre actuelle. Choisissez le mode éphémère ou améliorez votre offre.',
        budgetExhausted: 'Vous avez atteint la limite de sessions de votre forfait',
        budgetExhaustedHint: 'Vous pouvez encore lancer : {summary}. Arrêtez une session pour libérer de la capacité.',
        budgetExhaustedHintAll: 'Arrêtez une session en cours pour libérer de la capacité.',
        budgetExhaustedActionUsage: 'Voir mon utilisation',
        planRestriction: 'Cette taille n\'est pas incluse dans votre forfait',
        planRestrictionTitle: 'Taille non incluse',
        seePlans: 'Voir les offres',
        or: 'ou'
      }
    }
  })

  const router = useRouter()
  const { showConfirm, showError } = useNotification()
  const { isDunningRejection, getDunningCopy } = useDunningRejection()
  const { getSessionBlockMessage } = useSessionBlockRejection()
  const { getComposeErrorMessage } = useComposeErrorMessage()
  const { reasonText } = useSessionOptionReason()

  // The free plan runs nothing on our servers: the plans with servers would.
  async function offerPlansWithServers() {
    const confirmed = await showConfirm(reasonText('needs_paid_plan'), t('composedStartRejection.errorInstanceRestricted'), {
      confirmButtonText: t('composedStartRejection.seePlans'),
      cancelButtonText: t('composedStartRejection.errorDismiss')
    })
    if (confirmed) Promise.resolve(router.push(plansFor('servers'))).catch(() => {})
  }

  async function offerSubscriptionDashboard(message: string, title: string, action: string, dismiss: string) {
    const confirmed = await showConfirm(message, title, { confirmButtonText: action, cancelButtonText: dismiss })
    if (confirmed) {
      Promise.resolve(router.push('/account/subscription')).catch(() => {})
    }
  }

  // What the plan still allows, read fresh: '' when it cannot be read.
  async function remainingSummary(context: ComposedStartContext): Promise<string> {
    if (!context.distribution) return ''
    try {
      const options = await terminalService.getSessionOptions(context.distribution, context.backendId, context.organizationId)
      return summarizeRemaining(options.allowed_sizes, t('composedStartRejection.or'))
    } catch {
      return ''
    }
  }

  async function handleBudgetRejection(err: any, context: ComposedStartContext) {
    // plan_restriction: the plan gates the size; stopping a session will not help.
    if (err?.response?.data?.reason === 'plan_restriction') {
      showError(t('composedStartRejection.planRestriction'), t('composedStartRejection.planRestrictionTitle'))
      return
    }
    const summary = await remainingSummary(context)
    await offerSubscriptionDashboard(
      summary
        ? t('composedStartRejection.budgetExhaustedHint', { summary })
        : t('composedStartRejection.budgetExhaustedHintAll'),
      t('composedStartRejection.budgetExhausted'),
      t('composedStartRejection.budgetExhaustedActionUsage'),
      t('composedStartRejection.errorDismiss')
    )
  }

  function handleServerUnavailable(err: any, context: ComposedStartContext) {
    const backendName = err.response?.data?.backend_name || context.backendName
    const backendMsg = err.response?.data?.error_message
    // RAM exhaustion and quota also answer 503: only a connectivity message
    // means the server is offline.
    const looksOffline = !backendMsg || /offline|unreachable|connection|n'est pas accessible/i.test(backendMsg)
    if (looksOffline && backendName) {
      showError(t('composedStartRejection.backendOffline', { name: backendName }), t('composedStartRejection.errorServerCapacity'))
    } else {
      showError(backendMsg || t('composedStartRejection.errorServerCapacityBody'), t('composedStartRejection.errorServerCapacity'))
    }
  }

  async function handleComposedStartRejection(err: any, context: ComposedStartContext = {}): Promise<void> {
    const errorMsg = err?.response?.data?.error_message || err?.message || t('composedStartRejection.errorStartingSession')

    if (isDunningRejection(err)) {
      const copy = getDunningCopy()
      await offerSubscriptionDashboard(copy.message, copy.title, copy.action, copy.dismiss)
    } else if (err?.response?.data?.reason === 'needs_paid_plan') {
      await offerPlansWithServers()
    } else if (isSessionBlockRejection(err)) {
      showError(getSessionBlockMessage(err), t('composedStartRejection.errorStarting'))
    } else if (isBudgetRejection(err)) {
      await handleBudgetRejection(err, context)
    } else if (err?.response?.status === 503) {
      handleServerUnavailable(err, context)
    } else if (err?.response?.status === 400 && errorMsg.includes('not allowed in your plan')) {
      const confirmed = await showConfirm(
        errorMsg + '\n\n' + t('composedStartRejection.errorUpgradePrompt'),
        t('composedStartRejection.errorInstanceRestricted'),
        {
          confirmButtonText: t('composedStartRejection.errorViewPlans'),
          cancelButtonText: t('composedStartRejection.errorDismiss')
        }
      )
      if (confirmed) {
        window.open('/account/plans', '_blank')
      }
    } else if (isPersistencePlanDisabledError(err)) {
      showError(t('composedStartRejection.errorPersistencePlanDisabled'), t('composedStartRejection.errorStarting'))
    } else {
      // ocf-core wraps tt-backend failures as "...: <description> (status=N, name=X)".
      showError(getComposeErrorMessage(errorMsg) ?? errorMsg, t('composedStartRejection.errorStarting'))
    }
  }

  return { handleComposedStartRejection }
}
