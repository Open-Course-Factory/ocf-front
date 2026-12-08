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

  it('offers the team organisations, and names those a pool is kept for', async () => {
    vi.mocked(axios.get).mockResolvedValue({ data: { data: [{ id: 'o1', display_name: 'Client One' }, { id: 'o2', display_name: 'Client Two' }] } })
    const store = useLocalMachineRelayPoolsStore()
    const organizations = store.fieldList.get('organization_ids')!
    expect(organizations.type).toBe('checkbox-group')
    expect(await organizations.optionsLoader!()).toEqual([{ value: 'o1', text: 'Client One' }, { value: 'o2', text: 'Client Two' }])
    // Personal organisations hold one learner each: never a relay client.
    expect(axios.get).toHaveBeenCalledWith('/organizations', { params: { organization_type: 'team', size: 100 } })

    expect(organizations.displayValue!(['o2', 'gone'])).toBe('Client Two, gone')
    expect(organizations.displayValue!([])).toBe('localMachineRelayPools.no_organization')
  })
})
