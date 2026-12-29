/**
 * Ajouter un membre (board 457, Members "add"): find the account by its
 * address, pick a role the person may give, add. A pick made before the dialog
 * was cancelled is never added.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const post = vi.fn()
vi.mock('axios', () => ({ default: { post: (...a: unknown[]) => post(...a) } }))
const searchUsers = vi.fn()
vi.mock('../../src/services/domain/user', () => ({ userService: { searchUsers: (q: string) => searchUsers(q) } }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

import AddMemberDialog from '../../src/components/Organizations/AddMemberDialog.vue'

const alice = { id: 'alice-id', name: 'alice', display_name: 'Alice', email: 'alice@example.com' }
// An admin's substring search can return an account with no email.
const bob = { id: 'bob-id', name: 'bob', display_name: 'Bob' }

function mountDialog(actor = { isOwner: false, role: 'manager' }) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(AddMemberDialog, { props: { visible: true, organizationId: 'org-1', actor }, global: { plugins: [i18n] }, attachTo: document.body })
}
const inDialog = (selector: string) => document.body.querySelector(selector) as HTMLElement

async function type(query: string) {
  const input = inDialog('.user-search-container input') as HTMLInputElement
  input.dispatchEvent(new Event('focus'))
  input.value = query
  input.dispatchEvent(new Event('input'))
  await vi.advanceTimersByTimeAsync(1000)
  await flushPromises()
}

describe('the add member dialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    post.mockResolvedValue({})
    searchUsers.mockImplementation(async (q: string) => (q.startsWith('al') ? [alice] : q.startsWith('bo') ? [bob] : []))
  })
  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('offers a manager the roles below theirs', () => {
    mountDialog()
    const roles = [...document.body.querySelectorAll('#add-member-role option')].map(o => o.textContent)

    expect(roles).toEqual(['Membre', 'Intervenant'])
  })

  it('adds the account picked, with the role chosen, then says the list changed', async () => {
    const w = mountDialog({ isOwner: true, role: 'owner' })
    await type('ali')
    inDialog('.search-result').click()
    await flushPromises()
    const role = inDialog('#add-member-role') as HTMLSelectElement
    role.value = 'teacher'
    role.dispatchEvent(new Event('change'))
    inDialog('[data-testid="add-member-confirm"]').click()
    await flushPromises()

    expect(post).toHaveBeenCalledWith('/organization-members', { organization_id: 'org-1', user_email: 'alice@example.com', user_id: 'alice-id', role: 'teacher' })
    expect(w.emitted('added')).toHaveLength(1)
  })

  async function pickAndAdd(query: string) {
    mountDialog()
    await type(query)
    inDialog('.search-result').click()
    await flushPromises()
    inDialog('[data-testid="add-member-confirm"]').click()
    await flushPromises()
    return inDialog('[role="alert"]')?.textContent
  }

  it('adds an account with no email by its id', async () => {
    await pickAndAdd('bo')

    expect(post).toHaveBeenCalledWith('/organization-members', { organization_id: 'org-1', user_id: 'bob-id', role: 'member' })
  })

  it('says no user was found when the server knows no account with that email', async () => {
    post.mockRejectedValue({ isAxiosError: true, response: { status: 400, data: { error: { code: 'ENT004', message: 'Validation failed', details: { field: 'user_email', reason: 'no account has this email' } } } } })

    expect(await pickAndAdd('ali')).toBe('Aucun utilisateur trouvé')
  })

  it('shows the server\'s refusal as written', async () => {
    post.mockRejectedValue({ isAxiosError: true, response: { status: 403, data: { error: { code: 'ENT006', message: 'Add this person by their email address.' } } } })

    expect(await pickAndAdd('ali')).toBe('Add this person by their email address.')
  })

  it('does not add a user picked before the dialog was cancelled', async () => {
    const w = mountDialog()
    await type('ali')
    inDialog('.search-result').click()
    await w.setProps({ visible: false })
    await w.setProps({ visible: true })
    await flushPromises()

    expect((inDialog('[data-testid="add-member-confirm"]') as HTMLButtonElement).disabled).toBe(true)
  })
})
