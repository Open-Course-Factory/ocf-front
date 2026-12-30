/**
 * A seat is assigned by the person's email (ocf-core #730): the server looks
 * the account up from it. The id rides along for the core still in production,
 * which ignores the email, and stands alone for an account with no email,
 * which only an admin can pick.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
}))

import axios from 'axios'
import { useSubscriptionBatchesStore } from '../../src/stores/subscriptionBatches'

const posted = () => vi.mocked(axios.post).mock.calls.map(([url, body]) => ({ url, body }))

describe('assigning a licence', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(axios.post).mockReset().mockResolvedValue({ data: { id: 'licence-1' } })
  })

  it('names the person by email, with the id for the core still in production', async () => {
    await useSubscriptionBatchesStore().assignLicense('batch-1', 'user-1', 'ada@example.org')

    expect(posted()).toEqual([
      { url: '/subscription-batches/batch-1/assign', body: { user_email: 'ada@example.org', user_id: 'user-1' } },
    ])
  })

  it('sends the id alone for an account with no email', async () => {
    await useSubscriptionBatchesStore().assignLicense('batch-1', 'user-1', '')

    expect(posted()).toEqual([{ url: '/subscription-batches/batch-1/assign', body: { user_id: 'user-1' } }])
  })
})
