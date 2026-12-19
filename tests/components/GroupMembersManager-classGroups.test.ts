/**
 * A class's Apprenants page (#457, decision 9): a learner may be in several
 * groups of the class, and every group learner is a class learner (ocf-core
 * !885). The page lists each person once, from the class roster alone, with
 * their groups as badges; the groups' own owner memberships make no badge.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import axios from 'axios'

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }))
vi.mock('../../src/services/core/error', () => ({ handleStoreError: (_: unknown, key: string) => key }))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userId: 'sarah', isAdmin: false, isLoggedIn: true }) }))

import GroupMembersManager from '../../src/components/Groups/GroupMembersManager.vue'

const person = (id: string, user_id: string, role: string, name: string) =>
  ({ id, user_id, role, user: { id: user_id, email: `${user_id}@example.org`, display_name: name } })
const CLASS_ROSTER = [person('c0', 'sarah', 'owner', 'Sarah Benali'), person('c1', 'ines', 'member', 'Inès Robert'), person('c2', 'nathan', 'member', 'Nathan Faure')]
const GROUP_A = { id: 'b3a', display_name: 'Groupe A', members: [{ id: 'a0', user_id: 'sarah', role: 'owner' }, { id: 'a1', user_id: 'ines', role: 'member' }] }
const GROUP_B = { id: 'b3b', display_name: 'Groupe B', members: [{ id: 'b0', user_id: 'sarah', role: 'owner' }, { id: 'b1', user_id: 'ines', role: 'member' }] }

async function mountClassPage() {
  setActivePinia(createPinia())
  vi.mocked(axios.get).mockResolvedValue({ data: { data: CLASS_ROSTER } })
  const wrapper = mount(GroupMembersManager, {
    props: {
      groupId: 'b3',
      group: { id: 'b3', display_name: 'Linux B3', organization_id: 'org-1', owner_user_id: 'sarah' } as never,
      canEditGroup: false, canNameOwner: false, isOwner: false, isPlatformAdmin: false,
      subgroups: [GROUP_A, GROUP_B] as never,
    },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { RouterLink: { template: '<a><slot /></a>' } },
    },
  })
  await flushPromises()
  return wrapper
}
const rowOf = (w: Awaited<ReturnType<typeof mountClassPage>>, name: string) =>
  w.findAll('[data-testid="member-row"]').find(r => r.text().includes(name))!

describe("the class's Apprenants page", () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists each person once, from the class roster alone', async () => {
    const w = await mountClassPage()

    expect(w.findAll('[data-testid="member-row"]')).toHaveLength(3)
    expect(axios.get).toHaveBeenCalledTimes(1)
  })

  it("shows a learner's groups as badges on their row, and none for the staff", async () => {
    const w = await mountClassPage()

    expect(rowOf(w, 'Inès Robert').findAll('[data-testid="member-group"]').map(b => b.text())).toEqual(['Groupe A', 'Groupe B'])
    expect(rowOf(w, 'Nathan Faure').findAll('[data-testid="member-group"]')).toHaveLength(0)
    expect(rowOf(w, 'Sarah Benali').findAll('[data-testid="member-group"]')).toHaveLength(0)
  })

  it('marks each group badge with the same lucide icon, in a box of its own', async () => {
    const w = await mountClassPage()
    const badge = rowOf(w, 'Inès Robert').get('[data-testid="member-group"]')

    expect(badge.find('i').exists()).toBe(false)
    expect(badge.find('.labinux-member-group-icon svg').exists()).toBe(true)
  })

  it('heads the staff "Encadrement"', async () => {
    const w = await mountClassPage()

    expect(w.find('[data-testid="members-group-trainers"]').text()).toContain('Encadrement')
    expect(w.text()).not.toContain('Formateurs')
  })
})
