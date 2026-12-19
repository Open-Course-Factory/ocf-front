import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

// ---- Mocks (must be before component imports) ----

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() }
    }
  }
}))

// Mock the admin users service used by the component
const mockFetchAll = vi.fn()
const mockSendPasswordResetEmail = vi.fn()
const mockGrantAdminRole = vi.fn()
const mockRevokeAdminRole = vi.fn()
const mockSetForbidden = vi.fn()
const mockCreateUser = vi.fn()
const mockVerifyEmail = vi.fn()
const mockSetPassword = vi.fn()
const mockDeleteUser = vi.fn()
const mockUpdateGroupMemberRole = vi.fn()
vi.mock('../../src/services/admin/usersService', () => ({
  adminUsersService: {
    fetchAll: (...args: any[]) => mockFetchAll(...args),
    sendPasswordResetEmail: (...args: any[]) => mockSendPasswordResetEmail(...args),
    grantAdminRole: (...args: any[]) => mockGrantAdminRole(...args),
    revokeAdminRole: (...args: any[]) => mockRevokeAdminRole(...args),
    setForbidden: (...args: any[]) => mockSetForbidden(...args),
    createUser: (...args: any[]) => mockCreateUser(...args),
    setPassword: (...args: any[]) => mockSetPassword(...args),
    verifyEmail: (...args: any[]) => mockVerifyEmail(...args),
    deleteUser: (...args: any[]) => mockDeleteUser(...args),
    updateGroupMemberRole: (...args: any[]) => mockUpdateGroupMemberRole(...args)
  }
}))

// Mock the organization service's member-role update used by the org chip select
const mockUpdateMemberRole = vi.fn()
vi.mock('../../src/services/domain/organization', () => ({
  organizationService: {
    updateMemberRole: (...args: any[]) => mockUpdateMemberRole(...args)
  }
}))

// Mock vue-router (the page uses useRouter().push to navigate after start)
const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push: mockRouterPush }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))

// Mock currentUser store so we can fix the admin's own ID for the
// "no self-impersonation" rule
vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({
    userId: 'admin-id',
    userName: 'admin',
    userDisplayName: 'Admin',
    userEmail: 'admin@example.com',
    userRoles: ['Administrator']
  })
}))

// Decision 7: every account action ends on a message.
const mockShowSuccess = vi.fn()
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showSuccess: mockShowSuccess, showError: vi.fn(), showConfirm: vi.fn() })
}))

import AdminUsers from '../../src/components/Pages/Admin/AdminUsers.vue'
import { useImpersonationStore } from '../../src/stores/impersonation'
import type { AdminUserListing } from '../../src/services/admin/usersService'

function createTestI18n() {
  return createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false
  })
}

function makeUser(overrides: Partial<AdminUserListing> = {}): AdminUserListing {
  return {
    id: 'u1',
    username: 'alice',
    display_name: 'Alice Smith',
    email: 'alice@example.com',
    is_active: true,
    is_admin: false,
    email_verified: true,
    created_at: '2026-01-01T00:00:00Z',
    organizations: [],
    groups: [],
    ...overrides
  }
}

// Attached to the document: the modals' submit buttons sit in BaseModal's
// footer and reach their <form> through the form attribute, which resolves
// by id in the document only.
const mountedWrappers: Array<{ unmount: () => void }> = []

function mountAdminUsers() {
  const i18n = createTestI18n()
  setActivePinia(createPinia())

  const wrapper = mount(AdminUsers, {
    attachTo: document.body,
    global: {
      plugins: [i18n],
      stubs: {
        'router-link': {
          template: '<a class="router-link-stub"><slot /></a>',
          props: ['to']
        }
      }
    }
  })
  mountedWrappers.push(wrapper)
  return wrapper
}

// Every account action lives in its row's menu (decision 5), which renders its
// items only while open: open every closed menu in scope, then look up the item.
async function openMenus(scope: { findAll: ReturnType<typeof mountAdminUsers>['findAll'] }) {
  for (const menu of scope.findAll('.ocf-dropdown')) {
    if (!menu.find('.ocf-dropdown-menu').exists()) await menu.find('[data-testid="user-row-menu"]').trigger('click')
  }
}

async function findActionButton(wrapper: ReturnType<typeof mountAdminUsers>, text: string) {
  await openMenus(wrapper)
  return wrapper.findAll('[role="menuitem"]').find((b) => b.text().trim() === text)
}

const menuLabels = (row: { findAll: ReturnType<typeof mountAdminUsers>['findAll'] }) =>
  row.findAll('[role="menuitem"]').map((item) => item.text().trim())

const confirmAction = (wrapper: ReturnType<typeof mountAdminUsers>) => wrapper.find('[data-testid="user-action-confirm"]')

describe('AdminUsers', () => {
  // Stub window.location so confirmImpersonate can safely assign to .href
  // without actually navigating in the JSDOM test environment.
  const originalLocation = window.location

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockFetchAll.mockReset()
    // @ts-ignore — JSDOM allows replacing location after delete
    delete (window as any).location
    // @ts-ignore
    ;(window as any).location = { href: '' }
  })

  afterEach(() => {
    mountedWrappers.splice(0).forEach((w) => w.unmount())
    // @ts-ignore
    ;(window as any).location = originalLocation
  })

  it('renders empty state when no users', async () => {
    mockFetchAll.mockResolvedValueOnce([])
    const wrapper = mountAdminUsers()
    await flushPromises()

    expect(wrapper.find('.labinux-table-state').exists()).toBe(true)
    expect(wrapper.text()).toContain('No user to show.')
  })

  it('marks a platform administrator with a pill, and only them', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({ id: 'u1', username: 'alice', display_name: 'Alice', is_admin: true }),
      makeUser({ id: 'u2', username: 'bob', display_name: 'Bob', email: 'bob@example.com', is_admin: false })
    ])
    const wrapper = mountAdminUsers()
    await flushPromises()

    const rows = wrapper.findAll('tbody tr')
    const alice = rows.find(row => row.text().includes('Alice'))!
    const bob = rows.find(row => row.text().includes('Bob'))!
    expect(alice.find('[data-testid="user-admin"]').text()).toBe('Administrator')
    expect(bob.find('[data-testid="user-admin"]').exists()).toBe(false)
    // Every user is a member: no "Member" badge (#460, board Users).
    expect(bob.text()).not.toContain('Member')
  })

  it('says when an address is not verified, and which row is yours', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({ id: 'admin-id', username: 'admin', display_name: 'Admin' }),
      makeUser({ id: 'u2', username: 'bob', display_name: 'Bob', email_verified: false })
    ])
    const wrapper = mountAdminUsers()
    await flushPromises()

    const [admin, bob] = wrapper.findAll('tbody tr')
    expect(admin.text()).toContain('You')
    expect(admin.text()).not.toContain('Address not verified')
    expect(bob.text()).toContain('Address not verified')
  })

  // Decision 6: the roles read as words; they change in the "Edit the roles" dialog.
  it('lists each organization and each class with the role in words', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({
        id: 'u1',
        organizations: [{ id: 'o1', name: 'Acme', role: 'teacher', member_id: 'om1' }],
        groups: [{ id: 'g1', name: 'DevOps', role: 'manager', member_id: 'gm1' }]
      })
    ])
    const wrapper = mountAdminUsers()
    await flushPromises()

    const row = wrapper.find('tbody tr')
    expect(row.text()).toContain('Acme, Instructor')
    expect(row.text()).toContain('DevOps, Manager')
    expect(row.find('select').exists()).toBe(false)
  })

  // ocf-core#704: the organisation's name, never its slug.
  it('names each organization, and a personal space as such', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({
        id: 'u1',
        organizations: [
          { id: 'o1', name: 'acme-corp', display_name: 'Acme Corp', organization_type: 'team', role: 'member', member_id: 'om1' },
          { id: 'o2', name: 'personal_u1', display_name: 'Alice - Personal Organization', organization_type: 'personal', role: 'owner', member_id: 'om2' }
        ]
      })
    ])
    const wrapper = mountAdminUsers()
    await flushPromises()

    const row = wrapper.find('tbody tr').text()
    expect(row).toContain('Acme Corp, ')
    expect(row).toContain('Personal space, ')
    expect(row).not.toContain('personal_u1')
    expect(row).not.toContain('acme-corp')
  })

  // Decision 8: one page at a time, with the lists' footer.
  it('shows the accounts fifty at a time and counts them', async () => {
    mockFetchAll.mockResolvedValueOnce(Array.from({ length: 60 }, (_, i) => makeUser({ id: `u${i}`, username: `user${i}` })))
    const wrapper = mountAdminUsers()
    await flushPromises()

    expect(wrapper.findAll('tbody tr')).toHaveLength(50)
    expect(wrapper.find('.labinux-entity-table-count').text()).toBe('60 accounts')
    expect(wrapper.find('[data-testid="users-pagination"]').text()).toContain('Accounts 1 to 50 of 60')
  })

  it('sortable by display_name column', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({ id: 'u1', username: 'alice', display_name: 'Alice', email: 'a@x.com' }),
      makeUser({ id: 'u2', username: 'bob', display_name: 'Bob', email: 'b@x.com' }),
      makeUser({ id: 'u3', username: 'carol', display_name: 'Carol', email: 'c@x.com' })
    ])
    const wrapper = mountAdminUsers()
    await flushPromises()

    // The first click on the display_name header sorts ascending (Alice, Bob, Carol)
    const header = wrapper.find('th[data-sort="display_name"]')
    expect(header.exists()).toBe(true)
    await header.trigger('click')
    await nextTick()
    let rows = wrapper.findAll('tbody tr')
    expect(rows[0].text()).toContain('Alice')
    expect(rows[2].text()).toContain('Carol')

    // The second click toggles to descending
    await header.trigger('click')
    await nextTick()

    rows = wrapper.findAll('tbody tr')
    expect(rows[0].text()).toContain('Carol')
    expect(rows[2].text()).toContain('Alice')
  })

  it('search filter narrows list', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({ id: 'u1', username: 'alice', display_name: 'Alice', email: 'a@x.com' }),
      makeUser({ id: 'u2', username: 'bob', display_name: 'Bob', email: 'b@x.com' }),
      makeUser({ id: 'u3', username: 'carol', display_name: 'Carol', email: 'c@x.com' })
    ])
    const wrapper = mountAdminUsers()
    await flushPromises()

    const search = wrapper.find('input[type="search"]')
    expect(search.exists()).toBe(true)
    await search.setValue('alice')
    await nextTick()

    const rows = wrapper.findAll('tbody tr')
    expect(rows.length).toBe(1)
    expect(rows[0].text()).toContain('Alice')
  })

  // Decision 5: "Act on their behalf" leads the menu.
  it('puts "Act on their behalf" first in a row\'s menu, then the account actions', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob', email_verified: false })])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await openMenus(wrapper)
    expect(menuLabels(wrapper)).toEqual([
      'Act on their behalf',
      'Mark the address as verified',
      'Send a password link',
      'Set the password',
      'Assign a plan',
      'Edit the roles',
      'Give the administrator role',
      'Block the account',
      'Delete the account'
    ])
  })

  it('leaves out of your own row what you cannot do to yourself', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'admin-id', username: 'admin', display_name: 'Admin' })])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await openMenus(wrapper)
    expect(menuLabels(wrapper)).toEqual(['Send a password link', 'Set the password', 'Assign a plan', 'Edit the roles'])
  })

  it('cannot act on someone\'s behalf while already doing so', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob' })])
    const wrapper = mountAdminUsers()
    useImpersonationStore().targetUserId = 'someone-else'
    await flushPromises()

    const item = await findActionButton(wrapper, 'Act on their behalf')
    expect((item!.element as HTMLButtonElement).disabled).toBe(true)
  })

  async function openImpersonation(wrapper: ReturnType<typeof mountAdminUsers>) {
    await (await findActionButton(wrapper, 'Act on their behalf'))!.trigger('click')
    await nextTick()
  }

  it('asks before acting on someone\'s behalf, and names them', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u1', username: 'alice', display_name: 'Alice' })])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await openImpersonation(wrapper)

    expect(wrapper.find('.base-modal-title').text()).toBe('Act on behalf of Alice?')
    expect(wrapper.find('[data-testid="user-impersonate-confirm"]').text()).toBe('Act on their behalf')
  })

  it('starts acting on the row user\'s behalf, then reloads the whole app', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u1', username: 'alice', display_name: 'Alice' })])
    const wrapper = mountAdminUsers()
    await flushPromises()
    const startSpy = vi.spyOn(useImpersonationStore(), 'start').mockResolvedValue({
      id: 'u1', username: 'alice', display_name: 'Alice', email: 'alice@example.com'
    })

    await openImpersonation(wrapper)
    await wrapper.find('[data-testid="user-impersonate-confirm"]').trigger('click')
    await flushPromises()

    expect(startSpy).toHaveBeenCalledWith('u1')
    // Hard reload required so all Pinia stores re-initialize as the
    // impersonated user — SPA navigation would keep admin's stale state.
    expect(window.location.href).toBe('/')
  })

  it('does not reload when acting on someone\'s behalf fails', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u1', username: 'alice', display_name: 'Alice' })])
    const wrapper = mountAdminUsers()
    await flushPromises()
    vi.spyOn(useImpersonationStore(), 'start').mockRejectedValue(new Error('nope'))

    await openImpersonation(wrapper)
    await wrapper.find('[data-testid="user-impersonate-confirm"]').trigger('click')
    await flushPromises()

    expect(window.location.href).toBe('')
  })

  it('cancelling closes the question without starting', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u1', username: 'alice', display_name: 'Alice' })])
    const wrapper = mountAdminUsers()
    await flushPromises()
    const startSpy = vi.spyOn(useImpersonationStore(), 'start')

    await openImpersonation(wrapper)
    await wrapper.find('[data-testid="user-impersonate-cancel"]').trigger('click')
    await nextTick()

    expect(wrapper.find('.base-modal-overlay').exists()).toBe(false)
    expect(startSpy).not.toHaveBeenCalled()
  })

  // --- Reset password / admin role / block account actions ---------------

  it('sends a password link after asking, then says it left', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob' })])
    mockSendPasswordResetEmail.mockResolvedValueOnce(undefined)
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Send a password link'))!.trigger('click')
    await nextTick()
    // Decision 7: the button names its action.
    expect(confirmAction(wrapper).text()).toBe('Send the link')

    await confirmAction(wrapper).trigger('click')
    await flushPromises()

    expect(mockSendPasswordResetEmail).toHaveBeenCalledWith('u2')
    expect(mockShowSuccess).toHaveBeenCalledWith('Labinux sent the link to Bob.')
  })

  // --- Set password directly (no email) -----------------------------------

  it('opens the set-password modal from the row action, with masked fields', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob' })])
    const wrapper = mountAdminUsers()
    await flushPromises()

    const btn = (await findActionButton(wrapper, 'Set the password'))
    expect(btn?.exists()).toBe(true)
    await btn!.trigger('click')
    await nextTick()

    expect(wrapper.find('.base-modal-overlay').exists()).toBe(true)
    expect(wrapper.find('#sp-password').attributes('type')).toBe('password')
    expect(wrapper.find('#sp-password-confirm').attributes('type')).toBe('password')
  })

  it('submitting the set-password form calls adminUsersService.setPassword with no email sent', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob' })])
    mockSetPassword.mockResolvedValueOnce(undefined)
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Set the password'))!.trigger('click')
    await nextTick()

    await wrapper.find('#sp-password').setValue('Correct-horse-2026')
    await wrapper.find('#sp-password-confirm').setValue('Correct-horse-2026')
    await wrapper.find('.base-modal-overlay button.btn-primary').trigger('click')
    await flushPromises()

    expect(mockSetPassword).toHaveBeenCalledWith('u2', 'Correct-horse-2026')
    expect(mockSendPasswordResetEmail).not.toHaveBeenCalled()
    expect(wrapper.find('.base-modal-overlay').exists()).toBe(false)
  })

  it('refuses to submit the set-password form when confirmation does not match', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob' })])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Set the password'))!.trigger('click')
    await nextTick()

    await wrapper.find('#sp-password').setValue('Correct-horse-2026')
    await wrapper.find('#sp-password-confirm').setValue('something-else')
    await nextTick()

    expect(wrapper.text()).toContain('Passwords do not match')
    const submitBtn = wrapper.find('.base-modal-overlay button.btn-primary')
    expect((submitBtn.element as HTMLButtonElement).disabled).toBe(true)

    await submitBtn.trigger('click')
    await flushPromises()

    expect(mockSetPassword).not.toHaveBeenCalled()
  })

  it('gives the administrator role, says so, then offers to remove it', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob', is_admin: false })])
    mockGrantAdminRole.mockResolvedValueOnce(undefined)
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Give the administrator role'))!.trigger('click')
    await nextTick()
    expect(confirmAction(wrapper).text()).toBe('Give the role')
    await confirmAction(wrapper).trigger('click')
    await flushPromises()

    expect(mockGrantAdminRole).toHaveBeenCalledWith('u2')
    expect(mockShowSuccess).toHaveBeenCalledWith('Bob now has the administrator role.')
    expect(await findActionButton(wrapper, 'Remove the administrator role')).toBeDefined()
  })

  it('blocks the account after asking with a red button, says so, then offers to unblock it', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob', is_active: true })])
    mockSetForbidden.mockResolvedValueOnce(undefined)
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Block the account'))!.trigger('click')
    await nextTick()
    expect(wrapper.find('.base-modal-title').text()).toBe('Block Bob\'s account?')
    expect(confirmAction(wrapper).text()).toBe('Block the account')
    expect(confirmAction(wrapper).classes()).toContain('is-danger')
    await confirmAction(wrapper).trigger('click')
    await flushPromises()

    expect(mockSetForbidden).toHaveBeenCalledWith('u2', true)
    expect(mockShowSuccess).toHaveBeenCalledWith('Bob\'s account is blocked.')
    expect(wrapper.find('tbody tr').text()).toContain('Blocked')
    expect(await findActionButton(wrapper, 'Unblock the account')).toBeDefined()
  })

  // --- Action-confirm popup consistency ------------------------------------
  // Only the actions that take something away get a red button.

  it('shows a red confirm button for revoking admin, but not for granting it or sending a link', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({ id: 'u2', username: 'bob', display_name: 'Bob', is_admin: true }),
      makeUser({ id: 'u3', username: 'carol', display_name: 'Carol', is_admin: false })
    ])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Remove the administrator role'))!.trigger('click')
    await nextTick()
    expect(confirmAction(wrapper).classes()).toContain('is-danger')
    await wrapper.find('[data-testid="user-action-cancel"]').trigger('click')
    await nextTick()

    await (await findActionButton(wrapper, 'Give the administrator role'))!.trigger('click')
    await nextTick()
    expect(confirmAction(wrapper).classes()).not.toContain('is-danger')
  })

  // --- Delete user (permanent erasure) ------------------------------------

  it('opens the delete-user modal, with the submit button disabled until the username is typed', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob' })])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Delete the account'))!.trigger('click')
    await nextTick()

    expect(wrapper.find('.base-modal-overlay').exists()).toBe(true)
    const submitBtn = wrapper.find('.base-modal-overlay button.btn-danger')
    expect((submitBtn.element as HTMLButtonElement).disabled).toBe(true)

    await wrapper.find('#du-confirm').setValue('bob')
    await nextTick()
    expect((submitBtn.element as HTMLButtonElement).disabled).toBe(false)
  })

  it('refuses to enable submit when the typed confirmation does not match the username', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob' })])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Delete the account'))!.trigger('click')
    await nextTick()

    await wrapper.find('#du-confirm').setValue('not-bob')
    await nextTick()

    const submitBtn = wrapper.find('.base-modal-overlay button.btn-danger')
    expect((submitBtn.element as HTMLButtonElement).disabled).toBe(true)
  })

  it('submitting the delete-user form calls adminUsersService.deleteUser and removes the row', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob' })])
    mockDeleteUser.mockResolvedValueOnce(undefined)
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Delete the account'))!.trigger('click')
    await nextTick()
    await wrapper.find('#du-confirm').setValue('bob')
    await nextTick()

    await wrapper.find('.base-modal-overlay button.btn-danger').trigger('click')
    await flushPromises()

    expect(mockDeleteUser).toHaveBeenCalledWith('u2')
    expect(wrapper.find('.base-modal-overlay').exists()).toBe(false)
    expect(wrapper.findAll('tbody tr').length).toBe(0)
  })

  it('shows the backend conflict message when the user still owns an organization or group', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob' })])
    mockDeleteUser.mockRejectedValueOnce({
      response: { data: { error_message: 'user still owns a non-personal organization' } }
    })
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Delete the account'))!.trigger('click')
    await nextTick()
    await wrapper.find('#du-confirm').setValue('bob')
    await nextTick()

    await wrapper.find('.base-modal-overlay button.btn-danger').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('user still owns a non-personal organization')
    expect(wrapper.findAll('tbody tr').length).toBe(1)
  })

  // Decision 6: the roles change in a dialog, saved with one button.
  it('saves only the roles that changed, from the "Edit the roles" dialog', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({
        id: 'u2',
        display_name: 'Bob',
        organizations: [
          { id: 'o1', name: 'Acme', role: 'member', member_id: 'om1' },
          { id: 'o2', name: 'Beta', role: 'member', member_id: 'om2' }
        ],
        groups: [{ id: 'g1', name: 'DevOps', role: 'member', member_id: 'gm1' }]
      })
    ])
    mockUpdateMemberRole.mockResolvedValue(undefined)
    mockUpdateGroupMemberRole.mockResolvedValue(undefined)
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Edit the roles'))!.trigger('click')
    await nextTick()
    expect(wrapper.find('.base-modal-title').text()).toBe('Roles of Bob')
    expect(wrapper.find('[data-testid="role-g1"]').findAll('option').map(o => o.text())).toEqual(['Member', 'Manager', 'Owner'])
    await wrapper.find('[data-testid="role-o1"]').setValue('owner')
    await wrapper.find('[data-testid="role-g1"]').setValue('manager')
    await wrapper.find('[data-testid="user-roles-save"]').trigger('click')
    await flushPromises()

    expect(mockUpdateMemberRole).toHaveBeenCalledTimes(1)
    expect(mockUpdateMemberRole).toHaveBeenCalledWith('o1', 'u2', 'owner')
    expect(mockUpdateGroupMemberRole).toHaveBeenCalledWith('gm1', 'manager')
    expect(mockShowSuccess).toHaveBeenCalledWith('Labinux saved Bob\'s roles.')
    expect(wrapper.find('tbody tr').text()).toContain('Acme, Owner')
  })

  it('names each organization in the roles dialog, not by its slug', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({
        id: 'u2',
        display_name: 'Bob',
        organizations: [{ id: 'o1', name: 'acme-corp', display_name: 'Acme Corp', organization_type: 'team', role: 'member', member_id: 'om1' }]
      })
    ])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Edit the roles'))!.trigger('click')
    await nextTick()
    expect(wrapper.find('.labinux-admin-roles-name').text()).toBe('Acme Corp')
  })

  it('keeps the roles dialog open with the error when a role cannot be saved', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({ id: 'u2', display_name: 'Bob', organizations: [{ id: 'o1', name: 'Acme', role: 'member', member_id: 'om1' }] })
    ])
    mockUpdateMemberRole.mockRejectedValueOnce({ response: { data: { error_code: 404, error_message: 'user_not_found' } } })
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Edit the roles'))!.trigger('click')
    await nextTick()
    await wrapper.find('[data-testid="role-o1"]').setValue('owner')
    await wrapper.find('[data-testid="user-roles-save"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('.base-modal-overlay').text()).toContain('This user no longer exists.')
    expect(mockShowSuccess).not.toHaveBeenCalled()
    expect(wrapper.find('tbody tr').text()).toContain('Acme, Member')
  })

  // --- Create user -------------------------------------------------------

  it('opens the create user modal from the page header button', async () => {
    mockFetchAll.mockResolvedValueOnce([])
    const wrapper = mountAdminUsers()
    await flushPromises()

    expect(wrapper.find('.base-modal-overlay').exists()).toBe(false)
    await wrapper.find('[data-testid="users-create"]').trigger('click')
    await nextTick()

    expect(wrapper.find('.base-modal-overlay').exists()).toBe(true)
  })

  it('submitting the create user form calls adminUsersService.createUser and adds the row', async () => {
    mockFetchAll.mockResolvedValueOnce([])
    mockCreateUser.mockResolvedValueOnce({ id: 'new-id', username: 'newteacher', email: 'newteacher@example.com' })
    const wrapper = mountAdminUsers()
    await flushPromises()

    await wrapper.find('[data-testid="users-create"]').trigger('click')
    await nextTick()

    await wrapper.find('#cu-first-name').setValue('New')
    await wrapper.find('#cu-last-name').setValue('Teacher')
    await wrapper.find('#cu-display-name').setValue('New Teacher')
    await wrapper.find('#cu-username').setValue('newteacher')
    await wrapper.find('#cu-email').setValue('newteacher@example.com')
    await wrapper.find('#cu-password').setValue('Correct-horse-2026')
    await wrapper.find('#cu-password-confirm').setValue('Correct-horse-2026')

    await wrapper.find('.base-modal-overlay button.btn-primary').trigger('click')
    await flushPromises()

    expect(mockCreateUser).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'newteacher',
        email: 'newteacher@example.com',
        password: 'Correct-horse-2026',
        email_verified: false
      })
    )
    expect(wrapper.find('.base-modal-overlay').exists()).toBe(false)
    expect(wrapper.text()).toContain('newteacher@example.com')
  })

  it('checking "email already verified" sends email_verified: true', async () => {
    mockFetchAll.mockResolvedValueOnce([])
    mockCreateUser.mockResolvedValueOnce({ id: 'new-id', username: 'newteacher', email: 'newteacher@example.com' })
    const wrapper = mountAdminUsers()
    await flushPromises()

    await wrapper.find('[data-testid="users-create"]').trigger('click')
    await nextTick()

    await wrapper.find('#cu-first-name').setValue('New')
    await wrapper.find('#cu-last-name').setValue('Teacher')
    await wrapper.find('#cu-display-name').setValue('New Teacher')
    await wrapper.find('#cu-username').setValue('newteacher')
    await wrapper.find('#cu-email').setValue('newteacher@example.com')
    await wrapper.find('#cu-password').setValue('Correct-horse-2026')
    await wrapper.find('#cu-password-confirm').setValue('Correct-horse-2026')
    await wrapper.find('.checkbox-label input[type="checkbox"]').setValue(true)

    await wrapper.find('.base-modal-overlay button.btn-primary').trigger('click')
    await flushPromises()

    expect(mockCreateUser).toHaveBeenCalledWith(expect.objectContaining({ email_verified: true }))
  })

  it('password and confirm fields are masked (type="password")', async () => {
    mockFetchAll.mockResolvedValueOnce([])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await wrapper.find('[data-testid="users-create"]').trigger('click')
    await nextTick()

    expect(wrapper.find('#cu-password').attributes('type')).toBe('password')
    expect(wrapper.find('#cu-password-confirm').attributes('type')).toBe('password')
  })

  it('refuses to submit when the password confirmation does not match', async () => {
    mockFetchAll.mockResolvedValueOnce([])
    const wrapper = mountAdminUsers()
    await flushPromises()

    await wrapper.find('[data-testid="users-create"]').trigger('click')
    await nextTick()

    await wrapper.find('#cu-first-name').setValue('New')
    await wrapper.find('#cu-last-name').setValue('Teacher')
    await wrapper.find('#cu-display-name').setValue('New Teacher')
    await wrapper.find('#cu-username').setValue('newteacher')
    await wrapper.find('#cu-email').setValue('newteacher@example.com')
    await wrapper.find('#cu-password').setValue('Correct-horse-2026')
    await wrapper.find('#cu-password-confirm').setValue('something-else')
    await nextTick()

    expect(wrapper.text()).toContain('Passwords do not match')
    const submitBtn = wrapper.find('.base-modal-overlay button.btn-primary')
    expect((submitBtn.element as HTMLButtonElement).disabled).toBe(true)

    await submitBtn.trigger('click')
    await flushPromises()

    expect(mockCreateUser).not.toHaveBeenCalled()
  })

  // --- Verify email --------------------------------------------------------

  it('marks an unverified address as verified, and says so', async () => {
    mockFetchAll.mockResolvedValueOnce([makeUser({ id: 'u2', username: 'bob', display_name: 'Bob', email_verified: false })])
    mockVerifyEmail.mockResolvedValueOnce(undefined)
    const wrapper = mountAdminUsers()
    await flushPromises()

    await (await findActionButton(wrapper, 'Mark the address as verified'))!.trigger('click')
    await nextTick()
    await confirmAction(wrapper).trigger('click')
    await flushPromises()

    expect(mockVerifyEmail).toHaveBeenCalledWith('u2')
    expect(mockShowSuccess).toHaveBeenCalledWith('Bob\'s address is marked as verified.')
    expect(wrapper.find('tbody tr').text()).not.toContain('Address not verified')
    expect(await findActionButton(wrapper, 'Mark the address as verified')).toBeUndefined()
  })

  // --- Review fixes ---------------------------------------------------------

  async function fillCreateUserForm(wrapper: ReturnType<typeof mountAdminUsers>, overrides: Record<string, string> = {}) {
    const values: Record<string, string> = {
      '#cu-first-name': 'New',
      '#cu-last-name': 'Teacher',
      '#cu-display-name': 'New Teacher',
      '#cu-username': 'newteacher',
      '#cu-email': 'newteacher@example.com',
      '#cu-password': 'Correct-horse-2026',
      '#cu-password-confirm': 'Correct-horse-2026',
      ...overrides
    }
    for (const [selector, value] of Object.entries(values)) {
      await wrapper.find(selector).setValue(value)
    }
  }

  // The one password rule (PASSWORD_RULES), as ocf-core !886 enforces it on /admin/users.
  it('keeps create-user submit disabled for a password that misses the rule', async () => {
    mockFetchAll.mockResolvedValueOnce([])
    const wrapper = mountAdminUsers()
    await flushPromises()
    await wrapper.find('[data-testid="users-create"]').trigger('click')
    await nextTick()

    await fillCreateUserForm(wrapper, { '#cu-password': 'correct-horse', '#cu-password-confirm': 'correct-horse' })

    const submitBtn = wrapper.find('.base-modal-overlay button.btn-primary')
    expect((submitBtn.element as HTMLButtonElement).disabled).toBe(true)
  })

  it('runs native form validation on create-user submit: an invalid email never reaches the service', async () => {
    mockFetchAll.mockResolvedValueOnce([])
    const wrapper = mountAdminUsers()
    await flushPromises()
    await wrapper.find('[data-testid="users-create"]').trigger('click')
    await nextTick()

    await fillCreateUserForm(wrapper, { '#cu-email': 'not-an-email' })
    const submitBtn = wrapper.find('.base-modal-overlay button.btn-primary')
    expect(submitBtn.attributes('type')).toBe('submit')
    await submitBtn.trigger('click')
    await flushPromises()

    expect(mockCreateUser).not.toHaveBeenCalled()
  })

  it('translates the backend error code of a failed creation', async () => {
    mockFetchAll.mockResolvedValueOnce([])
    mockCreateUser.mockRejectedValueOnce({ response: { data: { error_code: 400, error_message: 'create_failed' } } })
    const wrapper = mountAdminUsers()
    await flushPromises()
    await wrapper.find('[data-testid="users-create"]').trigger('click')
    await nextTick()

    await fillCreateUserForm(wrapper)
    await wrapper.find('.base-modal-overlay button.btn-primary').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('The username or email may already be in use')
    expect(wrapper.text()).not.toContain('create_failed')
  })

  it('lists the newest registrations first and shows the registration date', async () => {
    mockFetchAll.mockResolvedValueOnce([
      makeUser({ id: 'u1', username: 'old', display_name: 'Old', created_at: '2025-01-10T10:00:00Z' }),
      makeUser({ id: 'u2', username: 'new', display_name: 'New', created_at: '2026-11-20T10:00:00+01:00' })
    ])
    const wrapper = mountAdminUsers()
    await flushPromises()

    const rows = wrapper.findAll('tbody tr')
    expect(rows[0].text()).toContain('New')
    expect(rows[1].text()).toContain('Old')
    expect(rows[0].find('[data-testid="user-since"]').text()).toBe(new Date('2026-11-20T10:00:00+01:00').toLocaleDateString('en-GB'))
  })
})
