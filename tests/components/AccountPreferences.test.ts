/**
 * Préférences (board 458): one page that saves each change at once and says
 * "Enregistré" in a slot that is always there. A failed save never says
 * "Enregistré". The time zone select says what dates actually use: ocf-core
 * saves 'UTC' as every user's default and dates read it as "not chosen", so it
 * shows "Automatic" and no UTC is offered. The home page select shows the page
 * the app opens, even when the stored one is no longer on offer.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'
import { COMMON_TIMEZONES } from '../../src/utils/formatters'

const store = reactive({
  settings: { preferred_language: 'fr', timezone: 'UTC', theme: 'light', default_landing_page: '/terminal-creation' } as Record<string, any>,
  availableLanguages: [{ value: 'en', label: 'English' }, { value: 'fr', label: 'Français' }],
  availableTimezones: COMMON_TIMEZONES,
  availablePages: [{ value: '/welcome', label: 'Accueil' }, { value: '/my-machines', label: 'Mes machines' }, { value: '/my-classes', label: 'Mes classes' }],
  updateSettings: vi.fn(async () => undefined),
})
const setLocale = vi.fn()
const setTheme = vi.fn()

vi.mock('../../src/stores/userSettings', () => ({ useUserSettingsStore: () => store }))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userDisplayName: 'Claire Martin', userEmail: 'claire@example.com' }) }))
vi.mock('../../src/stores/teacherGroups', () => ({ useTeacherGroupsStore: () => ({ ensureLoaded: vi.fn(), managesClassInCurrentOrganization: false }) }))
vi.mock('../../src/stores/organizations', () => ({ useOrganizationsStore: () => ({ currentOrganization: { id: 'o1' } }) }))
vi.mock('../../src/composables/useLocale', () => ({ useLocale: () => ({ setLocale }) }))
vi.mock('../../src/composables/useTheme', () => ({ useTheme: () => ({ setTheme }) }))

import i18n from '../../src/i18n'
import AccountPreferences from '../../src/components/Pages/AccountPreferences.vue'

async function mountPage() {
  i18n.global.locale.value = 'fr'
  const wrapper = mount(AccountPreferences, { global: { plugins: [i18n] } })
  await flushPromises()
  return wrapper
}

const status = (w: Awaited<ReturnType<typeof mountPage>>) => w.get('[data-testid="prefs-status"]').text()

describe('AccountPreferences', () => {
  beforeEach(() => {
    store.settings = { preferred_language: 'fr', timezone: 'UTC', theme: 'light', default_landing_page: '/terminal-creation' }
    store.updateSettings.mockReset().mockResolvedValue(undefined)
    setLocale.mockClear()
    setTheme.mockClear()
  })

  it('shows the profile, read-only', async () => {
    const w = await mountPage()
    expect(w.get('[data-testid="prefs-name"]').text()).toBe('Claire Martin')
    expect(w.get('[data-testid="prefs-email"]').text()).toBe('claire@example.com')
  })

  it('saves a change at once and says so, in a slot that was already there', async () => {
    const w = await mountPage()
    expect(w.find('[data-testid="prefs-status"]').exists(), 'the slot is reserved before any save').toBe(true)
    expect(status(w)).toBe('')

    await w.get('[data-testid="prefs-compact"]').setValue(true)
    await flushPromises()

    expect(store.updateSettings).toHaveBeenCalledWith({ compact_mode: true })
    expect(status(w)).toBe('Enregistré')
  })

  it('never says "Enregistré" when the save failed, and shows the language as it was', async () => {
    store.updateSettings.mockRejectedValue(new Error('500'))
    const w = await mountPage()

    await w.get('[data-testid="prefs-language"]').setValue('en')
    await flushPromises()

    expect(status(w)).toBe("Le changement n'a pas pu être enregistré")
    expect(setLocale).not.toHaveBeenCalled()
    expect((w.get('[data-testid="prefs-language"]').element as HTMLSelectElement).value, 'the control shows what is saved').toBe('fr')
  })

  it('applies the language and the theme through the same setters as the top bar', async () => {
    const w = await mountPage()

    await w.get('[data-testid="prefs-language"]').setValue('en')
    await flushPromises()
    expect(setLocale).toHaveBeenCalledWith('en')

    const dark = w.findAll('[data-testid="prefs-theme"] button')[1]
    await dark.trigger('click')
    await flushPromises()
    expect(store.updateSettings).toHaveBeenCalledWith({ theme: 'dark' })
    expect(setTheme).toHaveBeenCalledWith('dark')
  })

  it('shows the backend default UTC as Automatic and never offers UTC', async () => {
    const w = await mountPage()
    const select = w.get('[data-testid="prefs-timezone"]')
    expect((select.element as HTMLSelectElement).selectedOptions[0]?.textContent).toContain("Celui de l'ordinateur")
    const values = select.findAll('option').map(o => o.attributes('value'))
    expect(values).not.toContain('UTC')
    expect(values).toContain('Europe/Paris')
  })

  it('saves Automatic as an empty zone', async () => {
    store.settings = { ...store.settings, timezone: 'Europe/Paris' }
    const w = await mountPage()
    await w.get('[data-testid="prefs-timezone"]').setValue('')
    await flushPromises()
    expect(store.updateSettings).toHaveBeenCalledWith({ timezone: '' })
  })

  it('shows the page that opens when the stored one is not on offer', async () => {
    const w = await mountPage()
    expect((w.get('[data-testid="prefs-home"]').element as HTMLSelectElement).value).toBe('/welcome')
  })
})
