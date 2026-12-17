/**
 * The app bar's tools, as the help boards draw them: the theme and the
 * language are pills, the same ones as the lab bar, not a flag list.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { getSavedLocale, saveLocale } from '../../src/services/core/storage'

let userRoles: string[] = []
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ isAuthenticated: false, userRoles }) }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))

import { useAdminViewMode } from '../../src/composables/useAdminViewMode'
import TopMenu from '../../src/components/Menus/TopMenu.vue'

function mountTopMenu() {
  const i18n = createI18n({ legacy: false, locale: getSavedLocale(), messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(TopMenu, {
    global: { plugins: [createPinia(), i18n], stubs: { AccountMenu: true, InstanceBrand: true, BetaBadge: true } }
  })
}

const pill = (wrapper: ReturnType<typeof mountTopMenu>, name: string) =>
  wrapper.findAll('button').find(b => b.text() === name || b.attributes('title') === name)!

describe('TopMenu', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    userRoles = []
    useAdminViewMode().resetViewMode()
    saveLocale('fr')
    document.documentElement.removeAttribute('data-theme')
  })

  it('switches the language with the FR/EN pills, and has no flag list', async () => {
    const wrapper = mountTopMenu()

    expect(wrapper.find('select').exists()).toBe(false)
    await pill(wrapper, 'EN').trigger('click')

    expect(pill(wrapper, 'EN').attributes('aria-pressed')).toBe('true')
    expect(pill(wrapper, 'FR').attributes('aria-pressed')).toBe('false')
  })

  it('switches the theme with the light/dark/auto pills', async () => {
    const wrapper = mountTopMenu()

    await pill(wrapper, 'Thème sombre').trigger('click')

    expect(pill(wrapper, 'Thème sombre').attributes('aria-pressed')).toBe('true')
    expect(pill(wrapper, 'Thème clair').attributes('aria-pressed')).toBe('false')
  })

  it('reads FR before EN, as the boards draw the pills', () => {
    const wrapper = mountTopMenu()

    const languages = wrapper.findAll('button').map(b => b.text()).filter(text => text === 'FR' || text === 'EN')
    expect(languages).toEqual(['FR', 'EN'])
  })

  // It used to float over the bottom right corner, where rows have their button.
  it('holds the feedback button, which opens the form', async () => {
    const wrapper = mountTopMenu()

    await wrapper.find('[data-testid="feedback-open"]').trigger('click')

    expect(wrapper.findComponent({ name: 'FeedbackModal' }).props('visible')).toBe(true)
  })

  it('tells an administrator that the user view is on, and leaves it on a click', async () => {
    userRoles = ['administrator']
    const wrapper = mountTopMenu()
    expect(wrapper.find('[data-testid="leave-user-view"]').exists()).toBe(false)

    useAdminViewMode().setViewAsStandardUser(true)
    await wrapper.vm.$nextTick()
    const marker = wrapper.get('[data-testid="leave-user-view"]')
    expect(marker.text()).toBe('Vue utilisateur')

    await marker.trigger('click')

    expect(useAdminViewMode().viewAsStandardUser.value).toBe(false)
    expect(wrapper.find('[data-testid="leave-user-view"]').exists()).toBe(false)
  })

  it('says nothing of it to a member whose browser kept the setting', () => {
    userRoles = ['member']
    useAdminViewMode().setViewAsStandardUser(true)

    expect(mountTopMenu().find('[data-testid="leave-user-view"]').exists()).toBe(false)
  })
})
