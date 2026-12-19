/**
 * Apprenants du groupe (board 455, Group; decision 15): a group's settings say
 * how many of its class's learners it holds, and open "Choisir les apprenants"
 * over the class roster. An archived group takes no change.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import axios from 'axios'

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

import GroupLearnersSettings from '../../src/components/Class/GroupLearnersSettings.vue'

const person = (id: string, user_id: string, role: string) => ({ id, user_id, role, user: { id: user_id, email: `${user_id}@example.org`, display_name: user_id } })
const ROSTERS: Record<string, unknown[]> = {
  b3: [person('c0', 'sarah', 'owner'), person('c1', 'ines', 'member'), person('c2', 'nathan', 'member'), person('c3', 'emma', 'member')],
  b3a: [person('a0', 'sarah', 'owner'), person('a1', 'ines', 'member')],
}
const GROUP = { id: 'b3a', display_name: 'Groupe A', parent_group_id: 'b3', parent_group: { id: 'b3', display_name: 'Linux B3' } }

async function mountSection(group: object = GROUP) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(GroupLearnersSettings, { props: { group: group as never }, global: { plugins: [i18n] }, attachTo: document.body })
  await flushPromises()
  return w
}

describe("a group's learners, in its settings", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    vi.mocked(axios.get).mockImplementation(async (_url: string, config?: { params?: { group_id: string } }) =>
      ({ data: { data: structuredClone(ROSTERS[config!.params!.group_id]) } }))
  })

  it("says how many of the class's learners the group holds", async () => {
    const w = await mountSection()

    expect(w.text()).toContain('Le groupe compte 1 des 3 apprenants de Linux B3.')
  })

  it("opens the choice over the class's learners, the group's ticked", async () => {
    const w = await mountSection()
    await w.get('[data-test="group-choose-learners"]').trigger('click')
    await flushPromises()

    const boxes = [...document.body.querySelectorAll('[data-testid="choose-row"] input')] as HTMLInputElement[]
    expect(boxes.map(b => b.checked)).toEqual([true, false, false])
  })

  it('offers no choice once the group is archived', async () => {
    const w = await mountSection({ ...GROUP, archived_at: '2027-01-10T00:00:00Z' })

    expect(w.find('[data-test="group-choose-learners"]').exists()).toBe(false)
  })
})
