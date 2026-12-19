/**
 * Choisir les apprenants (board 457, Classes; decision 9): a group's learners
 * are chosen among its class's learners (ocf-core !885 answers 409 otherwise).
 * A learner may be in several groups of a class (user decision), so each box
 * makes one call: ticked adds the learner to this group, unticked takes them
 * out. Nothing else changes, and nothing loops over learners. The dialog
 * keeps the memberships it makes, so a box acts at once on what it just did.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const post = vi.fn()
const del = vi.fn()
vi.mock('axios', () => ({ default: { post: (...a: unknown[]) => post(...a), delete: (...a: unknown[]) => del(...a) } }))
const toastError = vi.fn()
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: (...a: unknown[]) => toastError(...a) }) }))

import ChooseLearnersDialog from '../../src/components/Organizations/ChooseLearnersDialog.vue'

const m = (id: string, user_id: string, role = 'member') => ({ id, user_id, role })
const CLASS = { id: 'b3', display_name: 'Linux B3', members: [m('c0', 'sarah', 'owner'), m('c1', 'ines'), m('c2', 'nathan'), m('c3', 'emma')] }
const GROUP_A = { id: 'b3a', display_name: 'Groupe A', parent_group_id: 'b3', members: [m('a1', 'ines')] }
const NAMES: Record<string, string> = { ines: 'Inès Robert', nathan: 'Nathan Faure', emma: 'Emma Petit', sarah: 'Sarah Benali' }

function mountDialog() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ChooseLearnersDialog, {
    props: { visible: true, group: GROUP_A as never, classGroup: CLASS as never, nameOf: (id: string) => NAMES[id] },
    global: { plugins: [i18n] },
    attachTo: document.body,
  })
}
const boxOf = (name: string) => ([...document.body.querySelectorAll('[data-testid="choose-row"]')]
  .find(r => r.textContent!.includes(name)) as HTMLElement).querySelector('input[type="checkbox"]') as HTMLInputElement
const toggle = async (name: string) => { boxOf(name).click(); await flushPromises() }

describe('choosing the learners of a group', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    post.mockResolvedValue({ data: { id: 'n1' } })
    del.mockResolvedValue({})
  })

  it("lists the class's learners, staff aside, ticked when they are in the group", () => {
    mountDialog()

    expect(document.body.querySelectorAll('[data-testid="choose-row"]')).toHaveLength(3)
    expect(boxOf('Inès Robert').checked).toBe(true)
    expect(boxOf('Nathan Faure').checked).toBe(false)
    expect(document.body.textContent).not.toContain('Sarah Benali')
  })

  it('adds a learner with one call when their box is ticked', async () => {
    const w = mountDialog()
    await toggle('Nathan Faure')

    expect(post).toHaveBeenCalledWith('/group-members', { group_id: 'b3a', user_id: 'nathan', role: 'member' })
    expect(del).not.toHaveBeenCalled()
    expect(w.emitted('changed')).toHaveLength(1)
  })

  it('takes a learner out with one call when their box is unticked', async () => {
    mountDialog()
    await toggle('Inès Robert')

    expect(del).toHaveBeenCalledWith('/group-members/a1')
    expect(post).not.toHaveBeenCalled()
  })

  it('takes out at once a learner just ticked, without waiting for the page to reload', async () => {
    mountDialog()
    await toggle('Nathan Faure')
    await toggle('Nathan Faure')

    expect(post).toHaveBeenCalledTimes(1)
    expect(del).toHaveBeenCalledWith('/group-members/n1')
    expect(boxOf('Nathan Faure').checked).toBe(false)
  })

  it('shows a refusal in the backend words and leaves the box as it was', async () => {
    post.mockRejectedValue({ response: { data: { error: { message: 'add this learner to the class before putting them in one of its groups' } } } })
    mountDialog()
    await toggle('Emma Petit')

    expect(toastError).toHaveBeenCalledWith('add this learner to the class before putting them in one of its groups')
    expect(boxOf('Emma Petit').checked).toBe(false)
  })
})
