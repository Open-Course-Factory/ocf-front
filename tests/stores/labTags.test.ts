/**
 * The lab tags platform administrators manage: the lab editor offers them in
 * their order, each named in the app's language.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { data: [
      { id: 't2', key: 'network', name_fr: 'Réseau', name_en: 'Networking', color: 'violet', position: 20 },
      { id: 't1', key: 'linux', name_fr: 'Linux et shell', name_en: 'Linux and shell', color: 'green', position: 10 },
      { id: 't3', key: 'quiz', name_fr: 'Quiz', name_en: '', color: 'yellow', position: 30 }
    ], totalPages: 1 } })),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

import { useLabTagsStore } from '../../src/stores/labTags'

describe('lab tags store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('offers the tags in their order, named in the app\'s language, in French when English is missing', async () => {
    const store = useLabTagsStore()
    await store.loadTags()
    expect(store.tagsIn('en')).toEqual([
      { key: 'linux', name: 'Linux and shell', color: 'green' },
      { key: 'network', name: 'Networking', color: 'violet' },
      { key: 'quiz', name: 'Quiz', color: 'yellow' }
    ])
    expect(store.tagsIn('fr').map(tag => tag.name)).toEqual(['Linux et shell', 'Réseau', 'Quiz'])
  })
})
