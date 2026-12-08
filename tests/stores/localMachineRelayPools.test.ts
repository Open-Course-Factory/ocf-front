/**
 * A pool can be kept for some organisations (a client's own relays): the
 * form picks them from a list, ocf-core takes their ids as an array.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn(), eject: vi.fn() }, response: { use: vi.fn(), eject: vi.fn() } }
  }
}))
vi.mock('../../src/composables/useTranslations', () => ({
  useTranslations: () => ({ t: (key: string) => key, te: () => true, locale: ref('en') }),
  useStoreTranslations: () => ({ t: (key: string) => key, te: () => true, locale: ref('en') })
}))

import axios from 'axios'
import { useLocalMachineRelayPoolsStore } from '../../src/stores/localMachineRelayPools'

describe('local machine relay pools store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  // The form's checkbox list hands its choice over as a JSON string.
  it('sends the organisations the form picked as a list of ids', async () => {
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { id: 'p1' } })
    vi.mocked(axios.patch).mockResolvedValueOnce({ data: { id: 'p1' } })
    const store = useLocalMachineRelayPoolsStore()
    await store.createEntity('/local-machine-relay-pools', { name: 'client', organization_ids: '["o1","o2"]' })
    expect(vi.mocked(axios.post).mock.calls[0][1]).toMatchObject({ organization_ids: ['o1', 'o2'] })
    await store.updateEntity('/local-machine-relay-pools', 'p1', { organization_ids: '[]' })
    expect(vi.mocked(axios.patch).mock.calls[0][1]).toMatchObject({ organization_ids: [] })
  })
})
