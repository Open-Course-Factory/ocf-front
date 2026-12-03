/**
 * On the feature flags page an administrator decides, per feature, whether a
 * visitor without an account (public help) may see it.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn() }
    }
  }
}))

import axios from 'axios'
import { useCurrentUserStore } from '../../src/stores/currentUser'
import FeatureFlagsDebug from '../../src/components/Debug/FeatureFlagsDebug.vue'

const mockedAxios = vi.mocked(axios)

function mountAsAdmin(locale: 'en' | 'fr' = 'en') {
  const pinia = createPinia()
  setActivePinia(pinia)
  useCurrentUserStore().userRoles = ['administrator']
  const i18n = createI18n({ legacy: false, locale, fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(FeatureFlagsDebug, { global: { plugins: [pinia, i18n] } })
}

function publicToggle(wrapper: ReturnType<typeof mountAsAdmin>, flagName: string) {
  const card = wrapper.findAll('.flag-card').find(c => c.find('h4').text() === flagName)!
  return card.find('.flag-public input[type="checkbox"]')
}

describe('FeatureFlagsDebug — visible without an account', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedAxios.get.mockResolvedValue({
      data: [{ id: 'feat-1', key: 'course_conception', name: 'course_conception', enabled: true, public: false }]
    } as any)
    mockedAxios.patch.mockResolvedValue({ data: {} } as any)
  })

  it('shows the public choice and saves it when the administrator turns it on', async () => {
    const wrapper = mountAsAdmin()
    await flushPromises()

    expect(wrapper.text()).toContain('Visible without an account')
    const toggle = publicToggle(wrapper, 'course_conception')
    expect((toggle.element as HTMLInputElement).checked).toBe(false)

    await toggle.setValue(true)
    await flushPromises()

    expect((publicToggle(wrapper, 'course_conception').element as HTMLInputElement).checked).toBe(true)
    expect(mockedAxios.patch).toHaveBeenCalledWith('/features/feat-1', { public: true })
  })

  it('labels the choice in French', async () => {
    const wrapper = mountAsAdmin('fr')
    await flushPromises()

    expect(wrapper.text()).toContain('Visible sans compte')
  })
})
