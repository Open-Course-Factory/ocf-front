/**
 * The learning paths a learner follows: following one adds it, stopping
 * removes it, and the page reads which paths are followed.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { api } = vi.hoisted(() => ({
  api: {
    get: vi.fn(() => Promise.resolve({ data: { data: [{ id: 'f1', user_id: 'u1', learning_path_id: 'p1', created_at: '' }], totalPages: 1 } })),
    post: vi.fn((_url: string, body: any) => Promise.resolve({ data: { id: 'f2', user_id: 'u1', created_at: '', ...body } })),
    delete: vi.fn(() => Promise.resolve({ data: {} })),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('axios', () => ({ default: api }))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

import { useLearningPathFollowsStore } from '../../src/stores/learningPathFollows'

describe('learning path follows store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('says which paths the learner follows, and follows or stops following one', async () => {
    const store = useLearningPathFollowsStore()
    await store.loadFollows()
    expect(store.isFollowing('p1')).toBe(true)
    expect(store.isFollowing('p2')).toBe(false)

    await store.follow('p2')
    expect(api.post).toHaveBeenCalledWith('/learning-path-follows', { learning_path_id: 'p2' })
    expect(store.isFollowing('p2')).toBe(true)

    await store.unfollow('p1')
    expect(api.delete).toHaveBeenCalledWith('/learning-path-follows/f1')
    expect(store.isFollowing('p1')).toBe(false)
  })
})
