/**
 * "Mot de passe oublié" and "Nouveau mot de passe" (boards ForgotPassword and
 * NewPassword of #452). The same page serves /forgot-password and
 * /password-reset (ask for a link) and /reset-password?token= (choose the
 * password): mails already sent use all three.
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

const routeQuery: Record<string, string> = {}
vi.mock('vue-router', () => ({ useRoute: () => ({ query: routeQuery }), createRouter: vi.fn(), createWebHistory: vi.fn() }))
vi.mock('../../src/router/index', () => ({ default: { push: vi.fn(), currentRoute: { value: { meta: {} } } } }))

import axios from 'axios'
import PasswordReset from '../../src/components/Pages/PasswordReset.vue'

const mockPost = vi.mocked(axios.post)

function mountPage(token?: string) {
  for (const key of Object.keys(routeQuery)) delete routeQuery[key]
  if (token) routeQuery.token = token
  setActivePinia(createPinia())
  return mount(PasswordReset, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', missingWarn: false, fallbackWarn: false })],
      stubs: {
        InstanceBrand: true,
        ThemeToggle: true,
        LanguageSelector: true,
        'router-view': true,
        'router-link': { template: '<a :href="to"><slot /></a>', props: ['to'] }
      }
    }
  })
}

describe('PasswordReset: asking for a link', () => {
  beforeEach(() => vi.clearAllMocks())

  it('says what is wrong with the address before sending anything', async () => {
    const wrapper = mountPage()

    await wrapper.find('[data-testid="reset-email"]').setValue('claire.martin@exemple')
    await wrapper.find('[data-testid="reset-request-form"]').trigger('submit')

    expect(mockPost).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="reset-email-message"]').text()).toBe("Cette adresse mail n'est pas valide.")
  })

  it('says a message left, without saying whether the account exists', async () => {
    mockPost.mockResolvedValueOnce({ data: {} })
    const wrapper = mountPage()

    await wrapper.find('[data-testid="reset-email"]').setValue('claire.martin@exemple.fr')
    await wrapper.find('[data-testid="reset-request-form"]').trigger('submit')
    await flushPromises()

    expect(mockPost).toHaveBeenCalledWith('/auth/password-reset/request', { email: 'claire.martin@exemple.fr' })
    expect(wrapper.find('h1').text()).toBe('Regardez votre boîte mail')
    expect(wrapper.text()).toContain('Si un compte Labinux utilise claire.martin@exemple.fr, un message vient d\'y partir.')
    const resend = wrapper.find('[data-testid="reset-resend"]')
    expect(resend.attributes('disabled')).toBeDefined()
    expect(resend.text()).toBe('Renvoyer le lien dans 1:00')
  })

  it('puts a failed send in place of the line under the title', async () => {
    mockPost.mockRejectedValueOnce(new Error('network'))
    const wrapper = mountPage()

    await wrapper.find('[data-testid="reset-email"]').setValue('claire.martin@exemple.fr')
    await wrapper.find('[data-testid="reset-request-form"]').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[data-testid="auth-error"]').text()).toBe("Labinux n'a pas pu envoyer le message. Réessayez dans un instant.")
  })
})

describe('PasswordReset: choosing the new password', () => {
  const TOKEN = 'a'.repeat(64)
  beforeEach(() => vi.clearAllMocks())

  async function submitPassword(wrapper: ReturnType<typeof mountPage>, password: string, confirm = password) {
    await wrapper.find('[data-testid="new-password"]').setValue(password)
    await wrapper.find('[data-testid="confirm-password"]').setValue(confirm)
    await wrapper.find('[data-testid="reset-password-form"]').trigger('submit')
    await flushPromises()
  }

  it('shows what the password still misses, and sends nothing', async () => {
    const wrapper = mountPage(TOKEN)

    await submitPassword(wrapper, 'labinux2026', 'labinux2025')

    expect(mockPost).not.toHaveBeenCalled()
    expect(wrapper.findAll('[data-testid="password-rule"]').map(rule => rule.attributes('data-state'))).toEqual(['met', 'missing', 'met'])
  })

  it('confirms the change, then offers to sign in', async () => {
    mockPost.mockResolvedValueOnce({ data: { success: true } })
    const wrapper = mountPage(TOKEN)

    await submitPassword(wrapper, 'Labinux2026')

    expect(mockPost).toHaveBeenCalledWith('/auth/password-reset/confirm', { token: TOKEN, new_password: 'Labinux2026' })
    expect(wrapper.find('h1').text()).toBe('Votre mot de passe a changé')
    expect(wrapper.find('[data-testid="reset-sign-in"]').attributes('href')).toBe('/login')
  })

  // Decision 12: never the server's English sentence; an expired or used link has its own screen.
  it('opens its own screen for an expired or used link', async () => {
    mockPost.mockRejectedValueOnce({ response: { status: 400, data: { message: 'invalid or expired token' } } })
    const wrapper = mountPage(TOKEN)

    await submitPassword(wrapper, 'Labinux2026')

    expect(wrapper.find('h1').text()).toBe('Ce lien ne fonctionne plus')
    expect(wrapper.text()).not.toContain('invalid or expired token')
    expect(wrapper.find('[data-testid="reset-new-link"]').attributes('href')).toBe('/forgot-password')
  })

  // ocf-core !886 refuses a weak password with a 400 too: the link still works.
  it('says the rule when the server finds the password too weak, and keeps the form', async () => {
    mockPost.mockRejectedValueOnce({ response: { status: 400, data: { success: false, message: 'password_too_weak' } } })
    const wrapper = mountPage(TOKEN)

    await submitPassword(wrapper, 'Labinux2026')

    expect(wrapper.find('[data-testid="reset-password-form"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="auth-error"]').text()).toBe('Le mot de passe doit contenir 8 caractères au moins, une majuscule et un chiffre.')
  })
})
