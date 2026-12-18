/**
 * Sécurité (board 458): the password change says why it failed, and deleting
 * the account waits for the word of the user's language (SUPPRIMER, DELETE)
 * while ocf-core keeps receiving DELETE_MY_ACCOUNT, the only word it reads.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const changePassword = vi.fn()
const logout = vi.fn()
const axiosDelete = vi.fn()

vi.mock('axios', () => ({ default: { delete: (...args: unknown[]) => axiosDelete(...args), defaults: { headers: { common: {} } }, interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } } }))
vi.mock('../../src/stores/userSettings', () => ({
  useUserSettingsStore: () => ({ settings: {}, isLoading: false, changePassword }),
}))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ logout }) }))

import i18n from '../../src/i18n'
import AccountSecurity from '../../src/components/Pages/AccountSecurity.vue'

function mountPage(locale: 'en' | 'fr' = 'fr') {
  i18n.global.locale.value = locale
  return mount(AccountSecurity, { global: { plugins: [i18n] }, attachTo: document.body })
}

describe('AccountSecurity', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
  })

  it('shows the reason the backend gives for a refused password', async () => {
    changePassword.mockRejectedValue({
      response: { status: 401, data: { error: 'current password is incorrect' } },
      message: 'Request failed with status code 401',
    })
    const wrapper = mountPage('en')
    const inputs = wrapper.findAll('input[type="password"]')
    await inputs[0].setValue('old-password')
    await inputs[1].setValue('new-password-123')
    await inputs[2].setValue('new-password-123')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[data-testid="password-error"]').text()).toBe('current password is incorrect')
  })

  it.each([['fr', 'SUPPRIMER'], ['en', 'DELETE']] as const)('in %s, deletes once %s is typed, and sends ocf-core its own word', async (locale, word) => {
    axiosDelete.mockResolvedValue({})
    const wrapper = mountPage(locale)
    await wrapper.get('[data-testid="delete-account"]').trigger('click')

    const confirm = wrapper.get('[data-testid="delete-confirm"]')
    await wrapper.get('[data-testid="delete-word"]').setValue('DELETE_MY_ACCOUNT')
    expect(confirm.attributes('disabled'), 'the old word no longer opens the door').toBeDefined()

    await wrapper.get('[data-testid="delete-word"]').setValue(word)
    expect(confirm.attributes('disabled')).toBeUndefined()
    await confirm.trigger('click')
    await flushPromises()

    expect(axiosDelete).toHaveBeenCalledWith('/users/me/account', { data: { confirmation: 'DELETE_MY_ACCOUNT' } })
    expect(logout).toHaveBeenCalled()
  })
})
