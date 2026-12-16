/**
 * Over every page the help registers: each text exists in French and in
 * English, and no [[label]] mark reaches the reader.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ isEnabled: () => true })
}))

import i18n from '../../src/i18n'
import { helpEn } from '../../src/locales/help/en'
import { helpFr } from '../../src/locales/help/fr'
import { registerAllHelp } from '../../src/help'
import { useHelpRegistryStore } from '../../src/stores/helpRegistry'

i18n.global.mergeLocaleMessage('en', helpEn)
i18n.global.mergeLocaleMessage('fr', helpFr)

setActivePinia(createPinia())
registerAllHelp()
const pages = useHelpRegistryStore().sections.flatMap(section => section.items)

beforeEach(() => {
  setActivePinia(createPinia())
  registerAllHelp()
})

describe.each(['fr', 'en'] as const)('every help page in %s', locale => {
  it.each(pages.map(page => [page.route, page] as const))('%s has all its texts', async (route, page) => {
    const missing: string[] = []
    i18n.global.locale.value = locale
    i18n.global.setMissingHandler((_, key) => { missing.push(key) })
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
    await router.push(`/help/${route}`)

    const wrapper = mount((await page.component!()).default, { global: { plugins: [router, i18n] } })
    await flushPromises()

    expect(missing).toEqual([])
    // A shell example may hold [[:space:]]: only a mark starts with a letter.
    expect(wrapper.text()).not.toMatch(/\[\[\p{L}/u)
    expect(wrapper.find('h1').text()).not.toBe('')
  })
})
