/**
 * The admin menu of board #460 (decision 2): "Tableau de bord" first, then
 * seven short sections. The bulk import page is gone (decision 4).
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ path: '/admin/users', fullPath: '/admin/users', query: {}, params: {}, meta: {} })
}))

import AdminNavMenu from '../../src/components/Menus/AdminNavMenu.vue'

function mountMenu() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(AdminNavMenu, { props: { isMenuCollapsed: false }, global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })
}

describe('admin nav — sections', () => {
  it('opens on the dashboard, then the seven sections', () => {
    const wrapper = mountMenu()

    expect(wrapper.findAllComponents(RouterLinkStub)[0].props('to')).toBe('/admin')
    expect(wrapper.findAll('.category-header').map(header => header.text())).toEqual([
      'Facturation', 'Comptes', 'Machines', 'Labs', 'Défis', 'Plateforme', 'Surveillance'
    ])
  })

  it('names the pages of a section shortly, in the board\'s order', () => {
    const wrapper = mountMenu()
    const accounts = wrapper.findAll('.category-header').find(header => header.text() === 'Comptes')!

    const items = accounts.element.parentElement!.querySelectorAll('.nav-menu-item')
    expect([...items].map(item => item.textContent?.trim())).toEqual(['Utilisateurs', 'Organisations', 'Sécurité'])
  })

  it('no longer offers the bulk import page', () => {
    const routes = mountMenu().findAllComponents(RouterLinkStub).map(link => String(link.props('to')))

    expect(routes).not.toContain('/admin/bulk-import')
  })
})
