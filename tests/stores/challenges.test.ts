/**
 * challenges store — the publish date an admin picks.
 *
 * The generic date field emits a bare YYYY-MM-DD, while ocf-core decodes
 * publish_at as RFC3339. A picked day means the start of that day, local time.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn() }
    }
  }
}))

vi.mock('element-plus', () => ({
  ElNotification: vi.fn()
}))

import axios from 'axios'
import { useChallengesStore } from '../../src/stores/challenges'

describe('challenges store', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    ;(axios.post as any).mockResolvedValue({ data: { id: 'c-1' } })
    ;(axios.patch as any).mockResolvedValue({ data: { id: 'c-1' } })
  })

  it('publishes a new challenge at the start of the picked day', async () => {
    await useChallengesStore().createEntity('/challenges', { number: 2, publish_at: '2026-12-15' })
    expect((axios.post as any).mock.calls[0][1].publish_at).toBe(new Date('2026-12-15T00:00').toISOString())
  })

  it('moves an existing challenge to the start of the picked day', async () => {
    await useChallengesStore().updateEntity('/challenges', 'c-1', { publish_at: '2026-12-22' })
    expect((axios.patch as any).mock.calls[0][1].publish_at).toBe(new Date('2026-12-22T00:00').toISOString())
  })

  it('leaves an untouched publish date as it was', async () => {
    await useChallengesStore().updateEntity('/challenges', 'c-1', { publish_at: '2026-12-08T08:00:00Z', title_fr: 'Nouveau titre' })
    expect((axios.patch as any).mock.calls[0][1].publish_at).toBe('2026-12-08T08:00:00Z')
  })
})
