/**
 * The kernel, downloaded once for the page: a download that stalls past the
 * machine's start limit is given up, so Retry downloads it again.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'

const MODULE = { compiled: true }
const load = vi.fn()
vi.mock('unkernel', () => ({ loadKernelModule: (...a: unknown[]) => load(...a) }))
vi.mock('unkernel/unkernel.wasm?url', () => ({ default: '/unkernel.wasm' }))

import { sharedKernel } from '../../src/services/domain/terminal/labinuxKernel'

describe('sharedKernel', () => {
  afterEach(() => vi.useRealTimers())

  it('gives up a download that stalls past the start limit, and downloads again when asked again', async () => {
    vi.useFakeTimers()
    load.mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce(MODULE)
    const stalled = expect(sharedKernel(false)).rejects.toThrow('did not start within 180 s')
    await vi.advanceTimersByTimeAsync(180_000)
    await stalled
    await expect(sharedKernel(false)).resolves.toBe(MODULE)
  })
})
