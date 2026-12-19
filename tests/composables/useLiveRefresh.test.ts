/**
 * A monitoring page loads once, then again every 30 s while the tab is shown.
 * It keeps the time of its last good load, and says when a later one failed
 * instead of dropping the figures it already has.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { useLiveRefresh } from '../../src/composables/useLiveRefresh'

function mountWith(load: () => Promise<void>) {
  let api!: ReturnType<typeof useLiveRefresh>
  const wrapper = mount(defineComponent({
    setup() {
      api = useLiveRefresh(load, 30_000)
      return () => h('div')
    }
  }))
  return { wrapper, api: () => api }
}

describe('useLiveRefresh', () => {
  afterEach(() => vi.useRealTimers())

  it('loads on mount and keeps the time of the last good load', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-19T14:32:00Z'))
    const load = vi.fn().mockResolvedValue(undefined)
    const { api } = mountWith(load)
    await flushPromises()

    expect(load).toHaveBeenCalledTimes(1)
    expect(api().refreshedAt.value?.toISOString()).toBe('2026-12-19T14:32:00.000Z')
    expect(api().failed.value).toBe(false)
  })

  it('keeps the last good time and says so when a later load fails', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-19T14:32:00Z'))
    const load = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('down'))
    const { api } = mountWith(load)
    await flushPromises()

    vi.setSystemTime(new Date('2026-12-19T14:33:00Z'))
    await api().refresh()

    expect(api().failed.value).toBe(true)
    expect(api().refreshedAt.value?.toISOString()).toBe('2026-12-19T14:32:00.000Z')
  })

  it('loads again every interval while the tab is shown', async () => {
    vi.useFakeTimers()
    const load = vi.fn().mockResolvedValue(undefined)
    mountWith(load)
    await flushPromises()

    await vi.advanceTimersByTimeAsync(30_000)

    expect(load).toHaveBeenCalledTimes(2)
  })
})
