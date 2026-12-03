/**
 * The public help's frame (HelpPublic*.dc.html): a visitor from the website
 * gets the logo back to the site, the theme and language pills, and two ways
 * in instead of the app menu and the avatar.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ isAuthenticated: false }) }))

import i18n from '../../src/i18n'
import HelpPublicLayout from '../../src/components/Pages/HelpPublicLayout.vue'

async function mountLayout() {
  i18n.global.locale.value = 'fr'
  const page = { template: '<p>page</p>' }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: page }] })
  await router.push('/help-public')
  const wrapper = mount(HelpPublicLayout, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return wrapper
}

beforeEach(() => setActivePinia(createPinia()))

describe('HelpPublicLayout', () => {
  it('leads back to the website from the logo, and offers to log in or sign up', async () => {
    const layout = await mountLayout()

    expect(layout.get('header a[aria-label="Labinux, retour au site"]').attributes('href')).toBe('https://labinux.com')
    expect(layout.get('a[href="/login"]').text()).toBe('Se connecter')
    expect(layout.get('a[href="/register"]').text()).toBe('Créer un compte')
    expect(layout.find('nav.main-menu').exists()).toBe(false)
  })

  it('switches the language and the theme with the pills, not a flag list', async () => {
    const layout = await mountLayout()

    expect(layout.find('select').exists()).toBe(false)
    expect(layout.findAll('button').map(b => b.text())).toEqual(expect.arrayContaining(['FR', 'EN']))
    expect(layout.find('button[title="Thème sombre"]').exists()).toBe(true)
  })
})
