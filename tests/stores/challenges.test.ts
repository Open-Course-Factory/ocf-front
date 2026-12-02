/**
 * challenges store — the publish date an admin picks: a day and its hour, as
 * challenges go out on Monday morning.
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

import { useChallengesStore } from '../../src/stores/challenges'

describe('challenges store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('picks the publish date with its time, which the generic form sends as RFC3339', () => {
    expect(useChallengesStore().fieldList.get('publish_at')?.type).toBe('datetime')
  })
})
