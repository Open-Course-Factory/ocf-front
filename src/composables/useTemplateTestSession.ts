/**
 * The template editor's test session: at most one at a time, on the author's
 * own plan, and none left behind. A boot stops the previous session first;
 * leaving the editor stops the current one, and a session whose answer only
 * comes back after that (a boot can take minutes) is stopped on arrival.
 */
import { ref } from 'vue'
import type { TestBootSession } from '../stores/machineTemplates'

/** What the last test boot's setup script did; null until a boot answers. */
export interface SetupResult {
  output: string
  exitCode: number | null
  fromBuild: boolean
}

export function useTemplateTestSession(
  start: (templateId: string) => Promise<TestBootSession>,
  stop: (sessionId: string) => Promise<unknown>
) {
  const sessionId = ref('')
  const booting = ref(false)
  const setup = ref<SetupResult | null>(null)
  // Bumped by every boot and by dispose: an answer from an older generation
  // belongs to nobody.
  let generation = 0

  function stopCurrent() {
    if (sessionId.value) stop(sessionId.value).catch(() => {})
    sessionId.value = ''
  }

  async function boot(templateId: string): Promise<void> {
    stopCurrent()
    setup.value = null
    const mine = ++generation
    booting.value = true
    try {
      const answer = await start(templateId)
      if (mine !== generation) {
        stop(answer.terminal_session_id).catch(() => {})
        return
      }
      sessionId.value = answer.terminal_session_id
      setup.value = {
        output: answer.setup_output ?? '',
        exitCode: answer.setup_exit_code ?? null,
        fromBuild: answer.setup_from_build === true
      }
    } finally {
      if (mine === generation) booting.value = false
    }
  }

  function dispose() {
    generation++
    booting.value = false
    stopCurrent()
  }

  return { sessionId, booting, setup, boot, dispose }
}
