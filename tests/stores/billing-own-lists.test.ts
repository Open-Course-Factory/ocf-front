/**
 * A member reads their own payment methods and invoices: ocf-core grants them
 * no GET on /payment-methods or /invoices (the generic routes), only on the
 * /user ones, after a sync from Stripe. The generic list asks the store for a
 * page; the store answers from the member's own endpoints. Only the
 * administration's invoices page lists everyone's.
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
import { usePaymentMethodsStore } from '../../src/stores/paymentMethods'
import { useInvoicesStore } from '../../src/stores/invoices'

const asked = () => vi.mocked(axios.get).mock.calls.map(([url]) => String(url).split('?')[0])

describe('the billing lists of a member', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(axios.get).mockReset().mockResolvedValue({ data: [{ id: 'own-1' }] })
    vi.mocked(axios.post).mockReset().mockResolvedValue({ data: {} })
  })

  it('reads the payment methods from the member\'s own endpoint', async () => {
    const page = await usePaymentMethodsStore().loadEntitiesWithCursor('/payment-methods')

    expect(asked()).toEqual(['/payment-methods/user'])
    expect(page).toMatchObject({ data: [{ id: 'own-1' }], hasMore: false, total: 1 })
  })

  it('reads the invoices from the member\'s own endpoint', async () => {
    const page = await useInvoicesStore().loadEntitiesWithCursor('/invoices')

    expect(asked()).toEqual(['/invoices/user'])
    expect(page).toMatchObject({ data: [{ id: 'own-1' }], total: 1 })
  })

  it('lists every invoice only when the administration asks', async () => {
    const store = useInvoicesStore()
    store.listsEveryone = true
    await store.loadEntitiesWithCursor('/invoices')

    expect(asked()).toEqual(['/invoices'])
  })
})
