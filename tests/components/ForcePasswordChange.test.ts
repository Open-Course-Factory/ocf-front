/**
 * The forced change (board ForceChange of #452): the organisation asks the
 * person to choose their own password (decision 14), with the shared password
 * field (decision 5), then Labinux opens their home page (decision 9).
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

const mockClearForce = vi.fn()
const mockLogout = vi.fn()
vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({ isAuthenticated: true, clearForcePasswordChange: mockClearForce, logout: mockLogout })
}))

vi.mock('../../src/composables/useLandingPage', () => ({
  landingPageOutsideTheApp: vi.fn().mockResolvedValue('/my-classes')
}))

import axios from 'axios'
import ForcePasswordChange from '../../src/components/Pages/ForcePasswordChange.vue'

const mockPost = vi.mocked(axios.post)

function mountPage() {
  setActivePinia(createPinia())
  return mount(ForcePasswordChange, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', missingWarn: false, fallbackWarn: false })],
      stubs: { InstanceBrand: true, ThemeToggle: true, LanguageSelector: true, 'router-view': true, 'router-link': true }
    }
  })
}

async function submit(wrapper: ReturnType<typeof mountPage>, password: string, confirm = password) {
  await wrapper.find('[data-testid="new-password"]').setValue(password)
  await wrapper.find('[data-testid="confirm-password"]').setValue(confirm)
  await wrapper.find('[data-testid="force-password-form"]').trigger('submit')
  await flushPromises()
}

describe('ForcePasswordChange', () => {
  beforeEach(() => vi.clearAllMocks())

  it('says the organisation asks for it, not an administrator', () => {
    const wrapper = mountPage()

    expect(wrapper.find('h1').text()).toBe('Choisir un mot de passe')
    expect(wrapper.find('[data-testid="auth-lead"]').text()).toBe(
      'Votre organisation vous demande de choisir votre propre mot de passe avant de continuer.'
    )
  })

  it('asks for the whole rule, not only the length', async () => {
    const wrapper = mountPage()

    await submit(wrapper, 'labinux2026')

    expect(mockPost).not.toHaveBeenCalled()
    expect(wrapper.findAll('[data-testid="password-rule"]').map(rule => rule.attributes('data-state'))).toEqual(['met', 'missing', 'met'])
  })

  it('opens the home page the person chose, once the password is saved', async () => {
    mockPost.mockResolvedValueOnce({ data: {} })
    const wrapper = mountPage()

    await submit(wrapper, 'Labinux2026')

    expect(mockPost).toHaveBeenCalledWith('/users/me/force-change-password', {
      new_password: 'Labinux2026',
      confirm_password: 'Labinux2026'
    })
    expect(mockClearForce).toHaveBeenCalled()
    expect(mockPush).toHaveBeenCalledWith('/my-classes')
  })

  it('says it could not save, never the server\'s own words', async () => {
    mockPost.mockRejectedValueOnce({ response: { status: 500, data: { error: 'casdoor: update failed' } } })
    const wrapper = mountPage()

    await submit(wrapper, 'Labinux2026')

    expect(wrapper.find('[data-testid="auth-error"]').text()).toBe(
      "Labinux n'a pas pu enregistrer le mot de passe. Réessayez dans un instant."
    )
    expect(wrapper.text()).not.toContain('casdoor')
  })

  it('lets the person sign out instead', async () => {
    const wrapper = mountPage()

    await wrapper.find('[data-testid="force-password-logout"]').trigger('click')

    expect(mockLogout).toHaveBeenCalled()
  })

  it('says the rule when the server finds the password too weak', async () => {
    mockPost.mockRejectedValueOnce({ response: { status: 400, data: { error: 'password_too_weak' } } })
    const wrapper = mountPage()

    await submit(wrapper, 'Labinux2026')

    expect(wrapper.find('[data-testid="auth-error"]').text()).toBe('Le mot de passe doit contenir 8 caractères au moins, une majuscule et un chiffre.')
  })
})
