/**
 * A part of the page in its own window: the terminal's console, a lab's
 * instructions. The page opens it, and takes the part back once the window is
 * gone, whichever side closed it.
 */
import { onBeforeUnmount, shallowRef } from 'vue'
import { useNotification } from './useNotification'
import { useTranslations } from './useTranslations'

// Sent by the page to its window: the window closes itself, so it can drop its
// console and its leave-page guard first instead of prompting.
export const POP_IN_MESSAGE = 'ocf-terminal-pop-in'

export function usePopupWindow() {
  const { showWarning } = useNotification()
  const { t } = useTranslations({
    en: { popupWindow: { blocked: 'Your browser blocked the window. Allow pop-ups for this site, then try again.' } },
    fr: { popupWindow: { blocked: 'Votre navigateur a bloqué la fenêtre. Autorisez les pop-ups pour ce site, puis réessayez.' } }
  })

  const popup = shallowRef<Window | null>(null)
  let watcher: ReturnType<typeof setInterval> | undefined
  let closing = false

  const askToClose = () => popup.value?.postMessage(POP_IN_MESSAGE, window.location.origin)

  /** win holds the part from now on, until it closes. */
  function adopt(win: Window) {
    popup.value = win
    closing = false
    clearInterval(watcher)
    // No event fires on the opener when a popup closes, so poll for it. A
    // popup still loading has no listener yet and drops the message, so a
    // pending close is asked again until the window is gone.
    watcher = setInterval(() => {
      if (win.closed) {
        clearInterval(watcher)
        popup.value = null
      } else if (closing) askToClose()
    }, 500)
  }

  /** A window the browser blocked is said, and the part stays in the page. */
  function open(url: string, name: string, features: string) {
    const win = window.open(url, name, features)
    if (win) adopt(win)
    else showWarning(t('popupWindow.blocked'))
  }

  function close() {
    closing = true
    askToClose()
  }

  onBeforeUnmount(() => clearInterval(watcher))

  return { popup, open, adopt, close }
}
