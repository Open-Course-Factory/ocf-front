/**
 * The import help describes the dialog of Membres as the user decided it (#457):
 * one CSV of people, opened by managers, checked first, nothing imported while
 * a line is wrong, the passwords offered once in name,email,password order.
 * The class is chosen in the dialog, or the dialog is opened from the class's
 * Learners page with the class already chosen.
 */
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { helpEn } from '../../src/locales/help/en'
import { helpFr } from '../../src/locales/help/fr'
import BulkImport from '../../src/components/Pages/Help/BulkImport.vue'

i18n.global.mergeLocaleMessage('en', helpEn)
i18n.global.mergeLocaleMessage('fr', helpFr)

async function pageText(locale: 'fr' | 'en') {
  setActivePinia(createPinia())
  i18n.global.locale.value = locale
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
  await router.push('/help/organizations/bulk-import')
  const wrapper = mount(BulkImport, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return wrapper.text()
}

describe('the import help', () => {
  it.each([
    ['fr', ['Importer un fichier', 'Membres', 'responsables', "n'importe rien", 'name, email, password', 'Les ajouter à la classe', "La page Apprenants d'une classe", "membres de l'organisation"],
      ['group_name', 'user_email', 'Mettre à jour', 'trois', 'Groupe cible', 'Valider & importer', 'Bientôt']],
    ['en', ['Import a file', 'Members', 'managers', 'imports nothing', 'name, email, password', 'Add them to the class', "A class's Learners page", 'members of the organization'],
      ['group_name', 'user_email', 'Update existing', 'three', 'Target group', 'Validate & import', 'Soon']],
  ] as const)('in %s, describes the one-file dialog of Membres', async (locale, present, gone) => {
    const text = await pageText(locale)

    for (const phrase of present) expect(text).toContain(phrase)
    for (const old of gone) expect(text).not.toContain(old)
  })
})
