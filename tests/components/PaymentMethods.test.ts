/**
 * Moyens de paiement (board 458): the generic list alone. The list owns the one
 * empty state (it waits for the load, #264); each row is titled with the card
 * as the store words it (a card without a brand reads "Card", not a raw token:
 * tests/stores/paymentMethods.test.ts), with the default card marked and a way
 * to make another active card the default.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => ({ entities: [] as any[], setAsDefault: vi.fn() }))

vi.mock('../../src/stores/paymentMethods', () => ({
  usePaymentMethodsStore: () => ({
    get entities() { return h.entities },
    isLoading: false,
    isExpiringSoon: () => false,
    formatPaymentMethod: (m: any) => `${(m.card_brand ?? 'Card').toUpperCase()} •••• ${m.card_last4}`,
    syncAndLoadPaymentMethods: vi.fn().mockResolvedValue(undefined),
    setAsDefault: h.setAsDefault,
  })
}))
vi.mock('../../src/stores/subscriptions', () => ({ useSubscriptionsStore: () => ({ createPortalSession: vi.fn() }) }))

import i18n from '../../src/i18n'
import PaymentMethods from '../../src/components/Pages/PaymentMethods.vue'

// The generic list renders the page's slots once per row.
const EntityStub = {
  props: ['entityName', 'entityStore'],
  template: '<div><slot name="toolbar-extra" /><div v-for="e in entityStore.entities" :key="e.id" class="pm-row"><slot name="card" :entity="e" /><slot name="actions" :entity="e" /></div></div>',
}

function mountPage() {
  i18n.global.locale.value = 'fr'
  return mount(PaymentMethods, { global: { plugins: [i18n], stubs: { Entity: EntityStub } } })
}

describe('PaymentMethods', () => {
  beforeEach(() => {
    h.setAsDefault.mockReset().mockResolvedValue(true)
    h.entities = [
      { id: 'pm-1', type: 'card', card_brand: 'visa', card_last4: '1111', is_default: true, is_active: true },
      { id: 'pm-2', type: 'card', card_last4: '4242', is_default: false, is_active: true },
    ]
  })

  it('titles each row with the card, and marks the default one', async () => {
    const w = mountPage()
    await flushPromises()
    const rows = w.findAll('.pm-row')
    expect(rows[0].get('[data-testid="entity-title"]').text()).toBe('VISA •••• 1111')
    expect(rows[0].text()).toContain('Par défaut')
    expect(rows[1].text()).toContain('Définir par défaut')
  })

  it('makes another card the default', async () => {
    const w = mountPage()
    await flushPromises()
    await w.findAll('.pm-row')[1].get('button').trigger('click')
    expect(h.setAsDefault).toHaveBeenCalledWith('pm-2')
  })

  it('draws no empty state of its own: the list has the only one', async () => {
    h.entities = []
    const w = mountPage()
    await flushPromises()
    expect(w.text()).not.toContain('Aucun moyen de paiement')
    expect(w.get('[data-testid="payment-method-add"]').text()).toBe('Ajouter une carte')
  })
})
