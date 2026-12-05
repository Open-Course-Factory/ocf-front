/**
 * A template's test sessions run on the author's plan: the editor keeps at
 * most one, and leaves none behind.
 */
import { describe, it, expect, vi } from 'vitest'
import { useTemplateTestSession } from '../../src/composables/useTemplateTestSession'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(r => { resolve = r })
  return { promise, resolve }
}

describe('useTemplateTestSession', () => {
  it('stops the previous session before booting another', async () => {
    const start = vi.fn()
      .mockResolvedValueOnce({ terminal_session_id: 's1' })
      .mockResolvedValueOnce({ terminal_session_id: 's2' })
    const stop = vi.fn().mockResolvedValue(undefined)
    const session = useTemplateTestSession(start, stop)

    await session.boot('t1')
    await session.boot('t1')

    expect(stop).toHaveBeenCalledWith('s1')
    expect(session.sessionId.value).toBe('s2')
  })

  it('stops a session whose answer comes back after the editor left', async () => {
    const late = deferred<{ terminal_session_id: string }>()
    const stop = vi.fn().mockResolvedValue(undefined)
    const session = useTemplateTestSession(() => late.promise, stop)

    const booting = session.boot('t1')
    session.dispose()
    late.resolve({ terminal_session_id: 's-late' })
    await booting

    expect(stop).toHaveBeenCalledWith('s-late')
    expect(session.sessionId.value).toBe('')
  })

  it('stops the running session when the editor leaves', async () => {
    const stop = vi.fn().mockResolvedValue(undefined)
    const session = useTemplateTestSession(vi.fn().mockResolvedValue({ terminal_session_id: 's1' }), stop)
    await session.boot('t1')

    session.dispose()

    expect(stop).toHaveBeenCalledWith('s1')
    expect(session.sessionId.value).toBe('')
  })
})
