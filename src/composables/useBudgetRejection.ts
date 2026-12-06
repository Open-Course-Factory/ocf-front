/**
 * Composable: useBudgetRejection
 *
 * Single source of truth for the backend's budget refusal — the plan's CPU/RAM
 * quota is full. ocf-core answers starts AND resumes with the same payload
 * (httperrors.WriteBudgetRejection):
 *
 *   403 { error_code, error_message, source: 'budget', reason, remaining }
 *
 * `reason` is `budget_exhausted` (quota full) or `plan_restriction` (the size is
 * not in the plan at all). Only running machines use the quota, so the useful
 * answer to "quota full" on a resume is which running machines to stop: the
 * resume message fetches them once from my-usage and names them.
 */

import { useTranslations } from './useTranslations'
import { terminalService } from '../services/domain/terminal'

/** HTTP 403 with `source: 'budget'`. Pure — safe to call anywhere. */
export function isBudgetRejection(err: any): boolean {
  return err?.response?.status === 403 && err?.response?.data?.source === 'budget'
}

/** A budget refusal because the quota is full — not because the plan excludes the size. */
export function isQuotaFullRejection(err: any): boolean {
  return isBudgetRejection(err) && err.response.data.reason === 'budget_exhausted'
}

export function useBudgetRejection() {
  const { t } = useTranslations({
    en: {
      budgetRejection: {
        launch: 'Your plan\'s machines are all in use right now. Stop another terminal or try again in a moment.',
        lab: 'Your quota has room for {fits} {size} machines; this lab needs {machines}. Stop one of your running machines, then launch it again.',
        labNone: 'Your quota cannot start any machine right now; this lab needs {machines}.',
        resumeQuotaFull: 'Your quota is full: resuming a paused machine needs free CPU and RAM. Stop one of your running machines to make room: {machines}.',
        resumeQuotaFullUnnamed: 'Your quota is full: resuming a paused machine needs free CPU and RAM. Stop one of your running machines to make room, then try again.'
      }
    },
    fr: {
      budgetRejection: {
        launch: 'Les machines de votre offre sont toutes utilisées pour le moment. Arrêtez un autre terminal ou réessayez dans un instant.',
        lab: 'Il vous reste de quoi lancer {fits} machines {size} ; ce lab en demande {machines}. Arrêtez une de vos machines en cours, puis relancez-le.',
        labNone: 'Votre quota ne permet plus de lancer de machine pour l\'instant ; ce lab en demande {machines}.',
        resumeQuotaFull: 'Votre quota est plein : reprendre une machine en pause demande du CPU et de la RAM libres. Arrêtez l\'une de vos machines en cours pour faire de la place : {machines}.',
        resumeQuotaFullUnnamed: 'Votre quota est plein : reprendre une machine en pause demande du CPU et de la RAM libres. Arrêtez l\'une de vos machines en cours pour faire de la place, puis réessayez.'
      }
    }
  })

  /**
   * Message for a resume refused because the quota is full, naming the
   * machines that use it (`counts_toward_quota`, decided by the backend).
   * Falls back to the unnamed copy when the list can't be read.
   */
  async function getResumeQuotaFullMessage(organizationId?: string): Promise<string> {
    try {
      const usage = await terminalService.getMyUsage(organizationId)
      const machines = usage.active_sessions
        .filter(s => s.counts_toward_quota === true)
        .map(s => `${s.name || s.session_id} (${s.size_key.toUpperCase()})`)
      if (machines.length > 0) {
        return t('budgetRejection.resumeQuotaFull', { machines: machines.join(', ') })
      }
    } catch {
      // Non-critical: the unnamed copy still tells the user what to do.
    }
    return t('budgetRejection.resumeQuotaFullUnnamed')
  }

  /**
   * A start refused by the quota (a learner's launch, an author's preview), in
   * machines when ocf-core counted the lab's (`lab`); null for any other refusal.
   */
  function budgetRefusalMessage(err: any): string | null {
    if (!isBudgetRejection(err)) return null
    const lab = err.response.data.lab
    if (!lab) return t('budgetRejection.launch')
    return t(lab.fits > 0 ? 'budgetRejection.lab' : 'budgetRejection.labNone', lab)
  }

  return { getResumeQuotaFullMessage, budgetRefusalMessage }
}
