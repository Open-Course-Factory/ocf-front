/**
 * baseStore.updateEntity keeps the row it has when the answer has no body:
 * an entity edit answers 204, and '' must never take a row's place.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ref } from 'vue'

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

vi.mock('../../src/composables/useTranslations', () => ({
  useTranslations: () => ({ t: (key: string) => key, te: () => true, locale: ref('en') }),
  useStoreTranslations: () => ({ t: (key: string) => key, te: () => true, locale: ref('en') })
}))

import axios from 'axios'
import { useBaseStore } from '../../src/stores/baseStore'

describe('baseStore.updateEntity — an answer without a body', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps the row when the edit answers without a body, and takes the new one when it answers with it', async () => {
    const store = useBaseStore()
    store.entities.push({ id: 'a', name: 'First' }, { id: 'b', name: 'Second' })

    ;(axios.patch as any).mockResolvedValueOnce({ data: '' })
    await store.updateEntity('/things', 'b', { name: 'Renamed' })
    expect(store.entities).toEqual([{ id: 'a', name: 'First' }, { id: 'b', name: 'Second' }])

    ;(axios.patch as any).mockResolvedValueOnce({ data: { id: 'b', name: 'Renamed' } })
    await store.updateEntity('/things', 'b', { name: 'Renamed' })
    expect(store.entities[1]).toEqual({ id: 'b', name: 'Renamed' })
  })
})
