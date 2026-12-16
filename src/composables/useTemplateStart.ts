/**
 * Starting a machine from a template: ocf-core answers once the machine is up,
 * then its setup script runs, and may fail while the machine still works.
 */
import { onUnmounted, ref } from 'vue'
import { useMachineTemplatesStore } from '../stores/machineTemplates'
import { useComposedStartRejection } from './useComposedStartRejection'
import type { MachineTemplate } from '../types/machineTemplate'

export interface SetupFailure {
  sessionId: string
  exitCode: number
  output: string
}

/** `onReady` is told each machine whose setup is over and went well, or had none. */
export function useTemplateStart(onReady: (sessionId: string) => void) {
  const store = useMachineTemplatesStore()
  const { handleComposedStartRejection } = useComposedStartRejection()

  /** How long each machine's setup has run, in seconds, by session id. */
  const preparing = ref<Record<string, number>>({})
  const setupFailure = ref<SetupFailure | null>(null)

  // Aborted when the page goes: nobody reads the setups any more.
  const leaving = new AbortController()
  onUnmounted(() => leaving.abort())

  async function followSetup(templateId: string, sessionId: string, bootId: string) {
    try {
      const boot = await store.waitForBoot(templateId, bootId, leaving.signal, b => {
        preparing.value = { ...preparing.value, [sessionId]: b.elapsed_seconds }
      })
      // No answer: the page is gone.
      if (!boot) return
      // null: no script, or a copy of the template's ready build.
      if (boot.setup_exit_code) {
        setupFailure.value = { sessionId, exitCode: boot.setup_exit_code, output: boot.setup_output }
      } else {
        onReady(sessionId)
      }
    } catch (err) {
      // The machine is up whatever its setup says: it can be opened.
      console.error('Failed to read the machine setup:', err)
    } finally {
      const { [sessionId]: _over, ...others } = preparing.value
      preparing.value = others
    }
  }

  /** The started machine's session; undefined when refused, which has been explained to the user. */
  async function startTemplate(template: MachineTemplate, name: string, organizationId: string | undefined): Promise<string | undefined> {
    try {
      const session = await store.startSession(template.id!, { ...(name && { name }), organization_id: organizationId })
      preparing.value = { ...preparing.value, [session.session_id]: 0 }
      followSetup(template.id!, session.session_id, session.boot_id)
      return session.session_id
    } catch (err) {
      await handleComposedStartRejection(err, {
        distribution: template.compatible_instance_types?.[0]?.instance_type,
        organizationId
      })
      return undefined
    }
  }

  return { preparing, setupFailure, startTemplate }
}
