/**
 * "Vérifier son adresse mail" (board VerifyEmail of #452): the screen after
 * the sign-up (decision 7), the code typed by hand (decision 8), the link's
 * outcomes, and the way to ask for a new link.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

const routeQuery: Record<string, string> = {}
const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: routeQuery }),
  useRouter: () => ({ push: mockPush }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))
vi.mock('../../src/router/index', () => ({ default: { push: vi.fn(), currentRoute: { value: { meta: {} } } } }))

const user = { isAuthenticated: false, userEmail: '', emailVerified: false, refreshVerificationStatus: vi.fn() }
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => user }))

const mockVerify = vi.fn()
const mockResend = vi.fn()
vi.mock('../../src/services/auth', () => ({
  authService: { verifyEmail: (token: string) => mockVerify(token), resendVerification: (email: string) => mockResend(email) }
}))

vi.mock('../../src/composables/useLandingPage', () => ({
  landingPageOutsideTheApp: vi.fn().mockResolvedValue('/my-classes')
}))

import VerifyEmail from '../../src/components/Pages/VerifyEmail.vue'

const TOKEN = 'a'.repeat(64)

async function mountPage({ token = '', signedUpEmail = '' } = {}) {
  for (const key of Object.keys(routeQuery)) delete routeQuery[key]
  if (token) routeQuery.token = token
  window.history.replaceState(signedUpEmail ? { signedUpEmail } : {}, '')
  setActivePinia(createPinia())
  const wrapper = mount(VerifyEmail, {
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
  await flushPromises()
  return wrapper
}

describe('VerifyEmail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(user, { isAuthenticated: false, userEmail: '', emailVerified: false })
  })

  describe('after the sign-up', () => {
    it('names the address and holds the resend button while the first link is fresh', async () => {
      const wrapper = await mountPage({ signedUpEmail: 'claire.martin@exemple.fr' })

      expect(wrapper.find('h1').text()).toBe('Vérifiez votre adresse mail')
      expect(wrapper.text()).toContain('Labinux a envoyé un lien à claire.martin@exemple.fr.')
      expect(wrapper.text()).toContain('Le lien reste valable 48 heures.')
      const resend = wrapper.find('[data-testid="verify-resend"]')
      expect(resend.attributes('disabled')).toBeDefined()
      expect(resend.text()).toBe('Renvoyer le lien dans 2:00')
      expect(wrapper.find('[data-testid="verify-sign-in"]').attributes('href')).toBe('/login')
      expect(mockVerify).not.toHaveBeenCalled()
    })

    it('opens the code form from "Saisir le code"', async () => {
      const wrapper = await mountPage({ signedUpEmail: 'claire.martin@exemple.fr' })

      await wrapper.find('[data-testid="verify-enter-code"]').trigger('click')

      expect(wrapper.find('[data-testid="verify-code"]').exists()).toBe(true)
      expect((wrapper.find('[data-testid="verify-resend-email"]').element as HTMLInputElement).value).toBe('claire.martin@exemple.fr')
    })
  })

  describe('the code typed by hand', () => {
    it('is the screen of a signed-out visit without a link', async () => {
      const wrapper = await mountPage()

      expect(wrapper.find('[data-testid="verify-code"]').exists()).toBe(true)
    })

    it('asks for the whole code before checking it', async () => {
      const wrapper = await mountPage()

      await wrapper.find('[data-testid="verify-code"]').setValue('3f9a2c')
      await wrapper.find('[data-testid="verify-code-form"]').trigger('submit')

      expect(mockVerify).not.toHaveBeenCalled()
      expect(wrapper.find('[data-testid="verify-code-message"]').text()).toBe('Collez le code en entier\u00a0: il compte 64 caractères.')
    })

    it('checks a whole code', async () => {
      mockVerify.mockResolvedValueOnce({ verified: true })
      const wrapper = await mountPage()

      await wrapper.find('[data-testid="verify-code"]').setValue(TOKEN)
      await wrapper.find('[data-testid="verify-code-form"]').trigger('submit')
      await flushPromises()

      expect(mockVerify).toHaveBeenCalledWith(TOKEN)
      expect(wrapper.find('h1').text()).toBe('Adresse mail vérifiée')
      // Signed out, the countdown leads to the sign-in, and says so.
      expect(wrapper.text()).toContain('Labinux vous emmène sur la page de connexion dans 5 secondes.')
    })
  })

  describe('the link', () => {
    it('opens the home page of a signed-in person once verified', async () => {
      user.isAuthenticated = true
      user.refreshVerificationStatus.mockResolvedValue({ verified: true })
      mockVerify.mockResolvedValueOnce({ verified: true })
      const wrapper = await mountPage({ token: TOKEN })

      await wrapper.find('[data-testid="verify-continue"]').trigger('click')
      await flushPromises()

      expect(mockPush).toHaveBeenCalledWith('/my-classes')
    })

    it('offers a new link when it expired, then says it left', async () => {
      user.userEmail = 'claire.martin@exemple.fr'
      mockVerify.mockRejectedValueOnce({ response: { status: 410, data: {} } })
      mockResend.mockResolvedValueOnce({})
      const wrapper = await mountPage({ token: TOKEN })

      expect(wrapper.find('h1').text()).toBe('Ce lien a expiré')
      await wrapper.find('[data-testid="verify-resend-form"]').trigger('submit')
      await flushPromises()

      expect(mockResend).toHaveBeenCalledWith('claire.martin@exemple.fr')
      expect(wrapper.find('[data-testid="verify-resent"]').text()).toBe('Labinux vient de renvoyer le lien. Regardez dans votre boîte mail.')
    })

    it('says when too many links were asked for, under the address', async () => {
      mockVerify.mockRejectedValueOnce({ response: { status: 404, data: {} } })
      mockResend.mockRejectedValueOnce({ response: { data: { error: 'TOO_MANY_ATTEMPTS' } } })
      const wrapper = await mountPage({ token: TOKEN })

      expect(wrapper.find('h1').text()).toBe('Ce lien ne fonctionne pas')
      await wrapper.find('[data-testid="verify-resend-email"]').setValue('claire.martin@exemple.fr')
      await wrapper.find('[data-testid="verify-resend-form"]').trigger('submit')
      await flushPromises()

      expect(wrapper.find('[data-testid="verify-resend-email-message"]').text()).toBe(
        'Vous avez demandé trop de liens. Réessayez dans quelques minutes.'
      )
    })
  })

  // The billing pages' guard sends a signed-in, unverified person here without a link.
  it('names a signed-in person\'s own address when they arrive without a link', async () => {
    Object.assign(user, { isAuthenticated: true, userEmail: 'claire.martin@exemple.fr' })
    user.refreshVerificationStatus.mockResolvedValue({ verified: false })
    const wrapper = await mountPage()

    expect(wrapper.text()).toContain('Labinux a envoyé un lien à claire.martin@exemple.fr.')
    expect(wrapper.find('[data-testid="verify-continue"]').exists()).toBe(true)
  })
})
