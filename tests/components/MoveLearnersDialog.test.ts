/**
 * Déplacer des apprenants (board 457, Classes; decision 9): a group's learners
 * are chosen among its class's learners (ocf-core !885 answers 409 otherwise).
 * Each click moves one learner: into this group, out of the group they were
 * in. There is no bulk route, so nothing loops over learners.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const post = vi.fn()
const del = vi.fn()
vi.mock('axios', () => ({ default: { post: (...a: unknown[]) => post(...a), delete: (...a: unknown[]) => del(...a) } }))
const toastError = vi.fn()
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: (...a: unknown[]) => toastError(...a) }) }))

import MoveLearnersDialog from '../../src/components/Organizations/MoveLearnersDialog.vue'

const m = (id: string, user_id: string, role = 'member') => ({ id, user_id, role })
const CLASS = { id: 'b3', display_name: 'Linux B3', members: [m('c0', 'sarah', 'owner'), m('c1', 'ines'), m('c2', 'nathan'), m('c3', 'emma')] }
const GROUP_A = { id: 'b3a', display_name: 'Groupe A', parent_group_id: 'b3', members: [m('a1', 'ines')] }
const GROUP_B = { id: 'b3b', display_name: 'Groupe B', parent_group_id: 'b3', members: [m('b1', 'nathan')] }
const NAMES: Record<string, string> = { ines: 'Inès Robert', nathan: 'Nathan Faure', emma: 'Emma Petit', sarah: 'Sarah Benali' }

function mountDialog() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(MoveLearnersDialog, {
    props: { visible: true, group: GROUP_A as never, classGroup: CLASS as never, siblings: [GROUP_A, GROUP_B] as never, nameOf: (id: string) => NAMES[id] },
    global: { plugins: [i18n] },
    attachTo: document.body,
  })
}
const rowOf = (name: string) => [...document.body.querySelectorAll('[data-testid="move-row"]')].find(r => r.textContent!.includes(name)) as HTMLElement

describe('moving learners into a group', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    post.mockResolvedValue({})
    del.mockResolvedValue({})
  })

  it("lists the class's learners, staff aside, with the group each one is in", () => {
    mountDialog()
    const rows = [...document.body.querySelectorAll('[data-testid="move-row"]')].map(r => r.textContent)

    expect(rows).toHaveLength(3)
    expect(rowOf('Nathan Faure').textContent).toContain('Groupe B')
    expect(rowOf('Emma Petit').textContent).toContain('Aucun groupe')
    expect(document.body.textContent).not.toContain('Sarah Benali')
    // A move takes the learner out of their other group; ocf-core sets no "one group" rule.
    expect(document.body.textContent).toContain('Un apprenant que vous déplacez ici quitte son autre groupe.')
  })

  it('moves a learner from another group into this one', async () => {
    const w = mountDialog()
    ;(rowOf('Nathan Faure').querySelector('button') as HTMLButtonElement).click()
    await flushPromises()

    expect(post).toHaveBeenCalledWith('/group-members', { group_id: 'b3a', user_id: 'nathan', role: 'member' })
    expect(del).toHaveBeenCalledWith('/group-members/b1')
    expect(w.emitted('changed')).toHaveLength(1)
  })

  it('puts a learner without a group into this one, and takes one out of it', async () => {
    mountDialog()
    ;(rowOf('Emma Petit').querySelector('button') as HTMLButtonElement).click()
    await flushPromises()
    expect(post).toHaveBeenCalledWith('/group-members', { group_id: 'b3a', user_id: 'emma', role: 'member' })
    expect(del).not.toHaveBeenCalled()

    ;(rowOf('Inès Robert').querySelector('button') as HTMLButtonElement).click()
    await flushPromises()
    expect(del).toHaveBeenCalledWith('/group-members/a1')
  })

  it('shows a refusal in the backend words', async () => {
    post.mockRejectedValue({ response: { data: { error: { message: 'add this learner to the class before putting them in one of its groups' } } } })
    mountDialog()
    ;(rowOf('Emma Petit').querySelector('button') as HTMLButtonElement).click()
    await flushPromises()

    expect(toastError).toHaveBeenCalledWith('add this learner to the class before putting them in one of its groups')
  })
})
