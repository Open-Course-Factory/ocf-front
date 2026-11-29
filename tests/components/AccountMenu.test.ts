/**
 * The account menu both bars open: the initials, the organisations to switch
 * to, and sign-out.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const logout = vi.fn()
const setCurrentOrganization = vi.fn()
let displayName = 'Camille Martin'

vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userDisplayName: displayName, userName: 'cmartin', userId: 'u1', logout }) }))
vi.mock('../../src/stores/organizations', async (importOriginal) => ({
  isPersonalOrganizationRecord: (await importOriginal<typeof import('../../src/stores/organizations')>()).isPersonalOrganizationRecord,
  useOrganizationsStore: () => ({
    userOrganizations: [{ id: 'o1', name: 'Lycée', organization_type: 'team' }, { id: 'o2', name: 'Perso', is_personal: true, owner_user_id: 'u1' }, { id: 'o3', name: 'Espace de Léa', organization_type: 'personal', owner_user_id: 'u2' }],
    currentOrganization: { id: 'o1', name: 'Lycée' },
    setCurrentOrganization,
    loadOrganizations: vi.fn().mockResolvedValue(undefined)
  })
}))
vi.mock('../../src/composables/useAdminViewMode', () => ({ useAdminViewMode: () => ({ isAdmin: false, viewAsStandardUser: false, toggleViewMode: vi.fn(), initViewMode: vi.fn() }) }))
vi.mock('../../src/composables/useVersionInfo', () => ({ useVersionInfo: () => ({ versions: { frontend: '1', api: '2' } }) }))

import AccountMenu from '../../src/components/Menus/AccountMenu.vue'

function mountMenu() {
  const i18n = createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(AccountMenu, { global: { plugins: [i18n], stubs: { 'router-link': { template: '<a><slot /></a>' }, AdminBadge: true } } })
}

describe('AccountMenu', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the initials of the user\'s name', () => {
    displayName = 'Camille Martin'
    expect(mountMenu().get('[data-testid="account-toggle"]').text()).toBe('CM')
    displayName = 'admin'
    expect(mountMenu().get('[data-testid="account-toggle"]').text()).toBe('AD')
  })

  it('switches the organisation and signs out from the menu', async () => {
    const w = mountMenu()
    await w.get('[data-testid="account-toggle"]').trigger('click')
    const orgs = w.findAll('[role="menuitemradio"]')
    expect(orgs).toHaveLength(3)
    expect(orgs[0].attributes('aria-checked')).toBe('true')
    await orgs[1].trigger('click')
    expect(setCurrentOrganization).toHaveBeenCalledWith('o2')

    await w.get('[data-testid="account-toggle"]').trigger('click')
    await w.get('[data-testid="account-signout"]').trigger('click')
    expect(logout).toHaveBeenCalled()
  })

  it('names the user\'s own personal organisation as the personal space, legacy rows included', async () => {
    const w = mountMenu()
    await w.get('[data-testid="account-toggle"]').trigger('click')
    const orgs = w.findAll('[data-testid="account-org"]')
    expect(orgs[0].find('.ocf-account-org-name').text()).toBe('Lycée')
    expect(orgs[0].attributes('data-org-type')).toBe('team')
    expect(orgs[1].find('.ocf-account-org-name').text()).toBe('Mon espace personnel')
    expect(orgs[1].attributes('data-org-name')).toBe('Perso')
    // An administrator's list holds other people's personal spaces too.
    expect(orgs[2].find('.ocf-account-org-name').text()).toBe('Espace de Léa')
    expect(orgs[2].attributes('data-org-type')).toBe('personal')
  })

  it('lists the current organisation first, each with its kind', async () => {
    const w = mountMenu()
    await w.get('[data-testid="account-toggle"]').trigger('click')
    const orgs = w.findAll('[data-testid="account-org"]')
    expect(orgs.map(o => o.attributes('data-org-name'))).toEqual(['Lycée', 'Perso', 'Espace de Léa'])
    expect(orgs[0].attributes('aria-checked')).toBe('true')
    expect(orgs[0].text()).toContain('Équipe')
    expect(orgs[2].text()).toContain('Personnel')
  })
})
