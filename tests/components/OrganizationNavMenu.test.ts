/**
 * The organisation menu (board 457, decision 1) swaps the whole side menu, as
 * the account's and the administration's do: a way back to "Vos organisations",
 * the organisation's name, then only the pages the person's role can use.
 * Classes and Preuves de formation also follow the backend's verdict on
 * classrooms in THIS organisation; an absent verdict is a refusal.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

const push = vi.fn()
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push, replace: vi.fn() }),
  useRoute: () => ({ path: '/organizations/org-1', fullPath: '/organizations/org-1', query: {}, params: { id: 'org-1' }, meta: {} })
}))

const role = ref<string | null>('owner')
const isAdmin = ref(false)
const classroomVerdictFor = vi.fn()
const loadMemberships = vi.fn(async () => undefined)
const loadOrganization = vi.fn()

vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ loadOrganization: (id: string) => loadOrganization(id) })
}))
const atLeast = (...roles: string[]) => roles.includes(role.value ?? '')
vi.mock('../../src/stores/userMemberships', () => ({
  useUserMembershipsStore: () => ({
    getOrgRole: () => role.value,
    canAuthorInOrg: () => atLeast('teacher', 'manager', 'owner'),
    loadMemberships: () => loadMemberships()
  })
}))
vi.mock('../../src/stores/permissions', () => ({
  usePermissionsStore: () => ({
    canManageOrganization: () => isAdmin.value || atLeast('manager', 'owner'),
    isOrganizationOwner: () => isAdmin.value || atLeast('owner'),
    classroomVerdictFor: (id: string) => classroomVerdictFor(id)
  })
}))
vi.mock('../../src/composables/useAdminViewMode', () => ({
  useAdminViewMode: () => ({ isAdmin })
}))

import OrganizationNavMenu from '../../src/components/Menus/OrganizationNavMenu.vue'
import { resetOrganizationSpace } from '../../src/composables/useOrganizationSpace'

async function mountMenu() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(OrganizationNavMenu, { global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })
  await flushPromises()
  return w
}

const links = (w: Awaited<ReturnType<typeof mountMenu>>) =>
  w.findAllComponents(RouterLinkStub).map(l => [l.text(), l.props('to')])

describe('OrganizationNavMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetOrganizationSpace()
    role.value = 'owner'
    isAdmin.value = false
    classroomVerdictFor.mockResolvedValue(true)
    loadOrganization.mockResolvedValue({ id: 'org-1', name: 'solution-exemple', display_name: 'Solution Exemple', organization_type: 'team' })
  })

  it('gives an owner every page of the organisation, under its name', async () => {
    const w = await mountMenu()

    expect(w.get('[data-testid="nav-title"]').text()).toBe('Solution Exemple')
    expect(links(w)).toEqual([
      ["Vue d'ensemble", '/organizations/org-1'],
      ['Membres', '/organizations/org-1/members'],
      ['Classes', '/organizations/org-1/classes'],
      ['Labs', '/organizations/org-1/labs'],
      ['Preuves de formation', '/organizations/org-1/training-proofs'],
      ['Plan et usage', '/organizations/org-1/plan'],
      ['Réglages', '/organizations/org-1/settings'],
    ])
  })

  it('gives an instructor the classes and the labs, nothing that manages the organisation', async () => {
    role.value = 'teacher'
    const w = await mountMenu()

    expect(links(w).map(([label]) => label)).toEqual(["Vue d'ensemble", 'Membres', 'Classes', 'Labs'])
  })

  it('gives a plain member the overview and the members only', async () => {
    role.value = 'member'
    const w = await mountMenu()

    expect(links(w).map(([label]) => label)).toEqual(["Vue d'ensemble", 'Membres'])
  })

  it('gives a platform administrator who is not a member every page', async () => {
    role.value = null
    isAdmin.value = true
    const w = await mountMenu()

    expect(links(w)).toHaveLength(7)
  })

  it.each([
    ['refuses', () => classroomVerdictFor.mockResolvedValue(false)],
    ['never answers', () => classroomVerdictFor.mockRejectedValue(new Error('network'))],
  ])('drops Classes and Preuves de formation when the backend %s classrooms here', async (_, verdict) => {
    verdict()
    const labels = links(await mountMenu()).map(([label]) => label)

    expect(classroomVerdictFor).toHaveBeenCalledWith('org-1')
    expect(labels).not.toContain('Classes')
    expect(labels).not.toContain('Preuves de formation')
    expect(labels).toContain('Labs')
  })

  // Entries appearing one by one, as each answer arrives, would push the others down.
  it('draws no entry until the organisation and the role are known', async () => {
    loadOrganization.mockReturnValue(new Promise(() => {}))
    const w = await mountMenu()

    expect(links(w)).toEqual([])
    expect(w.find('[data-testid="nav-title"]').exists()).toBe(false)
  })

  // A role changed mid-session shows on the next visit, not after a browser reload.
  it("reloads the person's memberships when the organisation opens", async () => {
    await mountMenu()

    expect(loadMemberships).toHaveBeenCalledTimes(1)
  })

  it('goes back to the list of organisations', async () => {
    const w = await mountMenu()

    expect(w.get('.back-link').text()).toBe('Vos organisations')
    await w.get('.back-link').trigger('click')
    expect(push).toHaveBeenCalledWith('/organizations')
  })
})
