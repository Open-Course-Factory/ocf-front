/**
 * A relay's key (its RELAY_KEY) comes once, in the answer that created it:
 * ocf-core keeps only its hash. The store holds it for the page to show, and
 * nowhere else.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn(), eject: vi.fn() }, response: { use: vi.fn(), eject: vi.fn() } }
  }
}))
vi.mock('../../src/composables/useTranslations', () => ({
  useTranslations: () => ({ t: (key: string) => key, te: () => true, locale: ref('en') }),
  useStoreTranslations: () => ({ t: (key: string) => key, te: () => true, locale: ref('en') })
}))

import axios from 'axios'
import { useLocalMachineRelaysStore } from '../../src/stores/localMachineRelays'
import { useLocalMachineRelayPoolsStore } from '../../src/stores/localMachineRelayPools'

describe('local machine relays store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('keeps the key of the relay it created for the page, and out of the list', async () => {
    vi.mocked(axios.post).mockResolvedValueOnce({
      data: { id: 'r1', pool_id: 'p1', url: 'wss://relay-a.example.test/', enabled: true, key: 'secret-key' }
    })
    const store = useLocalMachineRelaysStore()
    await store.createEntity('/local-machine-relays', { pool_id: 'p1', url: 'wss://relay-a.example.test/' })
    expect(store.createdKey).toBe('secret-key')
    expect(store.entities[0].key).toBeUndefined()
  })

  // A new key replaces the old one, which stops working: shown once, as at creation.
  it('keeps a relay\'s new key for the page once it is regenerated', async () => {
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { key: 'new-secret' } })
    const store = useLocalMachineRelaysStore()
    await store.regenerateKey('r1')
    expect(axios.post).toHaveBeenCalledWith('/local-machine-relays/r1/key')
    expect(store.createdKey).toBe('new-secret')
  })

  // Lists and filters (connection log, select fields) name a relay by where it
  // is and which pool it serves, not by its id.
  it('names a relay by its address and its pool', () => {
    useLocalMachineRelayPoolsStore().entities.push({ id: 'p1', name: 'Clients' })
    const store = useLocalMachineRelaysStore()
    expect(store.getSelectDatas([
      { id: 'r1', pool_id: 'p1', url: 'wss://relay-a.example.test/' },
      { id: 'r2', pool_id: 'unknown', url: 'wss://relay-b.example.test/wisp/' }
    ])).toEqual([
      { value: 'r1', text: 'relay-a.example.test (Clients)' },
      { value: 'r2', text: 'relay-b.example.test/wisp' }
    ])
  })
})
