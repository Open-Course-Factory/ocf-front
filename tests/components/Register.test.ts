/**
 * The sign-up (board SignUp of #452). The button stays active and a click
 * shows what is missing, field by field (decision 6). A created account opens
 * "Vérifiez votre adresse mail" (decision 7).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    post: vi.fn(),
    defaults: { baseURL: '', headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))

const mockPush = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push: mockPush }), createRouter: vi.fn(), createWebHistory: vi.fn() }))
vi.mock('../../src/router/index', () => ({ default: { push: vi.fn(), currentRoute: { value: { meta: {} } } } }))

import axios from 'axios'
import { TOS_VERSION } from '../../src/config/company'
import Register from '../../src/components/Pages/Register.vue'

const mockPost = vi.mocked(axios.post)

function mountPage() {
  setActivePinia(createPinia())
  return mount(Register, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', missingWarn: false, fallbackWarn: false })],
      stubs: {
        InstanceBrand: true,
        ThemeToggle: true,
        LanguageSelector: true,
        TermsOfServiceModal: true,
        'router-view': true,
        'router-link': { template: '<a :href="to"><slot /></a>', props: ['to'] }
      }
    }
  })
}

const message = (wrapper: ReturnType<typeof mountPage>, testid: string) =>
  wrapper.find(`[data-testid="${testid}-message"]`).text()

async function fillValidForm(wrapper: ReturnType<typeof mountPage>) {
  await wrapper.find('[data-testid="register-first-name"]').setValue('Claire')
  await wrapper.find('[data-testid="register-last-name"]').setValue('Martin')
  await wrapper.find('[data-testid="register-user-name"]').setValue('cmartin')
  await wrapper.find('[data-testid="register-email"]').setValue('claire.martin@exemple.fr')
  await wrapper.find('[data-testid="new-password"]').setValue('Labinux2026')
  await wrapper.find('[data-testid="confirm-password"]').setValue('Labinux2026')
  await wrapper.find('[data-testid="register-tos"]').setValue(true)
}

const submit = async (wrapper: ReturnType<typeof mountPage>) => {
  await wrapper.find('[data-testid="register-form"]').trigger('submit')
  await flushPromises()
}

describe('Register', () => {
  beforeEach(() => vi.clearAllMocks())

  it('fills the shown name from the first and last names', async () => {
    const wrapper = mountPage()

    await wrapper.find('[data-testid="register-first-name"]').setValue('Claire')
    await wrapper.find('[data-testid="register-last-name"]').setValue('Martin')

    expect((wrapper.find('[data-testid="register-display-name"]').element as HTMLInputElement).value).toBe('Claire Martin')
  })

  it('shows what is missing after a click on an empty form, and sends nothing', async () => {
    const wrapper = mountPage()

    expect(wrapper.find('[data-testid="register-submit"]').attributes('disabled')).toBeUndefined()
    await submit(wrapper)

    expect(mockPost).not.toHaveBeenCalled()
    expect(message(wrapper, 'register-first-name')).toBe('Indiquez votre prénom.')
    expect(message(wrapper, 'register-email')).toBe("Cette adresse mail n'est pas valide.")
    expect(wrapper.find('[data-testid="register-tos-message"]').text()).toBe('Acceptez les conditions pour créer votre compte.')
  })

  it('says which characters a user name may use', async () => {
    const wrapper = mountPage()

    await wrapper.find('[data-testid="register-user-name"]').setValue('claire martin')
    await submit(wrapper)

    expect(message(wrapper, 'register-user-name')).toBe('Utilisez seulement des lettres, des chiffres, - et _.')
  })

  it('creates the account, then asks to check the mailbox, without the address in the URL', async () => {
    mockPost.mockResolvedValueOnce({ data: {} })
    const wrapper = mountPage()

    await fillValidForm(wrapper)
    await submit(wrapper)

    expect(mockPost).toHaveBeenCalledWith('/users', expect.objectContaining({
      email: 'claire.martin@exemple.fr',
      password: 'Labinux2026',
      firstName: 'Claire',
      lastName: 'Martin',
      userName: 'cmartin',
      displayName: 'Claire Martin',
      tosVersion: TOS_VERSION
    }))
    expect(mockPush).toHaveBeenCalledWith({ name: 'VerifyEmail', state: { signedUpEmail: 'claire.martin@exemple.fr' } })
  })

  it('offers to sign in or to choose a new password when the address already has an account', async () => {
    mockPost.mockRejectedValueOnce({ response: { status: 409, data: { error_message: 'email exists' } } })
    const wrapper = mountPage()

    await fillValidForm(wrapper)
    await submit(wrapper)

    const error = wrapper.find('[data-testid="auth-error"]')
    expect(error.text()).toBe('Un compte utilise déjà cette adresse mail. Connectez-vous ou choisissez un nouveau mot de passe.')
    expect(error.findAll('a').map(link => link.attributes('href'))).toEqual(['/login', '/forgot-password'])
  })

  it('says it could not create the account, never the server\'s own words', async () => {
    mockPost.mockRejectedValueOnce({ response: { status: 500, data: { error_message: 'casdoor: add user failed' } } })
    const wrapper = mountPage()

    await fillValidForm(wrapper)
    await submit(wrapper)

    expect(wrapper.find('[data-testid="auth-error"]').text()).toBe("Labinux n'a pas pu créer le compte. Réessayez dans un instant.")
  })

  it('says the rule when the server finds the password too weak', async () => {
    mockPost.mockRejectedValueOnce({ response: { status: 400, data: { error_code: 400, error_message: 'password_too_weak' } } })
    const wrapper = mountPage()

    await fillValidForm(wrapper)
    await submit(wrapper)

    expect(wrapper.find('[data-testid="auth-error"]').text()).toBe('Le mot de passe doit contenir 8 caractères au moins, une majuscule et un chiffre.')
  })
})
