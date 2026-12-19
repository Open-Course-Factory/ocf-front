/**
 * The class settings help (#455): one section per subject saved on its own,
 * the course days set there, groups managed from the Classes page, a group's
 * short settings, the archive dialog's words, and a delete that claims only
 * what Labinux does.
 */
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { helpEn } from '../../src/locales/help/en'
import { helpFr } from '../../src/locales/help/fr'
import ClassesSettings from '../../src/components/Pages/Help/ClassesSettings.vue'

i18n.global.mergeLocaleMessage('en', helpEn)
i18n.global.mergeLocaleMessage('fr', helpFr)

async function pageText(locale: 'fr' | 'en') {
  setActivePinia(createPinia())
  i18n.global.locale.value = locale
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
  await router.push('/help/classes/settings')
  const wrapper = mount(ClassesSettings, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return wrapper.text()
}

describe('the class settings help', () => {
  it.each([
    ['fr', ['Enregistrer', 'jours de formation', 'page Classes', 'Choisir les apprenants', 'Tous partent', 'Afficher les classes archivées', 'rouvre avec ses groupes', 'Ils gardent leur compte', "supprimez d'abord ses groupes"],
      ['Modifier le groupe', 'Membres maximum', 'sous-groupe', 'Tous partis', 'repli', 'avec ses assignations']],
    ['en', ['Save', 'course days', 'Classes page', 'Choose learners', 'All leave', 'Show the archived classes', 'reopens it with its groups', 'They keep their account', 'delete its groups first'],
      ['Edit group', 'Maximum members', 'sub-group', 'Mark all as left', 'fold', 'with its assignments']],
  ] as const)('in %s, describes the settings page in sections', async (locale, present, gone) => {
    const text = await pageText(locale)

    for (const phrase of present) expect(text).toContain(phrase)
    for (const old of gone) expect(text).not.toContain(old)
  })
})
