/**
 * The admin and settings navs are the main nav's family: the folded rail shows
 * nothing but an icon, so every entry draws a lucide icon. Settings once lost
 * all of them (FontAwesome classes where the rail expected lucide).
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ path: '/', fullPath: '/', query: {}, params: {}, meta: {} })
}))

import PreferencesNavMenu from '../../src/components/Menus/PreferencesNavMenu.vue'
import AdminNavMenu from '../../src/components/Menus/AdminNavMenu.vue'

function mountMenu(menu: typeof PreferencesNavMenu | typeof AdminNavMenu) {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(menu, { props: { isMenuCollapsed: true }, global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })
}

describe('admin and settings navs', () => {
  it.each([['settings', PreferencesNavMenu], ['admin', AdminNavMenu]] as const)('the %s nav draws a lucide icon on every entry', (_name, menu) => {
    const wrapper = mountMenu(menu)
    const entries = [...wrapper.findAll('.nav-menu-item'), ...wrapper.findAll('.category-header')]
    expect(entries.length).toBeGreaterThan(0)
    for (const entry of entries) {
      expect(entry.find('svg.lucide').exists(), entry.text()).toBe(true)
      expect(entry.find('i').exists(), entry.text()).toBe(false)
    }
    expect(wrapper.find('.back-link svg.lucide').exists()).toBe(true)
  })
})
