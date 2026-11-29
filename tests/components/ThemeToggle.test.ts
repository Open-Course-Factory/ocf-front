/**
 * The theme toggle applies the choice at once, and saves it to the settings
 * of a signed-in user, which Layout reapplies on every load. A visitor
 * without an account keeps it in this browser only.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const setTheme = vi.fn()
const updateSettings = vi.fn().mockResolvedValue({})
let signedIn = false

vi.mock('../../src/composables/useTheme', () => ({ useTheme: () => ({ currentTheme: { value: 'light' }, setTheme }) }))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ isAuthenticated: signedIn }) }))
vi.mock('../../src/stores/userSettings', () => ({ useUserSettingsStore: () => ({ updateSettings }) }))

import ThemeToggle from '../../src/components/UI/ThemeToggle.vue'

function pickDark() {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const wrapper = mount(ThemeToggle, { global: { plugins: [i18n] } })
  return wrapper.findAll('button')[1].trigger('click')
}

describe('ThemeToggle', () => {
  beforeEach(() => vi.clearAllMocks())

  it('saves a signed-in user\'s choice to their settings', async () => {
    signedIn = true
    await pickDark()
    expect(setTheme).toHaveBeenCalledWith('dark')
    expect(updateSettings).toHaveBeenCalledWith({ theme: 'dark' })
  })

  it('keeps a visitor\'s choice in the browser only', async () => {
    signedIn = false
    await pickDark()
    expect(setTheme).toHaveBeenCalledWith('dark')
    expect(updateSettings).not.toHaveBeenCalled()
  })
})
