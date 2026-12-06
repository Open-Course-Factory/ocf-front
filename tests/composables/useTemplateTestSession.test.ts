/**
 * A template's test sessions run on the author's plan: the editor keeps at
 * most one, and leaves none behind.
 */
import { describe, it, expect, vi } from 'vitest'
import { useTemplateTestSession } from '../../src/composables/useTemplateTestSession'
import type { TemplateBoot, TestBootSession } from '../../src/stores/machineTemplates'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(r => { resolve = r })
  return { promise, resolve }
}

const started = (id: string): TestBootSession => ({ terminal_session_id: id, expires_at: '', boot_id: `boot-${id}` })
const finished = (patch: Partial<TemplateBoot> = {}): TemplateBoot => ({
  boot_id: 'b', status: 'ready', elapsed_seconds: 4, terminal_session_id: 's', setup_output: '', setup_exit_code: null, setup_from_build: false, ...patch
})
const followed = vi.fn(async () => finished())

describe('useTemplateTestSession', () => {
  it('stops the previous session before booting another', async () => {
    const start = vi.fn().mockResolvedValueOnce(started('s1')).mockResolvedValueOnce(started('s2'))
    const stop = vi.fn().mockResolvedValue(undefined)
    const session = useTemplateTestSession(start, followed, stop)

    await session.boot('t1')
    await session.boot('t1')

    expect(stop).toHaveBeenCalledWith('s1')
    expect(session.sessionId.value).toBe('s2')
  })

  it('stops a session whose answer comes back after the editor left', async () => {
    const late = deferred<TestBootSession>()
    const stop = vi.fn().mockResolvedValue(undefined)
    const session = useTemplateTestSession(() => late.promise, followed, stop)

    const booting = session.boot('t1')
    session.dispose()
    late.resolve(started('s-late'))
    await booting

    expect(stop).toHaveBeenCalledWith('s-late')
    expect(session.sessionId.value).toBe('')
  })

  it('stops the running session when the editor leaves', async () => {
    const stop = vi.fn().mockResolvedValue(undefined)
    const session = useTemplateTestSession(vi.fn().mockResolvedValue(started('s1')), followed, stop)
    await session.boot('t1')

    session.dispose()

    expect(stop).toHaveBeenCalledWith('s1')
    expect(session.sessionId.value).toBe('')
  })

  it('shows the terminal and what the setup did once the setup is over, its elapsed time meanwhile', async () => {
    const over = deferred<TemplateBoot>()
    const session = useTemplateTestSession(vi.fn().mockResolvedValue(started('s1')), async (_t, bootId, _signal, onProgress) => {
      expect(bootId).toBe('boot-s1')
      onProgress(finished({ status: 'running_setup', elapsed_seconds: 30 }))
      return over.promise
    }, vi.fn())

    const booting = session.boot('t1')
    await vi.waitFor(() => expect(session.elapsedSeconds.value).toBe(30))
    // The terminal opens once its setup is over.
    expect(session.sessionId.value).toBe('')
    over.resolve(finished({ setup_exit_code: 2, setup_output: 'E: nope' }))
    await booting

    expect(session.sessionId.value).toBe('s1')
    expect(session.setup.value).toEqual({ output: 'E: nope', exitCode: 2, fromBuild: false })
    expect(session.booting.value).toBe(false)
  })

  it('stops following the setup, and its terminal, when the editor leaves mid-setup', async () => {
    let signal!: AbortSignal
    const stop = vi.fn().mockResolvedValue(undefined)
    const session = useTemplateTestSession(vi.fn().mockResolvedValue(started('s1')), (_t, _b, s) => {
      signal = s
      return new Promise<null>(() => {})
    }, stop)

    session.boot('t1')
    await vi.waitFor(() => expect(signal).toBeDefined())
    session.dispose()

    expect(signal.aborted).toBe(true)
    expect(stop).toHaveBeenCalledWith('s1')
  })
})
