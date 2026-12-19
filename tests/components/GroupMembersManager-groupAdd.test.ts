/**
 * A group's Apprenants page (#457, decision 9): a group's learners come from
 * its class, so "Ajouter un membre" opens the same "Choisir les apprenants"
 * dialog as the Classes page, fed with the class roster, instead of a search
 * over every user. A class's own page keeps the search.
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
let ROSTERS: Record<string, unknown[]> = {}
const CLASS = { id: 'b3', display_name: 'Linux B3', organization_id: 'org-1' }
const GROUP = { id: 'b3a', display_name: 'Groupe A', organization_id: 'org-1', parent_group_id: 'b3', parent_group: CLASS }

async function mountPage(group: Record<string, unknown>) {
  setActivePinia(createPinia())
  const wrapper = mount(GroupMembersManager, {
    props: { groupId: group.id as string, group: group as never, canEditGroup: true, canNameOwner: true, isOwner: true, isPlatformAdmin: false, subgroups: [] },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { RouterLink: { template: '<a><slot /></a>' } },
    },
    attachTo: document.body,
  })
  await flushPromises()
  await wrapper.get('[data-test="add-member"]').trigger('click')
  await flushPromises()
  return wrapper
}
const rows = () => [...document.body.querySelectorAll('[data-testid="choose-row"]')] as HTMLElement[]

describe("adding learners on a group's page", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    ROSTERS = {
      b3: [person('c0', 'sarah', 'owner', 'Sarah Benali'), person('c1', 'ines', 'member', 'Inès Robert'), person('c2', 'nathan', 'member', 'Nathan Faure')],
      b3a: [person('a0', 'sarah', 'owner', 'Sarah Benali'), person('a1', 'ines', 'member', 'Inès Robert')],
    }
    vi.mocked(axios.get).mockImplementation(async (_url: string, config?: { params?: { group_id: string } }) =>
      ({ data: { data: structuredClone(ROSTERS[config!.params!.group_id]) } }))
  })

  it("offers the class's learners, those of the group ticked", async () => {
    await mountPage(GROUP)

    expect(rows().map(r => r.textContent!.trim())).toEqual(['Inès Robert', 'Nathan Faure'])
    expect(rows().map(r => r.querySelector('input')!.checked)).toEqual([true, false])
    expect(document.body.querySelector('.user-search-input, [data-testid="user-search"]')).toBeNull()
  })

  it('shows the learners chosen once the dialog is closed, and counts them', async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: { id: 'a2' } })
    const w = await mountPage(GROUP)
    rows()[1].querySelector('input')!.click()
    await flushPromises()
    ROSTERS.b3a = [...ROSTERS.b3a, person('a2', 'nathan', 'member', 'Nathan Faure')]
    ;(document.body.querySelector('.labinux-btn.is-primary') as HTMLElement).click()
    await flushPromises()

    expect(w.findAll('[data-testid="member-row"]').map(r => r.find('.ocf-member-row__name').text())).toContain('Nathan Faure')
    expect(w.emitted('member-count-changed')).toEqual([[1]])
  })

  it("keeps the search over users on a class's own page", async () => {
    await mountPage(CLASS)

    expect(rows()).toHaveLength(0)
  })
})
