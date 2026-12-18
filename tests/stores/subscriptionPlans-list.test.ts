/**
 * The subscription plans store as the generic list reads it (board 449):
 * price, session length and catalogue as columns, a free plan priced in words.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { useSubscriptionPlansStore } from '../../src/stores/subscriptionPlans'
import { entityListLayout } from '../../src/utils/tableColumns'

describe('subscription plans store — the list', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    i18n.global.locale.value = 'fr'
  })

  it('shows the price, the session length and the catalogue as columns', () => {
    const layout = entityListLayout(useSubscriptionPlansStore().fieldList)
    expect(layout.titleKey).toBe('name')
    expect(layout.secondLineKey).toBe('description')
    expect(layout.columns.map(c => c.key)).toEqual(['price_amount', 'max_session_duration_minutes', 'is_catalog'])
  })

  it('prices a free plan in words and a paid one with its period', () => {
    const price = useSubscriptionPlansStore().fieldList.get('price_amount')!
    expect(price.displayValue(0, { currency: 'EUR', billing_interval: 'month' })).toBe('Gratuit')
    expect(price.displayValue(2900, { currency: 'EUR', billing_interval: 'month' })).toMatch(/29,00\s€ \/ \S+/)
  })
})
