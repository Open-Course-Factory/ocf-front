/**
 * "Vos organisations" (board 457, Main): one card per team organisation the
 * person belongs to, with their role and what it holds. The personal space is
 * no organisation (decision 2): it has no card, and a line points to Mon compte.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRoute: () => ({ query: {}, params: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))

const team = (id: string, display_name: string, member_count: number, group_count: number) =>
  ({ id, name: id, display_name, organization_type: 'team', member_count, group_count })
const businessOrganizations = ref<unknown[]>([])
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({
    get businessOrganizations() { return businessOrganizations.value },
    isLoading: false,
    loadOrganizations: vi.fn().mockResolvedValue([]),
    createOrganization: vi.fn(),
  }),
}))
const roles: Record<string, string> = { 'org-1': 'owner', 'org-2': 'teacher' }
vi.mock('../../src/stores/userMemberships', () => ({
  useUserMembershipsStore: () => ({ loadMemberships: vi.fn().mockResolvedValue(undefined), getOrgRole: (id: string) => roles[id] ?? null }),
}))
const canCreateOrganization = ref<boolean | null>(true)
vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({
    get canCreateOrganization() { return canCreateOrganization.value },
    ensurePermissionsLoaded: vi.fn().mockResolvedValue([]),
    loadPermissions: vi.fn(),
  }),
}))
vi.mock('../../src/stores/permissions', () => ({
  usePermissionsStore: () => ({ effectiveFeatures: null, ensureEffectiveFeaturesLoaded: vi.fn().mockResolvedValue(null) }),
}))
vi.mock('../../src/composables/useAdminViewMode', () => ({ useAdminViewMode: () => ({ isAdmin: ref(false) }) }))

import Organizations from '../../src/components/Pages/Organizations.vue'

async function mountPage() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(Organizations, { global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub, CreateOrganizationDialog: true } } })
  await flushPromises()
  return w
}

describe('Vos organisations', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    canCreateOrganization.value = true
    businessOrganizations.value = [team('org-1', 'Solution Exemple', 14, 3), team('org-2', 'Campus Numérique Ouest', 1, 1)]
  })

  it('shows each organisation with the person’s role, what it holds and a way in', async () => {
    const cards = (await mountPage()).findAll('[data-testid="org-card"]')

    expect(cards.map(c => c.get('h2').text())).toEqual(['Solution Exemple', 'Campus Numérique Ouest'])
    expect(cards[0].get('[data-testid="org-card-role"]').text()).toBe('Propriétaire')
    expect(cards[1].get('[data-testid="org-card-role"]').text()).toBe('Intervenant')
    expect(cards[0].get('[data-testid="org-card-counts"]').text()).toBe('14 membres · 3 classes')
    expect(cards[1].get('[data-testid="org-card-counts"]').text()).toBe('1 membre · 1 classe')
    const open = cards[0].getComponent(RouterLinkStub)
    expect(open.text()).toBe('Ouvrir')
    expect(open.props('to')).toBe('/organizations/org-1')
  })

  it('explains what an organisation is for when the person has none', async () => {
    businessOrganizations.value = []
    const w = await mountPage()

    expect(w.find('[data-testid="org-card"]').exists()).toBe(false)
    expect(w.get('[data-testid="orgs-empty"] h2').text()).toBe("Vous ne faites partie d'aucune organisation")
    expect(w.find('[data-testid="orgs-plan-required"]').exists()).toBe(false)
  })

  it('says creating one takes the Formateur plan when the plan refuses it, links to it, and offers no button', async () => {
    businessOrganizations.value = []
    canCreateOrganization.value = false
    const w = await mountPage()

    const required = w.get('[data-testid="orgs-plan-required"]')
    expect(required.text()).toContain('il faut l\'offre Formateur')
    expect(required.text()).not.toMatch(/\bplan\b/)
    const link = required.getComponent(RouterLinkStub)
    expect(link.text()).toBe('Voir les offres')
    expect(link.props('to')).toEqual({ name: 'AccountPlans', query: { highlight: 'classes' } })
    expect(w.find('[data-testid="org-create"]').exists()).toBe(false)
  })

  it('points to Mon compte for the personal space', async () => {
    const note = (await mountPage()).get('[data-testid="orgs-personal-note"]')

    expect(note.text()).toContain("Votre espace personnel n'est pas une organisation")
    expect(note.getComponent(RouterLinkStub).props('to')).toBe('/account/subscription')
  })
})
