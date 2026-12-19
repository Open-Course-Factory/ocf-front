/**
 * The organisations help describes the organisation space as it is (board
 * 457): its pages, the import dialog of Membres, a plan read only, the
 * deletion in Réglages. The old tabs, the personal-to-team conversion and the
 * "Hérité" badge are gone from the product, so from the help too.
 */
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { helpEn } from '../../src/locales/help/en'
import { helpFr } from '../../src/locales/help/fr'
import AccountOrganizations from '../../src/components/Pages/Help/AccountOrganizations.vue'

i18n.global.mergeLocaleMessage('en', helpEn)
i18n.global.mergeLocaleMessage('fr', helpFr)

async function pageText(locale: 'fr' | 'en') {
  setActivePinia(createPinia())
  i18n.global.locale.value = locale
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
  await router.push('/help/organizations/overview')
  const wrapper = mount(AccountOrganizations, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return wrapper.text()
}

describe('the organisations help', () => {
  it.each([
    ['fr', ["Vue d'ensemble", 'Membres', 'Classes', 'Labs', 'Preuves de formation', 'Plan et usage', 'Réglages', 'Importer un fichier'],
      ['Sessions des apprenants', 'Abonnement', 'Hérité', 'organisation d\'équipe', 'Paramètres', 'Aperçu']],
    ['en', ['Overview', 'Members', 'Classes', 'Labs', 'Training records', 'Plan and usage', 'Settings', 'Import a file'],
      ['Learner Sessions', 'Subscription', 'Inherited', 'team organization', 'convert']],
  ] as const)('in %s, describes the pages of the space and none of the old tabs', async (locale, present, gone) => {
    const text = await pageText(locale)

    for (const name of present) expect(text).toContain(name)
    for (const old of gone) expect(text).not.toContain(old)
  })
})
