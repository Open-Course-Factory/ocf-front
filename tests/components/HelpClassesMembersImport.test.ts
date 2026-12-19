/**
 * The class members help sends a whole class's import to where it is now: the
 * "Importer un fichier" dialog of Membres, one file, the class chosen in it
 * (user decision on #457). The old import page and its three files are gone.
 */
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { helpEn } from '../../src/locales/help/en'
import { helpFr } from '../../src/locales/help/fr'
import ClassesMembers from '../../src/components/Pages/Help/ClassesMembers.vue'

i18n.global.mergeLocaleMessage('en', helpEn)
i18n.global.mergeLocaleMessage('fr', helpFr)

async function pageText(locale: 'fr' | 'en') {
  setActivePinia(createPinia())
  i18n.global.locale.value = locale
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
  await router.push('/help/classes/members')
  const wrapper = mount(ClassesMembers, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return wrapper.text()
}

describe('importing a whole class, in the class members help', () => {
  it.each([
    ['fr', ['Membres', 'Importer un fichier', 'Les ajouter à la classe', 'Importer des membres', "membres de l'organisation", 'La page Apprenants de la classe propose aussi'],
      ['Importation groupée', 'trois fichiers', 'CSV des groupes', 'Mettre à jour les utilisateurs existants', 'Groupe cible']],
    ['en', ['Members', 'Import a file', 'Add them to the class', 'Importing members', 'members of the organization', "The class's Learners page also offers"],
      ['Bulk import', 'three files', 'Groups CSV', 'Update existing users', 'Target group']],
  ] as const)('in %s, points to the import dialog of Membres with the class chosen', async (locale, present, gone) => {
    const text = await pageText(locale)

    for (const phrase of present) expect(text).toContain(phrase)
    for (const old of gone) expect(text).not.toContain(old)
  })
})
