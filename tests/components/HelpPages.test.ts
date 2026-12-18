/**
 * The help pages on the shared frame. A visitor reads the same text, but a
 * button that opens the app is gone, and every link stays in the public help.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

const switches = vi.hoisted(() => ({ on: true }))
vi.mock('../../src/composables/useFeatureFlags', async () => {
  const { computed } = await import('vue')
  return { useFeatureFlags: () => ({ isEnabled: () => switches.on, createReactiveFlag: () => computed(() => switches.on) }) }
})

import i18n from '../../src/i18n'
import { helpFr } from '../../src/locales/help/fr'
import { registerAllHelp } from '../../src/help'
import AccountBilling from '../../src/components/Pages/Help/AccountBilling.vue'
import ScenarioGettingStarted from '../../src/components/Pages/Help/ScenarioGettingStarted.vue'
import ScenarioCreation from '../../src/components/Pages/Help/ScenarioCreation.vue'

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
  switches.on = true
  setActivePinia(createPinia())
  registerAllHelp()
})

describe('a help page', () => {
  it('offers the buttons that open the app to a signed-in reader', async () => {
    expect(appLinks(await mountBilling('/help'))).toEqual(['/account/invoices', '/account/billing-addresses', '/account/payment-methods'])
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
    expect(labels).toEqual(expect.arrayContaining(['Vérifier', 'Commencer', 'Annuler', "J'ai lu, suivant", 'Relancer la préparation']))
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

describe('creating labs', () => {
  async function mountCreation() {
    i18n.global.locale.value = 'fr'
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
    await router.push('/help/labs/creation')
    const wrapper = mount(ScenarioCreation, { global: { plugins: [router, i18n] } })
    await flushPromises()
    return wrapper
  }
  const pictures = (page: Awaited<ReturnType<typeof mountCreation>>) =>
    page.findAll('img').map(img => img.attributes('src')!.split('/').at(-1)).filter(name => /editor|verify|library/.test(name!))

  it('describes the editor without machine settings while the switches are off', async () => {
    switches.on = false
    const page = await mountCreation()

    expect(page.text()).toContain('À gauche, le plan')
    expect(page.text()).toContain('Installation — le script')
    expect(pictures(page)).toEqual(['scenario-editor.png', 'scenario-step-library.png', 'scenario-verify-checks.png'])
  })

  it('describes the editor with the lab\'s machines once labs may have several', async () => {
    const page = await mountCreation()

    expect(page.text()).toContain('À gauche, les équipements')
    expect(page.text()).not.toContain('Installation — le script')
    expect(pictures(page)).toEqual(['scenario-editor-machines.png', 'scenario-step-library-machines.png', 'scenario-verify-checks-machines.png'])
  })
})
