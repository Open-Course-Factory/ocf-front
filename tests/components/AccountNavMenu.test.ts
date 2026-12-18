/**
 * The "Mon compte" menu swaps the whole side menu, as the administration's
 * does: a way back to the application, then the account's pages in three
 * groups. "Places pour vos apprenants" is only offered to someone who can buy
 * places.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

const push = vi.fn()
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push, back: vi.fn() }),
  useRoute: () => ({ path: '/account/subscription', fullPath: '/account/subscription', query: {}, params: {}, meta: {} })
}))

const canBuyPlaces = ref(true)
vi.mock('../../src/composables/useSeatPurchaseEligibility', () => ({
  useSeatPurchaseEligibility: () => ({ canBuyPlaces })
}))
const goBackFromSettings = vi.fn()
vi.mock('../../src/composables/useSettingsNavigation', () => ({
  useSettingsNavigation: () => ({ goBackFromSettings })
}))

import AccountNavMenu from '../../src/components/Menus/AccountNavMenu.vue'

function mountMenu(collapsed = false) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(AccountNavMenu, { props: { isMenuCollapsed: collapsed }, global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })
}

describe('AccountNavMenu', () => {
  beforeEach(() => {
    canBuyPlaces.value = true
    vi.clearAllMocks()
  })

  it('lists the account pages in their three groups', () => {
    const w = mountMenu()
    expect(w.get('[data-testid="account-nav-title"]').text()).toBe('Mon compte')
    expect(w.findAll('[data-testid="account-nav-group"]').map(g => g.text())).toEqual(['Abonnement', 'Facturation', 'Profil'])
    const links = w.findAllComponents(RouterLinkStub).map(l => [l.text(), l.props('to')])
    expect(links).toEqual([
      ['Mon abonnement', '/account/subscription'],
      ['Plans', '/account/plans'],
      ['Places pour vos apprenants', '/account/places'],
      ['Moyens de paiement', '/account/payment-methods'],
      ['Adresses de facturation', '/account/billing-addresses'],
      ['Factures', '/account/invoices'],
      ['Préférences', '/account/preferences'],
      ['Sécurité', '/account/security'],
      ["Clés d'accès", '/account/keys'],
    ])
  })

  it('does not offer places to someone who cannot buy them', () => {
    canBuyPlaces.value = false
    const labels = mountMenu().findAllComponents(RouterLinkStub).map(l => l.text())
    expect(labels).not.toContain('Places pour vos apprenants')
    expect(labels).toContain('Plans')
  })

  it('goes back to where the user came from', async () => {
    const w = mountMenu()
    expect(w.get('.back-link').text()).toBe("Retour à l'application")
    await w.get('.back-link').trigger('click')
    expect(goBackFromSettings).toHaveBeenCalled()
  })

  it('draws a lucide icon on every entry, for the folded rail', () => {
    const w = mountMenu(true)
    for (const entry of w.findAll('.nav-menu-item')) {
      expect(entry.find('svg.lucide').exists(), entry.text()).toBe(true)
    }
  })
})
