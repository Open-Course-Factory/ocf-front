/**
 * The classes-and-groups help (board 457, decision 9) describes the Classes
 * page of an organisation and the rules of its groups, not the Groupes and
 * hierarchy pages, which are gone.
 */
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { helpEn } from '../../src/locales/help/en'
import { helpFr } from '../../src/locales/help/fr'
import GroupManagement from '../../src/components/Pages/Help/GroupManagement.vue'

i18n.global.mergeLocaleMessage('en', helpEn)
i18n.global.mergeLocaleMessage('fr', helpFr)

async function pageText(locale: 'fr' | 'en') {
  setActivePinia(createPinia())
  i18n.global.locale.value = locale
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
  await router.push('/help/groups/management')
  const wrapper = mount(GroupManagement, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return wrapper.text()
}

describe('the classes and groups help', () => {
  it.each([
    ['fr', ['Classes', 'Ajouter un groupe', 'Choisir les apprenants', 'plusieurs groupes de la classe', 'Linux B3 › Groupe A', 'deux niveaux', 'ne change jamais d\'organisation'],
      ['Hiérarchie', 'page Groupes', 'glisser', 'Déplacer']],
    ['en', ['Classes', 'Add a group', 'Choose the learners', 'several groups of the class', 'Linux B3 › Groupe A', 'two levels', 'never changes organisation'],
      ['Hierarchy', 'Groups page', 'drag', 'Move learners']],
  ] as const)('in %s, describes the Classes page and the rules of groups', async (locale, present, gone) => {
    const text = await pageText(locale)

    for (const phrase of present) expect(text).toContain(phrase)
    for (const old of gone) expect(text).not.toContain(old)
  })
})
