/**
 * The learning paths a person may read, and the form administrators fill in.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { data: [
      { id: 'p2', title: 'Réseau', description: '', is_public: true, shared_in_org: false, locked_order: false, scenario_ids: ['c'] },
      { id: 'p1', title: 'Débuter sous Linux', description: '', is_public: true, shared_in_org: false, locked_order: true, scenario_ids: ['a', 'b'] }
    ], totalPages: 1 } })),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

import { useLearningPathsStore } from '../../src/stores/learningPaths'

describe('learning paths store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('lists the readable paths by title', async () => {
    const store = useLearningPathsStore()
    await store.loadPaths()
    expect(store.orderedPaths.map(path => path.title)).toEqual(['Débuter sous Linux', 'Réseau'])
  })

  it('shows how many labs a path holds in the admin list', () => {
    const store = useLearningPathsStore()
    const labs = store.fieldList.get('scenario_ids')
    expect(labs.display).toBe(true)
    expect(labs.displayValue(['a', 'b'])).toMatch(/2/)
  })
})
