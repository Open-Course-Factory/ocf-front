/**
 * The language toggle, both variants. A signed-in user's choice is saved to
 * their settings, which Layout and Login reapply on every load (or the toggle
 * reverted on the next page). A visitor's choice stays in this browser.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { getSavedLocale, saveLocale } from '../../src/services/core/storage'

const updateSettings = vi.fn().mockResolvedValue({})
let signedIn = false

vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ isAuthenticated: signedIn }) }))
vi.mock('../../src/stores/userSettings', () => ({ useUserSettingsStore: () => ({ updateSettings }) }))

import LanguageSelector from '../../src/components/UI/LanguageSelector.vue'

// As the app boots: the language this browser saved.
function mountSelector(variant: 'select' | 'segmented') {
  const i18n = createI18n({ legacy: false, locale: getSavedLocale(), messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(LanguageSelector, { props: { variant }, global: { plugins: [i18n] } })
}

describe('LanguageSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('saves a signed-in user\'s choice to their settings, from the pills', async () => {
    signedIn = true
    saveLocale('fr')
    const wrapper = mountSelector('segmented')
    await wrapper.findAll('button').find(b => b.text() === 'EN')!.trigger('click')
    expect(updateSettings).toHaveBeenCalledWith({ preferred_language: 'en' })
  })

  it('saves a signed-in user\'s choice to their settings, from the list', async () => {
    signedIn = true
    const wrapper = mountSelector('select')
    await wrapper.get('select').setValue('fr')
    expect(updateSettings).toHaveBeenCalledWith({ preferred_language: 'fr' })
  })

  it('keeps a visitor\'s choice in the browser, where the next load finds it', async () => {
    signedIn = false
    saveLocale('fr')
    await mountSelector('segmented').findAll('button').find(b => b.text() === 'EN')!.trigger('click')
    expect(updateSettings).not.toHaveBeenCalled()

    const again = mountSelector('segmented')
    expect(again.findAll('button').find(b => b.text() === 'EN')!.attributes('aria-pressed')).toBe('true')
  })
})
