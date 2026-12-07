/**
 * The relays that give machines in the browser the internet are run next to
 * the unkernel integration: pools, relays, and their connection log.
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

describe('admin nav — relays', () => {
  it('links the relay pools, the relays and their connections after the unkernel integration', () => {
    setActivePinia(createPinia())
    const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
    const wrapper = mount(AdminNavMenu, { props: { isMenuCollapsed: false }, global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })
    const routes = wrapper.findAllComponents(RouterLinkStub).map(link => String(link.props('to')))
    const unkernel = routes.indexOf('/admin/unkernel')
    expect(routes.slice(unkernel + 1, unkernel + 4)).toEqual([
      '/admin/local-machine-relay-pools',
      '/admin/local-machine-relays',
      '/admin/local-machine-relay-connections'
    ])
  })
})
