/**
 * The connection log is long: an operator narrows it to a time range, a
 * terminal or a user, which ocf-core filters on (startedAtAfter and
 * startedAtBefore in RFC 3339, terminalId, userId).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn(), eject: vi.fn() }, response: { use: vi.fn(), eject: vi.fn() } }
  }
}))
vi.mock('../../src/composables/useTranslations', () => ({
  useTranslations: () => ({ t: (key: string) => key, te: () => true, locale: ref('en') }),
  useStoreTranslations: () => ({ t: (key: string) => key, te: () => true, locale: ref('en') })
}))

import axios from 'axios'
import { useLocalMachineRelayConnectionsStore } from '../../src/stores/localMachineRelayConnections'

const askedParams = () => new URLSearchParams(String(vi.mocked(axios.get).mock.calls[0][0]).split('?')[1])

describe('relay connection log store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.mocked(axios.get).mockResolvedValue({ data: { data: [], total: 0 } })
  })

  it('asks ocf-core for the connections of the time range, terminal and user picked', async () => {
    const store = useLocalMachineRelayConnectionsStore()
    store.filters.startedAtAfter = '2026-12-01T08:30'
    store.filters.startedAtBefore = '2026-12-02T18:00'
    store.filters.terminalId = 'local-t1'
    store.filters.userId = 'user-1'
    await store.loadEntitiesWithCursor('/local-machine-relay-connections', '', 20, { relay_id: 'r1' })
    const params = askedParams()
    // The picked local time, as an instant.
    expect(params.get('startedAtAfter')).toBe(new Date('2026-12-01T08:30').toISOString())
    expect(params.get('startedAtBefore')).toBe(new Date('2026-12-02T18:00').toISOString())
    expect(params.get('terminalId')).toBe('local-t1')
    expect(params.get('userId')).toBe('user-1')
    expect(params.get('relay_id')).toBe('r1')
  })

  it('asks for every connection when nothing is picked', async () => {
    await useLocalMachineRelayConnectionsStore().loadEntitiesWithCursor('/local-machine-relay-connections', '', 20, {})
    const params = askedParams()
    for (const key of ['startedAtAfter', 'startedAtBefore', 'terminalId', 'userId']) expect(params.has(key)).toBe(false)
  })
})
