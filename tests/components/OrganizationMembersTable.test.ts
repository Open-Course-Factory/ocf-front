/**
 * The current members of an organisation (board 457, Members): name and
 * address, role, classes, date joined. A person only gets actions on the
 * members whose role theirs outranks, as ocf-core's member hooks require;
 * everything else used to end in a 403 (decision 4).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const patch = vi.fn()
const del = vi.fn()
vi.mock('axios', () => ({ default: { patch: (...a: unknown[]) => patch(...a), delete: (...a: unknown[]) => del(...a) } }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userId: 'me' }) }))
vi.mock('../../src/stores/permissions', () => ({ usePermissionsStore: () => ({ refreshEntitlements: vi.fn() }) }))

import OrganizationMembersTable from '../../src/components/Organizations/OrganizationMembersTable.vue'

const person = (id: string, name: string, role: string) =>
  ({ id: `m-${id}`, user_id: id, role, joined_at: '2025-09-02T10:00:00Z', user: { display_name: name, email: `${id}@example.com` } })

const MEMBERS = [
  person('claire', 'Claire Martin', 'owner'),
  person('julien', 'Julien Moreau', 'manager'),
  person('sarah', 'Sarah Benali', 'teacher'),
  person('emma', 'Emma Petit', 'member'),
]

function mountTable(actor: { canManage: boolean, isOwner: boolean, role: string | null }, members = MEMBERS) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(OrganizationMembersTable, {
    props: { members, actor, organizationName: 'Solution Exemple', classesOf: (id: string) => id === 'emma' ? [{ id: 'c1', name: 'docker-m2', display_name: 'Docker M2' }] : [] },
    global: { plugins: [i18n] },
    attachTo: document.body,
  })
}

const rowOf = (w: ReturnType<typeof mountTable>, name: string) =>
  w.findAll('[data-testid="member-row"]').find(r => r.text().includes(name))!

describe('the members table', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    patch.mockResolvedValue({})
    del.mockResolvedValue({})
  })

  it('shows each member with their role, their classes and the day they joined', () => {
    const row = rowOf(mountTable({ canManage: false, isOwner: false, role: 'member' }), 'Emma Petit')

    expect(row.text()).toContain('emma@example.com')
    expect(row.text()).toContain('Membre')
    expect(row.text()).toContain('Docker M2')
    expect(row.text()).toContain('02/09/2025')
  })

  it('gives a manager actions on instructors and members only', () => {
    const w = mountTable({ canManage: true, isOwner: false, role: 'manager' })

    for (const name of ['Claire Martin', 'Julien Moreau']) {
      expect(rowOf(w, name).find('select').exists()).toBe(false)
      expect(rowOf(w, name).find('[data-testid="member-remove"]').exists()).toBe(false)
    }
    for (const name of ['Sarah Benali', 'Emma Petit']) {
      expect(rowOf(w, name).find('[data-testid="member-remove"]').exists()).toBe(true)
    }
    const options = rowOf(w, 'Emma Petit').findAll('select option').map(o => o.text())
    expect(options).toEqual(['Membre', 'Intervenant'])
  })

  it('lets the owner act on everyone but themself, up to manager', () => {
    const w = mountTable({ canManage: true, isOwner: true, role: 'owner' })

    expect(rowOf(w, 'Claire Martin').find('select').exists()).toBe(false)
    expect(rowOf(w, 'Julien Moreau').findAll('select option').map(o => o.text())).toEqual(['Membre', 'Intervenant', 'Responsable'])
  })

  it('gives an instructor no action at all', () => {
    const w = mountTable({ canManage: false, isOwner: false, role: 'teacher' })

    expect(w.find('select').exists()).toBe(false)
    expect(w.find('[data-testid="member-remove"]').exists()).toBe(false)
  })

  it('changes a role through PATCH /organization-members/:id', async () => {
    const w = mountTable({ canManage: true, isOwner: false, role: 'manager' })

    await rowOf(w, 'Emma Petit').get('select').setValue('teacher')
    await flushPromises()

    expect(patch).toHaveBeenCalledWith('/organization-members/m-emma', { role: 'teacher' })
  })

  it('asks before removing someone, then removes them and says the list changed', async () => {
    const w = mountTable({ canManage: true, isOwner: false, role: 'manager' })

    await rowOf(w, 'Emma Petit').get('[data-testid="member-remove"]').trigger('click')
    const dialog = document.body.querySelector('[role="alertdialog"]')!
    expect(dialog.textContent).toContain('Retirer Emma Petit ?')
    expect(dialog.textContent).toContain("Cette personne n'aura plus accès aux classes ni aux labs de Solution Exemple.")
    ;(document.body.querySelector('[data-testid="member-remove-confirm"]') as HTMLButtonElement).click()
    await flushPromises()

    expect(del).toHaveBeenCalledWith('/organization-members/m-emma')
    expect(w.emitted('changed')).toHaveLength(1)
    w.unmount()
  })

  it('finds a member by name or address', async () => {
    const w = mountTable({ canManage: false, isOwner: false, role: 'member' })

    await w.get('input[type="search"]').setValue('sarah@')

    expect(w.findAll('[data-testid="member-row"]').map(r => r.find('strong').text())).toEqual(['Sarah Benali'])
  })

  it('shows the members a page at a time', async () => {
    const many = Array.from({ length: 12 }, (_, i) => person(`p${i}`, `Personne ${i}`, 'member'))
    const w = mountTable({ canManage: false, isOwner: false, role: 'member' }, many)

    expect(w.findAll('[data-testid="member-row"]')).toHaveLength(10)
    expect(w.get('[data-testid="members-shown"]').text()).toContain('10 membres affichés sur 12')
    await w.get('[data-testid="members-more"]').trigger('click')
    expect(w.findAll('[data-testid="member-row"]')).toHaveLength(12)
    expect(w.find('[data-testid="members-more"]').exists()).toBe(false)
  })
})
