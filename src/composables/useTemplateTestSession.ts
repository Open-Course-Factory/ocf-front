/**
 * The template editor's test session: at most one at a time, on the author's
 * own plan, and none left behind. A boot stops the previous session first;
 * leaving the editor stops the current one, and a session whose answer only
 * comes back after that (a boot can take minutes) is stopped on arrival.
 */
import { ref } from 'vue'

export function useTemplateTestSession(
  start: (templateId: string) => Promise<{ terminal_session_id: string }>,
  stop: (sessionId: string) => Promise<unknown>
) {
  const sessionId = ref('')
  const booting = ref(false)
  // Bumped by every boot and by dispose: an answer from an older generation
  // belongs to nobody.
  let generation = 0

  function stopCurrent() {
    if (sessionId.value) stop(sessionId.value).catch(() => {})
    sessionId.value = ''
  }

  async function boot(templateId: string): Promise<void> {
    stopCurrent()
    const mine = ++generation
    booting.value = true
    try {
      const { terminal_session_id: started } = await start(templateId)
      if (mine === generation) sessionId.value = started
      else stop(started).catch(() => {})
    } finally {
      if (mine === generation) booting.value = false
    }
  }

  function dispose() {
    generation++
    booting.value = false
    stopCurrent()
  }

  return { sessionId, booting, boot, dispose }
}
