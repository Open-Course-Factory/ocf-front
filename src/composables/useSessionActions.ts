/**
 * Pausing, resuming and deleting the caller's own sessions, for every page
 * that lists them. A row changes only once the backend has answered: the page
 * reloads its list on success, and on a 409, when what it showed was stale.
 */
import { ref } from 'vue'
import { terminalService } from '../services/domain/terminal'
import { useNotification } from './useNotification'
import { useResumeRejection } from './useResumeRejection'
import { useTranslations } from './useTranslations'

export interface SessionActionsContext {
  reload: () => Promise<void>
  /** The organization a session belongs to, to word a refused resume. */
  organizationOf: (sessionId: string) => string | undefined
}

export function useSessionActions({ reload, organizationOf }: SessionActionsContext) {
  const { t } = useTranslations({
    en: {
      sessionActions: {
        stopFailed: 'Stop failed',
        startFailed: 'Resume failed',
        deleteFailed: 'Delete failed'
      }
    },
    fr: {
      sessionActions: {
        stopFailed: 'Échec de la mise en pause',
        startFailed: 'Échec de la reprise',
        deleteFailed: 'Échec de la suppression'
      }
    }
  })
  const { showError } = useNotification()
  const { handleResumeRejection } = useResumeRejection()

  const transitioning = ref<Record<string, 'starting' | 'stopping'>>({})
  const pendingDelete = ref<string | null>(null)
  const deleting = ref(false)

  async function reloadOnConflict(err: any) {
    if (err.response?.status === 409) await reload()
  }

  async function whileTransitioning(sessionId: string, state: 'starting' | 'stopping', act: () => Promise<void>) {
    transitioning.value = { ...transitioning.value, [sessionId]: state }
    try {
      await act()
    } finally {
      const { [sessionId]: _done, ...others } = transitioning.value
      transitioning.value = others
    }
  }

  function showFailure(err: any, title: string) {
    showError(err.response?.data?.error_message || title, title)
  }

  const stop = (sessionId: string) => whileTransitioning(sessionId, 'stopping', async () => {
    try {
      await terminalService.stopSession(sessionId)
      await reload()
    } catch (err: any) {
      showFailure(err, t('sessionActions.stopFailed'))
      await reloadOnConflict(err)
    }
  })

  const resume = (sessionId: string) => whileTransitioning(sessionId, 'starting', async () => {
    try {
      await terminalService.startSession(sessionId)
      await reload()
    } catch (err: any) {
      await handleResumeRejection(err, {
        organizationId: organizationOf(sessionId),
        fallbackMessage: t('sessionActions.startFailed'),
        title: t('sessionActions.startFailed')
      })
      await reloadOnConflict(err)
    }
  })

  function askDelete(sessionId: string) {
    pendingDelete.value = sessionId
  }

  function cancelDelete() {
    if (!deleting.value) pendingDelete.value = null
  }

  // A failed delete keeps the question open: the user retries or cancels.
  async function confirmDelete() {
    if (!pendingDelete.value) return
    deleting.value = true
    try {
      await terminalService.deleteSession(pendingDelete.value)
      pendingDelete.value = null
      await reload()
    } catch (err: any) {
      showFailure(err, t('sessionActions.deleteFailed'))
      await reloadOnConflict(err)
    } finally {
      deleting.value = false
    }
  }

  return { transitioning, pendingDelete, deleting, stop, resume, askDelete, cancelDelete, confirmDelete }
}
