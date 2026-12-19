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

vi.mock('../../src/services/core/error', () => ({
  handleStoreError: vi.fn((err: any, fallbackKey: string) => fallbackKey)
}))

// Mock the i18n module used by useStoreTranslations (for currentUser store)
vi.mock('../../src/i18n', () => {
  const { createI18n } = require('vue-i18n')
  const instance = createI18n({
    legacy: false,
    locale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false
  })
  return { default: instance }
})

// Mock services used by currentUser store
vi.mock('../../src/services/auth', () => ({
  tokenService: {
    getAccessToken: vi.fn(() => 'mock-token'),
    setAccessToken: vi.fn(),
    clearTokens: vi.fn(),
    hasValidToken: vi.fn(() => true),
    getTimeUntilExpiry: vi.fn(() => 3600000)
  },
  authService: {
    getVerificationStatus: vi.fn().mockResolvedValue({
      verified: true,
      verified_at: '2024-01-01',
      email: 'test@example.com'
    })
  }
}))

vi.mock('../../src/composables/useToast', () => ({
  useToast: () => ({ show: vi.fn(), remove: vi.fn(), update: vi.fn() })
}))

// Mock the router module
const mockPush = vi.fn()
const routeQuery: Record<string, any> = {}
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: routeQuery }),
  useRouter: () => ({ push: mockPush }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))

// Mock the router default export used by the currentUser store
vi.mock('../../src/router/index', () => ({
  default: {
    push: vi.fn(),
    currentRoute: { value: { meta: {}, name: 'Login', fullPath: '/login' } }
  }
}))

vi.mock('../../src/services/core/storage', () => ({
  getSavedLocale: () => 'en'
}))

const mockSetLocale = vi.fn()
vi.mock('../../src/composables/useLocale', () => ({
  useLocale: () => ({
    setLocale: mockSetLocale,
    currentLocale: { value: 'en' },
    supportedLocales: ['fr', 'en'],
    getLocaleInfo: (code: string) => ({ name: code })
  })
}))

const mockSetTheme = vi.fn()
vi.mock('../../src/composables/useTheme', () => ({
  useTheme: () => ({
    setTheme: mockSetTheme,
    initTheme: vi.fn(),
    currentTheme: { value: 'light' }
  })
}))

const mockRefreshAfterLogin = vi.fn().mockResolvedValue(undefined)
const mockWaitForInit = vi.fn().mockResolvedValue(undefined)
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({
    refreshAfterLogin: mockRefreshAfterLogin,
    waitForInitialization: mockWaitForInit,
    isEnabled: () => true
  })
}))

vi.mock('../../src/composables/useLandingPage', () => ({
  DEFAULT_LANDING_PAGE: '/my-machines',
  resolveLandingPage: vi.fn().mockResolvedValue('/landing-page')
}))

// Mock useStoreTranslations for stores that call it at module level
vi.mock('../../src/composables/useTranslations', () => ({
  useTranslations: (messages: any) => {
    // Build a flat key lookup from the messages.en object
    const flatMap: Record<string, string> = {}
    function flatten(obj: any, prefix: string) {
      for (const key of Object.keys(obj)) {
        const val = obj[key]
        const path = prefix ? `${prefix}.${key}` : key
        if (typeof val === 'string') {
          flatMap[path] = val
        } else if (typeof val === 'object' && val !== null) {
          flatten(val, path)
        }
      }
    }
    if (messages?.en) flatten(messages.en, '')
    return {
      t: (key: string) => flatMap[key] || key,
      te: () => true,
      locale: { value: 'en' }
    }
  },
  useStoreTranslations: () => ({
    t: (key: string) => key,
    te: () => true,
    locale: { value: 'en' }
  })
}))

// Mock the formatters utility (used by userSettings store)
vi.mock('../../src/utils/formatters', () => ({
  formatDate: (d: string) => d,
  COMMON_TIMEZONES: []
}))

// Mock asyncWrapper used by userSettings store
vi.mock('../../src/utils/asyncWrapper', () => ({
  createAsyncWrapper: () => async (fn: Function, _errKey: string) => fn()
}))

import Login from '../../src/components/Pages/Login.vue'
import { COMPANY } from '../../src/config/company'
import { useCurrentUserStore } from '../../src/stores/currentUser'
import { useUserSettingsStore } from '../../src/stores/userSettings'
import axios from 'axios'

const mockPost = vi.mocked(axios.post)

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

function mountLogin() {
  const i18n = createTestI18n()
  setActivePinia(createPinia())

  return mount(Login, {
    global: {
      plugins: [i18n],
      stubs: {
        'router-link': {
          template: '<a class="router-link-stub"><slot /></a>',
          props: ['to']
        },
        InstanceBrand: true,
        ThemeToggle: true,
        LanguageSelector: true,
        'router-view': true
      }
    }
  })
}

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    for (const key of Object.keys(routeQuery)) delete routeQuery[key]
    setActivePinia(createPinia())
  })

  describe('rendering', () => {
    it('renders email input field', () => {
      const wrapper = mountLogin()
      const emailInput = wrapper.find('[data-testid="login-email-input"]')
      expect(emailInput.exists()).toBe(true)
      expect(emailInput.attributes('type')).toBe('email')
      expect(emailInput.attributes('autocomplete')).toBe('email')
    })

    it('renders password input field', () => {
      const wrapper = mountLogin()
      const passwordInput = wrapper.find('[data-testid="login-password-input"]')
      expect(passwordInput.exists()).toBe(true)
      expect(passwordInput.attributes('type')).toBe('password')
      expect(passwordInput.attributes('autocomplete')).toBe('current-password')
    })

    it('offers "remember me", the forgotten-password link and the way to register', () => {
      const wrapper = mountLogin()
      expect(wrapper.find('[data-testid="login-remember-me"]').attributes('type')).toBe('checkbox')
      expect(wrapper.find('[data-testid="login-forgot-password"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="login-register-link"] a').exists()).toBe(true)
    })

    it('has an enabled, labelled submit button before anything is sent', () => {
      const submit = mountLogin().find('[data-testid="login-submit"]')
      expect(submit.attributes('disabled')).toBeUndefined()
      expect(submit.text()).toBe('Sign in')
    })

    // `/` is the login page itself now; home is the marketing site.
    it('leads back to the marketing site, not to itself', () => {
      const wrapper = mountLogin()
      expect(wrapper.find('[data-testid="auth-site-link"]').attributes('href')).toBe(COMPANY.website)
    })

    // Decision 6: the browser's own checks would stop the click before the page can say what is missing.
    it('leaves the checks to the page, not to the browser', () => {
      expect(mountLogin().find('[data-testid="login-form"]').attributes('novalidate')).toBeDefined()
    })
  })

  describe('password toggle', () => {
    it('toggles password visibility when toggle button is clicked', async () => {
      const wrapper = mountLogin()
      const toggleBtn = wrapper.find('[data-testid="login-password-input-toggle"]')
      expect(toggleBtn.exists()).toBe(true)

      // Click to show password
      await toggleBtn.trigger('click')
      expect(wrapper.find('[data-testid="login-password-input"]').attributes('type')).toBe('text')

      // Click to hide password again
      await toggleBtn.trigger('click')
      expect(wrapper.find('[data-testid="login-password-input"]').attributes('type')).toBe('password')
    })

    it('names what the eye button does', async () => {
      const wrapper = mountLogin()
      const toggleBtn = wrapper.find('[data-testid="login-password-input-toggle"]')

      expect(toggleBtn.attributes('aria-label')).toBe('Show the password')
      await toggleBtn.trigger('click')
      expect(toggleBtn.attributes('aria-label')).toBe('Hide the password')
    })
  })

  describe('form submission', () => {
    it('calls axios.post with email and password on submit', async () => {
      mockPost.mockResolvedValueOnce({
        data: {
          access_token: 'test-token',
          user_name: 'testuser',
          display_name: 'Test User',
          user_id: 'user-123',
          user_roles: ['Member'],
          email: 'test@example.com'
        }
      })

      const wrapper = mountLogin()

      // Fill in credentials
      await wrapper.find('[data-testid="login-email-input"]').setValue('test@example.com')
      await wrapper.find('[data-testid="login-password-input"]').setValue('password123')

      // Submit form
      await wrapper.find('[data-testid="login-form"]').trigger('submit')
      await flushPromises()

      expect(mockPost).toHaveBeenCalledWith('/auth/login', {
        email: 'test@example.com',
        password: 'password123'
      }, { timeout: 15000 })
    })

    // Decision 6: the button stays active, and a click says what is missing.
    it('asks for both fields before it asks the server', async () => {
      const wrapper = mountLogin()

      await wrapper.find('[data-testid="login-email-input"]').setValue('test@example.com')
      await wrapper.find('[data-testid="login-form"]').trigger('submit')

      expect(mockPost).not.toHaveBeenCalled()
      expect(wrapper.find('[data-testid="auth-error"]').text()).toBe('Enter your email address and your password.')
    })

    it('says the server is slow, not that the password is wrong, when the login times out', async () => {
      mockPost.mockRejectedValueOnce(Object.assign(new Error('timeout of 15000ms exceeded'), { code: 'ECONNABORTED' }))

      const wrapper = mountLogin()

      await wrapper.find('[data-testid="login-email-input"]').setValue('test@example.com')
      await wrapper.find('[data-testid="login-password-input"]').setValue('password123')
      await wrapper.find('[data-testid="login-form"]').trigger('submit')
      await flushPromises()

      expect(wrapper.find('[data-testid="auth-error"]').text()).toContain('The server did not answer in time. Try again in a moment.')
      expect(wrapper.find('[data-testid="login-submit"]').attributes('disabled')).toBeUndefined()
    })

    it('shows error message on failed login', async () => {
      mockPost.mockRejectedValueOnce(new Error('Invalid credentials'))

      const wrapper = mountLogin()

      await wrapper.find('[data-testid="login-email-input"]').setValue('bad@example.com')
      await wrapper.find('[data-testid="login-password-input"]').setValue('wrongpass')
      await wrapper.find('[data-testid="login-form"]').trigger('submit')
      await flushPromises()

      const alert = wrapper.find('[data-testid="auth-error"]')
      // Decision 13: the message never says whether the address has an account.
      expect(alert.text()).toContain('The email address or the password matches no account.')
      // Decision 3: the error takes the place of the line under the title.
      expect(wrapper.find('[data-testid="auth-lead"]').exists()).toBe(false)
    })

    it('shows loading state during submission', async () => {
      // Create a promise that we control
      let resolveLogin!: (value: any) => void
      const loginPromise = new Promise((resolve) => { resolveLogin = resolve })
      mockPost.mockReturnValueOnce(loginPromise)

      const wrapper = mountLogin()

      await wrapper.find('[data-testid="login-email-input"]').setValue('test@example.com')
      await wrapper.find('[data-testid="login-password-input"]').setValue('password123')
      await wrapper.find('[data-testid="login-form"]').trigger('submit')
      await nextTick()

      // The button keeps its place and its size: busy, with a spinner inside.
      const submitBtn = wrapper.find('[data-testid="login-submit"]')
      expect(submitBtn.attributes('aria-busy')).toBe('true')
      expect(submitBtn.text()).toBe('Signing in')

      // A second click while waiting sends nothing more.
      await wrapper.find('[data-testid="login-form"]').trigger('submit')
      expect(mockPost).toHaveBeenCalledTimes(1)

      // Clean up the pending promise
      resolveLogin({
        data: {
          access_token: 'token',
          user_name: 'test',
          user_id: 'id',
          user_roles: []
        }
      })
      await flushPromises()
    })

    it('clears error message on new submission', async () => {
      // First submission fails
      mockPost.mockRejectedValueOnce(new Error('fail'))

      const wrapper = mountLogin()
      await wrapper.find('[data-testid="login-email-input"]').setValue('test@example.com')
      await wrapper.find('[data-testid="login-password-input"]').setValue('wrong')
      await wrapper.find('[data-testid="login-form"]').trigger('submit')
      await flushPromises()

      expect(wrapper.find('[data-testid="auth-error"]').exists()).toBe(true)

      // Second submission — error should be cleared before the new attempt
      mockPost.mockResolvedValueOnce({
        data: {
          access_token: 'token',
          user_name: 'test',
          user_id: 'id',
          user_roles: []
        }
      })

      await wrapper.find('[data-testid="login-form"]').trigger('submit')
      await nextTick()

      // Error message should be cleared (the new request is in progress)
      expect(wrapper.find('[data-testid="auth-error"]').exists()).toBe(false)
    })
  })

  // After signing in, the page follows `?redirect=` only when it names a
  // path inside the app; anything else falls back to the landing page.
  describe('destination after sign-in', () => {
    const originalLocation = window.location

    beforeEach(() => {
      delete (window as any).location
      ;(window as any).location = { href: '', origin: 'http://localhost:4000' }
    })

    afterEach(() => {
      ;(window as any).location = originalLocation
    })

    async function signInWithRedirect(redirect: string) {
      routeQuery.redirect = redirect
      mockPost.mockResolvedValueOnce({
        data: {
          access_token: 'token',
          user_name: 'test',
          user_id: 'id',
          user_roles: ['Member'],
          email: 'test@example.com'
        }
      })

      const wrapper = mountLogin()
      const userStore = useCurrentUserStore()
      vi.spyOn(userStore, 'loadUserData').mockResolvedValue(undefined as any)
      vi.spyOn(userStore, 'loadPermissions').mockResolvedValue(undefined as any)
      vi.spyOn(useUserSettingsStore(), 'loadSettings').mockResolvedValue({} as any)

      await wrapper.find('[data-testid="login-email-input"]').setValue('test@example.com')
      await wrapper.find('[data-testid="login-password-input"]').setValue('password123')
      await wrapper.find('[data-testid="login-form"]').trigger('submit')
      await flushPromises()
    }

    it('goes to the in-app path named by redirect', async () => {
      await signInWithRedirect('/courses')
      expect(window.location.href).toBe('/courses')
    })

    it.each([
      'javascript:alert(1)',
      '//example.com',
      'https://example.com',
      '/\\example.com'
    ])('goes to the landing page when redirect is %j', async (redirect) => {
      await signInWithRedirect(redirect)
      expect(window.location.href).toBe('/landing-page')
    })
  })
})
