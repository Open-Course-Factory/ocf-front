/**
 * The account menu both bars open: the initials, the organisation switcher
 * ported from the old user menu (the current organisation as a card, the switch
 * button that opens the list beside the menu), and sign-out.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const logout = vi.fn()
const setCurrentOrganization = vi.fn()
let displayName = 'Camille Martin'

type Org = { id: string; name: string; organization_type?: string; is_personal?: boolean; owner_user_id?: string }
const THREE: Org[] = [
  { id: 'o1', name: 'Lycée', organization_type: 'team' },
  { id: 'o2', name: 'Perso', is_personal: true, owner_user_id: 'u1' },
  { id: 'o3', name: 'Espace de Léa', organization_type: 'personal', owner_user_id: 'u2' }
]
let organizations: Org[] = THREE

vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userDisplayName: displayName, userName: 'cmartin', userId: 'u1', logout }) }))
vi.mock('../../src/stores/organizations', async (importOriginal) => ({
  isPersonalOrganizationRecord: (await importOriginal<typeof import('../../src/stores/organizations')>()).isPersonalOrganizationRecord,
  useOrganizationsStore: () => ({
    userOrganizations: organizations,
    currentOrganization: organizations[0],
    setCurrentOrganization,
    loadOrganizations: vi.fn().mockResolvedValue(undefined)
  })
}))
vi.mock('../../src/composables/useAdminViewMode', () => ({ useAdminViewMode: () => ({ isAdmin: false, viewAsStandardUser: false, toggleViewMode: vi.fn(), initViewMode: vi.fn() }) }))
vi.mock('../../src/composables/useVersionInfo', () => ({ useVersionInfo: () => ({ versions: { frontend: '1', api: '2' } }) }))

import AccountMenu from '../../src/components/Menus/AccountMenu.vue'

function mountMenu() {
  const i18n = createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(AccountMenu, { attachTo: document.body, global: { plugins: [i18n], stubs: { 'router-link': { template: '<a><slot /></a>' }, AdminBadge: true } } })
}

async function openFlyout() {
  const w = mountMenu()
  await w.get('[data-testid="account-toggle"]').trigger('click')
  await w.get('[data-testid="account-org-switch"]').trigger('click')
  await new Promise(resolve => setTimeout(resolve))
  return w
}

describe('AccountMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    organizations = THREE
    document.body.innerHTML = ''
  })

  it('shows the initials of the user\'s name', () => {
    displayName = 'Camille Martin'
    expect(mountMenu().get('[data-testid="account-toggle"]').text()).toBe('CM')
    displayName = 'admin'
    expect(mountMenu().get('[data-testid="account-toggle"]').text()).toBe('AD')
  })

  it('shows the current organisation as a card, with its kind', async () => {
    const w = mountMenu()
    await w.get('[data-testid="account-toggle"]').trigger('click')
    const card = w.get('[data-testid="account-org-current"]')
    expect(card.attributes('data-org-name')).toBe('Lycée')
    expect(card.attributes('data-org-type')).toBe('team')
    expect(card.text()).toContain('Équipe')
    // The list is not in the menu: it opens from the switch button.
    expect(w.find('[data-testid="account-org-flyout"]').exists()).toBe(false)
  })

  it('switches from the list beside the menu, then closes it and the menu', async () => {
    const w = await openFlyout()
    const rows = w.findAll('[data-testid="account-org"]')
    expect(rows.map(r => r.attributes('data-org-name'))).toEqual(['Lycée', 'Perso', 'Espace de Léa'])
    expect(rows[0].attributes('aria-pressed')).toBe('true')
    expect(rows[1].attributes('data-org-type')).toBe('personal')
    expect(rows[1].text()).toContain('Personnel')
    await rows[1].trigger('click')
    expect(setCurrentOrganization).toHaveBeenCalledWith('o2')
    // As the old menu did: the list and the menu close.
    expect(w.find('[data-testid="account-menu"]').exists()).toBe(false)
  })

  it('offers no switch to a user with one organisation', async () => {
    organizations = [THREE[0]]
    const w = mountMenu()
    await w.get('[data-testid="account-toggle"]').trigger('click')
    expect(w.find('[data-testid="account-org-current"]').exists()).toBe(true)
    expect(w.find('[data-testid="account-org-switch"]').exists()).toBe(false)
  })

  it('signs out from the menu', async () => {
    const w = mountMenu()
    await w.get('[data-testid="account-toggle"]').trigger('click')
    await w.get('[data-testid="account-signout"]').trigger('click')
    expect(logout).toHaveBeenCalled()
  })
})
