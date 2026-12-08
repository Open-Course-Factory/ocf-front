/**
 * Everything about the public challenges sits under one admin menu entry:
 * the schedule, the mailing list, the e-mails sent and the statistics.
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

import AdminNavMenu from '../../src/components/Menus/AdminNavMenu.vue'

function mountMenu() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(AdminNavMenu, { props: { isMenuCollapsed: false }, global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })
}

describe('admin nav — challenges', () => {
  it('gathers the challenge pages under one "Défis" entry, schedule first, then their labs', async () => {
    const wrapper = mountMenu()
    const header = wrapper.findAll('.category-header').find(h => h.text() === 'Défis')!
    await header.trigger('click')
    const items = header.element.parentElement!.querySelectorAll('.nav-menu-item')
    expect([...items].map(i => i.textContent?.trim())).toEqual(['Calendrier', 'Labs de défi', 'Abonnés', 'E-mails envoyés', 'Statistiques'])
  })

  it('lists no challenge page among the labs any more', async () => {
    const wrapper = mountMenu()
    const header = wrapper.findAll('.category-header').find(h => h.text() === 'Scénarios')!
    await header.trigger('click')
    expect(header.element.parentElement!.textContent).not.toMatch(/Défis/)
  })
})
