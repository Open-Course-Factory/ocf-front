/**
 * The invoices store as the generic list reads it: a read-only list whose
 * columns are the date, the amount (with any refunded part) and the status.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { useInvoicesStore } from '../../src/stores/invoices'
import { entityListLayout } from '../../src/utils/tableColumns'

describe('invoices store — the list', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    i18n.global.locale.value = 'fr'
  })

  it('titles each row with the invoice number and shows date, amount and status', () => {
    const layout = entityListLayout(useInvoicesStore().fieldList)
    expect(layout.titleKey).toBe('invoice_number')
    expect(layout.columns.map(c => c.key)).toEqual(['invoice_date', 'amount', 'status'])
  })

  it('shows the refunded part of a partially refunded invoice in its amount', () => {
    const amount = useInvoicesStore().fieldList.get('amount')!
    const text = amount.displayValue(5000, { amount: 5000, currency: 'EUR', amount_refunded: 1234 })
    expect(text).toMatch(/50,00\s€/)
    expect(text).toMatch(/12,34\s€/)
  })

  it('offers neither creation nor deletion', () => {
    const store = useInvoicesStore()
    expect(store.allowCreation).toBe(false)
    expect(store.allowDeletion).toBe(false)
  })
})
