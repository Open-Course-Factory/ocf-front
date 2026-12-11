/**
 * Abandoning a run, from its page's bar: the confirm says what goes with it,
 * a lab's machines by name, and the page learns of the end before ocf-core
 * takes the console away.
 */
import { useNotification } from './useNotification'
import { useTranslations } from './useTranslations'
import { scenarioSessionService } from '../services/domain/scenario'

export interface RunToAbandon {
  id: string
  /** The machines of a lab of several, by name. */
  machines: string[]
}

export function useRunAbandon() {
  const { showConfirm, showError } = useNotification()
  const { t } = useTranslations({
    en: {
      runAbandon: {
        abandonConfirm: 'This attempt ends and cannot be resumed. You can start a new attempt later.',
        abandonConfirmLab: 'This attempt ends and cannot be resumed: the {n} machines of the lab ({names}) and everything you did on them will be deleted. You can start a new attempt later.',
        abandonTitle: 'Abandon the attempt?',
        confirmButtonText: 'Yes, abandon',
        abandonError: 'Failed to abandon lab. The session is still active.',
        cancelButtonText: 'Cancel'
      }
    },
    fr: {
      runAbandon: {
        abandonConfirm: 'Cette tentative prend fin et ne pourra pas être reprise. Vous pourrez recommencer une nouvelle tentative plus tard.',
        abandonConfirmLab: 'Cette tentative prend fin et ne pourra pas être reprise : les {n} machines du lab ({names}) et tout ce que vous y avez fait seront supprimés. Vous pourrez recommencer une nouvelle tentative plus tard.',
        abandonTitle: 'Abandonner la tentative ?',
        confirmButtonText: 'Oui, abandonner',
        abandonError: 'Échec de l\'abandon du lab. La session est toujours active.',
        cancelButtonText: 'Annuler'
      }
    }
  })

  /** onEnded comes before the call: ocf-core stops the terminal, which closes the console. */
  return async function abandon({ id, machines }: RunToAbandon, onEnded: () => void, onFailed: () => void) {
    const confirmed = await showConfirm(
      machines.length > 1
        ? t('runAbandon.abandonConfirmLab', { n: machines.length, names: machines.join(', ') })
        : t('runAbandon.abandonConfirm'),
      t('runAbandon.abandonTitle'),
      { type: 'warning', confirmButtonText: t('runAbandon.confirmButtonText'), cancelButtonText: t('runAbandon.cancelButtonText') }
    )
    if (!confirmed) return
    try {
      onEnded()
      await scenarioSessionService.abandonSession(id)
    } catch (err: any) {
      onFailed()
      showError(err.response?.data?.error_message || err.message || t('runAbandon.abandonError'))
    }
  }
}
