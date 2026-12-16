/**
 * The help pages on the shared frame. A visitor reads the same text, but a
 * button that opens the app is gone, and every link stays in the public help.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ isEnabled: () => true })
}))

import i18n from '../../src/i18n'
import { helpFr } from '../../src/locales/help/fr'
import { registerAllHelp } from '../../src/help'
import AccountBilling from '../../src/components/Pages/Help/AccountBilling.vue'
import ScenarioGettingStarted from '../../src/components/Pages/Help/ScenarioGettingStarted.vue'

async function mountBilling(root: '/help' | '/help-public') {
  i18n.global.locale.value = 'fr'
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
  await router.push(`${root}/account/billing`)
  const wrapper = mount(AccountBilling, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return wrapper
}

const appLinks = (wrapper: Awaited<ReturnType<typeof mountBilling>>) =>
  wrapper.findAll('a[href^="/"]').map(a => a.attributes('href')!).filter(href => !href.startsWith('/help'))

i18n.global.mergeLocaleMessage('fr', helpFr)

beforeEach(() => {
  setActivePinia(createPinia())
  registerAllHelp()
})

describe('a help page', () => {
  it('offers the buttons that open the app to a signed-in reader', async () => {
    expect(appLinks(await mountBilling('/help'))).toEqual(['/invoices', '/billing-addresses', '/payment-methods'])
  })

  it('keeps the text but drops those buttons for a visitor', async () => {
    const page = await mountBilling('/help-public')

    expect(appLinks(page)).toEqual([])
    expect(page.text()).toContain('Factures')
  })
})

describe('getting started with labs', () => {
  async function mountGettingStarted() {
    i18n.global.locale.value = 'fr'
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
    await router.push('/help/labs/getting-started')
    const wrapper = mount(ScenarioGettingStarted, { global: { plugins: [router, i18n] } })
    await flushPromises()
    return wrapper
  }

  it('shows each button name as a label, not as plain words', async () => {
    const page = await mountGettingStarted()

    const labels = page.findAll('.ocf-ui-label').map(label => label.text())
    expect(labels).toEqual(expect.arrayContaining(['Vérifier', 'Lancer', 'Annuler', "J'ai lu, suivant", 'Relancer la préparation']))
    expect(page.text()).not.toContain('[[')
  })

  it('warns once, about abandoning a lab, and gives each ending its status badge', async () => {
    const page = await mountGettingStarted()

    expect(page.findAll('[role="note"]').map(note => note.text())).toEqual([
      expect.stringContaining('Abandonner la tentative, en haut à droite, met fin à l\'exécution pour de bon')
    ])
    expect(page.get('[role="note"] strong').text()).toBe('Abandonner la tentative')
    expect(page.find('[role="note"] .ocf-ui-label').exists()).toBe(false)
    expect(page.findAll('.step-card .badge').map(badge => badge.text())).toEqual(['Terminée', 'Abandonnée', 'Expirée'])
  })
})
