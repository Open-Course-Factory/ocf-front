/**
 * The template editor's test session: at most one at a time, on the author's
 * own plan, and none left behind. A boot stops the previous session first;
 * leaving the editor stops the current one, stops following its setup, and a
 * session whose answer only comes back after that is stopped on arrival.
 */
import { ref } from 'vue'
import type { TemplateBoot, TestBootSession } from '../stores/machineTemplates'

/** What the last test boot's setup script did; null until its setup is over. */
export interface SetupResult {
  output: string
  exitCode: number | null
  fromBuild: boolean
}

export function useTemplateTestSession(
  start: (templateId: string) => Promise<TestBootSession>,
  follow: (templateId: string, bootId: string, signal: AbortSignal, onProgress: (boot: TemplateBoot) => void) => Promise<TemplateBoot | null>,
  stop: (sessionId: string) => Promise<unknown>
) {
  // The terminal shown once its setup is over.
  const sessionId = ref('')
  const booting = ref(false)
  // How long the setup has run, as ocf-core last said.
  const elapsedSeconds = ref(0)
  const setup = ref<SetupResult | null>(null)
  // The terminal of the boot in progress or shown: the one to stop.
  let startedId = ''
  // Aborted by every boot and by dispose: an answer to an aborted boot
  // belongs to nobody.
  let current: AbortController | null = null

  function stopCurrent() {
    current?.abort()
    if (startedId) stop(startedId).catch(() => {})
    startedId = ''
    sessionId.value = ''
  }

  async function boot(templateId: string): Promise<void> {
    stopCurrent()
    setup.value = null
    elapsedSeconds.value = 0
    const mine = new AbortController()
    current = mine
    booting.value = true
    try {
      const answer = await start(templateId)
      if (mine.signal.aborted) {
        stop(answer.terminal_session_id).catch(() => {})
        return
      }
      startedId = answer.terminal_session_id
      const over = await follow(templateId, answer.boot_id, mine.signal, b => { elapsedSeconds.value = b.elapsed_seconds })
      if (!over) return
      sessionId.value = startedId
      setup.value = { output: over.setup_output, exitCode: over.setup_exit_code, fromBuild: over.setup_from_build }
    } finally {
      if (current === mine) booting.value = false
    }
  }

  function dispose() {
    booting.value = false
    stopCurrent()
    current = null
  }

  return { sessionId, booting, elapsedSeconds, setup, boot, dispose }
}
