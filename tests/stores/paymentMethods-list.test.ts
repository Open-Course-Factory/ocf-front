/**
 * The payment methods store as the generic list reads it: each row titled with
 * the card (the page draws it as "VISA •••• 4242 (12/2034)"), and the date it
 * was added as the one column; every row's type is "card".
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { usePaymentMethodsStore } from '../../src/stores/paymentMethods'
import { entityListLayout } from '../../src/utils/tableColumns'

describe('payment methods store — the list', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    i18n.global.locale.value = 'fr'
  })

  it('titles each row with the card and shows when it was added', () => {
    const store = usePaymentMethodsStore()
    const layout = entityListLayout(store.fieldList)
    expect(layout.titleKey).toBe('card_brand')
    expect(store.fieldList.get('card_brand')!.label).toBe('Carte')
    expect(layout.columns.map(c => c.key)).toEqual(['created_at'])
  })
})
