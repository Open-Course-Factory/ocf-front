/**
 * Vue d'ensemble (board 457, Overview): the organisation, the person's role in
 * it, a few figures, its classes, and whom to contact. A manager also sees the
 * coming erasures of former learners and the plan in use.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

const get = vi.fn()
vi.mock('axios', () => ({ default: { get: (...a: unknown[]) => get(...a) } }))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userId: 'sarah' }) }))
const space = {
  organizationId: ref('org-1'),
  organization: ref<Record<string, unknown> | null>({ id: 'org-1', display_name: 'Solution Exemple', description: 'Formations Linux et DevOps' }),
  role: ref<string | null>('owner'),
  canManage: ref(true),
  canTeach: ref(true),
  showAdminBadge: ref(false),
  pages: ref(['overview', 'members', 'classes', 'labs', 'proofs', 'plan', 'settings']),
  isLoaded: ref(true),
  isOpen: ref(true),
  load: vi.fn(async () => {}),
}
vi.mock('../../src/composables/useOrganizationSpace', () => ({ useOrganizationPage: () => space }))

import OrganizationOverview from '../../src/components/Pages/OrganizationOverview.vue'

const person = (id: string, name: string, role: string, extra: Record<string, unknown> = {}) =>
  ({ id: `m-${id}`, user_id: id, role, joined_at: '2025-09-02T00:00:00Z', user: { display_name: name, email: `${id}@example.com` }, ...extra })
const soon = '2027-01-15T10:00:00Z'

function answer(url: string) {
  if (url.endsWith('/members')) return Promise.resolve({ data: [
    person('claire', 'Claire Martin', 'owner'),
    person('julien', 'Julien Moreau', 'manager'),
    person('sarah', 'Sarah Benali', 'teacher'),
    person('emma', 'Emma Petit', 'member'),
    person('chloe', 'Chloé Roux', 'member', { left_at: '2026-12-05T00:00:00Z', scheduled_erasure_at: soon }),
    person('max', 'Maxime Garnier', 'member', { left_at: '2026-12-05T00:00:00Z', scheduled_erasure_at: soon }),
  ] })
  if (url.endsWith('/groups')) return Promise.resolve({ data: [
    { id: 'c1', name: 'docker', display_name: 'Docker M2', owner_user_id: 'sarah', course_days: ['2099-12-31', '2026-01-01'], members: [{ user_id: 'sarah' }, { user_id: 'emma' }] },
    { id: 'c2', name: 'b3', display_name: 'Linux B3', owner_user_id: 'julien', archived_at: '2026-12-05T00:00:00Z', members: [] },
  ] })
  if (url.endsWith('/scenarios')) return Promise.resolve({ data: [{ id: 's1' }, { id: 's2' }] })
  if (url.endsWith('/terminal-sessions')) return Promise.resolve({ data: { sessions: [{ user_id: 'emma', state: 'running', expires_at: '2099-01-01T00:00:00Z' }] } })
  if (url.endsWith('/terminal-usage')) return Promise.resolve({ data: { plan_name: 'Formateur', is_fallback: true, users: [] } })
  return Promise.reject({ response: { status: 404 } })
}

async function mountPage() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(OrganizationOverview, { global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })
  await flushPromises()
  return w
}
const figures = (w: Awaited<ReturnType<typeof mountPage>>) =>
  w.findAll('[data-testid="overview-figure"]').map(f => f.findAll('span').map(s => s.text()).join(' '))

describe("Vue d'ensemble", () => {
  beforeEach(() => {
    get.mockImplementation(answer)
    space.organization.value = { id: 'org-1', display_name: 'Solution Exemple', description: 'Formations Linux et DevOps' }
    space.role.value = 'owner'
    space.canManage.value = true
    space.canTeach.value = true
  })

  it('names the organisation and the person’s role in it', async () => {
    const w = await mountPage()

    expect(w.get('h1').text()).toBe('Solution Exemple')
    expect(w.get('[data-testid="overview-role"]').text()).toBe('Votre rôle : Propriétaire')
    expect(w.text()).toContain('Formations Linux et DevOps')
  })

  it('gives a manager the figures of the whole organisation', async () => {
    expect(figures(await mountPage())).toEqual(['4 membres', '1 classe', '2 labs', '1 machine en marche'])
  })

  it('warns a manager of the coming erasures of former learners', async () => {
    const alert = (await mountPage()).get('[data-testid="overview-erasures"]')

    expect(alert.text()).toContain('Labinux effacera le compte de 2 anciens apprenants le 15/01/2027.')
    expect(alert.getComponent(RouterLinkStub).props('to')).toBe('/organizations/org-1/training-proofs')
  })

  it('lists the classes with whoever runs them and their state', async () => {
    const rows = (await mountPage()).findAll('[data-testid="overview-class"]').map(r => r.text())

    expect(rows[0]).toContain('Docker M2')
    expect(rows[0]).toContain('Sarah Benali')
    expect(rows[0]).toContain('du 01/01/2026 au 31/12/2099')
    expect(rows[0]).toContain('En cours')
    expect(rows[1]).toContain('Archivée')
  })

  it('says whom to contact, and which plan the organisation uses', async () => {
    const contact = (await mountPage()).get('[data-testid="overview-contact"]')

    expect(contact.text()).toContain('Claire Martin')
    expect(contact.text()).toContain('Propriétaire · claire@example.com')
    expect(contact.text()).toContain('Julien Moreau')
    expect(contact.text()).not.toContain('Sarah Benali')
    expect(contact.text()).toContain("L'organisation utilise le plan Formateur de Claire Martin.")
  })

  it("gives an instructor their own classes and no manager's warning", async () => {
    space.role.value = 'teacher'
    space.canManage.value = false
    const w = await mountPage()

    expect(w.find('[data-testid="overview-erasures"]').exists()).toBe(false)
    expect(w.get('[data-testid="overview-classes-title"]').text()).toBe('Vos classes')
    expect(w.findAll('[data-testid="overview-class"]')).toHaveLength(1)
    expect(figures(w)).toEqual(['1 classe où vous enseignez', '2 labs partagés', '4 membres'])
    expect(w.get('[data-testid="overview-contact"]').text()).toContain("Pour obtenir un accès, rejoindre une classe ou poser une question sur l'organisation, écrivez à l'un d'eux.")
  })

  // The role arrives with the space: the page must not decide what to read before.
  it('reads the figures of a manager whose role was not known yet when the page opened', async () => {
    space.canManage.value = false
    space.canTeach.value = false
    space.load.mockImplementationOnce(async () => { space.canManage.value = true; space.canTeach.value = true })

    expect(figures(await mountPage())).toEqual(['4 membres', '1 classe', '2 labs', '1 machine en marche'])
  })

  it('says so when the organisation cannot be read', async () => {
    space.organization.value = null
    const w = await mountPage()

    expect(w.get('[data-testid="overview-missing"]').text()).toContain('Labinux ne trouve pas cette organisation')
  })
})
