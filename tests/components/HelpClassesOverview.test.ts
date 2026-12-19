/**
 * The classes overview help (#455): Mes classes covers every organisation,
 * shows the archived classes on request, and creates a class from its name,
 * its places and its groups.
 */
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { helpEn } from '../../src/locales/help/en'
import { helpFr } from '../../src/locales/help/fr'
import ClassesOverview from '../../src/components/Pages/Help/ClassesOverview.vue'

i18n.global.mergeLocaleMessage('en', helpEn)
i18n.global.mergeLocaleMessage('fr', helpFr)

async function pageText(locale: 'fr' | 'en') {
  setActivePinia(createPinia())
  i18n.global.locale.value = locale
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
  await router.push('/help/classes/overview')
  const wrapper = mount(ClassesOverview, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return wrapper.text()
}

describe('the classes overview help', () => {
  it.each([
    ['fr', ['toutes vos organisations', 'Afficher les classes archivées', 'Nombre de places', 'Groupes, un nom par ligne', 'seulement si', "n'avancent plus"],
      ['changez d\'organisation depuis le menu', '« Actives »', '« Toutes »', 'Membres maximum', 'Groupe parent', "Date d'expiration"]],
    ['en', ['all your organisations', 'Show the archived classes', 'Number of places', 'Groups, one name per line', 'only when', 'no longer move on'],
      ['switch organization from the menu', '"Active"', '"All"', 'Maximum members', 'Parent group', 'Expiration date']],
  ] as const)('in %s, describes Mes classes across organisations', async (locale, present, gone) => {
    const text = await pageText(locale)

    for (const phrase of present) expect(text).toContain(phrase)
    for (const old of gone) expect(text).not.toContain(old)
  })
})
