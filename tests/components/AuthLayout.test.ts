/**
 * The frame of the sign-in and account pages (board 452, decisions 1 to 3):
 * the public bar, one card, the way back to the website under it. A form's
 * error takes the place of the line under the title, so nothing moves.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../../src/composables/useLocale', () => ({
  useLocale: () => ({
    currentLocale: { value: 'fr' },
    supportedLocales: ['fr', 'en'],
    setLocale: vi.fn(),
    getLocaleInfo: (code: string) => ({ name: code })
  })
}))

import { COMPANY } from '../../src/config/company'
import AuthLayout from '../../src/components/Auth/AuthLayout.vue'

function mountLayout(props: Record<string, unknown>) {
  setActivePinia(createPinia())
  return mount(AuthLayout, {
    props,
    slots: { default: '<form data-testid="page-form"></form>' },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', missingWarn: false, fallbackWarn: false })],
      stubs: { InstanceBrand: true, 'router-link': true, 'router-view': true }
    }
  })
}

describe('AuthLayout', () => {
  it('shows the title, the line under it and the page in one card', () => {
    const wrapper = mountLayout({ title: 'Connexion à Labinux', lead: 'Retrouvez vos labs.' })

    expect(wrapper.find('h1').text()).toBe('Connexion à Labinux')
    expect(wrapper.find('[data-testid="auth-lead"]').text()).toBe('Retrouvez vos labs.')
    expect(wrapper.find('[data-testid="page-form"]').exists()).toBe(true)
  })

  it('puts the error in place of the line under the title', () => {
    const wrapper = mountLayout({ title: 'Connexion à Labinux', lead: 'Retrouvez vos labs.', error: 'Réessayez.' })

    const error = wrapper.find('[data-testid="auth-error"]')
    expect(error.attributes('role')).toBe('alert')
    expect(error.text()).toBe('Réessayez.')
    expect(wrapper.find('[data-testid="auth-lead"]').exists()).toBe(false)
  })

  it('offers the theme, the language, and the way back to the website', () => {
    const wrapper = mountLayout({ title: 'Connexion à Labinux' })

    expect(wrapper.find('[role="group"][aria-label="Thème"]').exists()).toBe(true)
    expect(wrapper.find('[role="group"][aria-label="Langue"]').exists()).toBe(true)
    const back = wrapper.find('[data-testid="auth-site-link"]')
    expect(back.attributes('href')).toBe(COMPANY.website)
    expect(back.text()).toBe('Retour au site labinux.com')
  })

  it('leaves out the help page\'s sign-in buttons', () => {
    const wrapper = mountLayout({ title: 'Connexion à Labinux' })

    expect(wrapper.text()).not.toContain('Créer un compte')
  })
})
