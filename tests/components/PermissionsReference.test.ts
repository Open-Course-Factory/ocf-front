import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('axios', () => ({
  default: {
    get: vi.fn().mockResolvedValue({
      data: {
        categories: [],
        entities: [
          {
            entity: 'GroupMember',
            create: { type: 'public' },
            read: { type: 'public' },
            update: { type: 'public' },
            delete: { type: 'admin_only' }
          }
        ]
      }
    })
  }
}))

import PermissionsReference from '../../src/components/Pages/Help/PermissionsReference.vue'

describe('PermissionsReference — entity CRUD table', () => {
  it('shows a member write the backend labels public as guarded by the entity hooks', async () => {
    setActivePinia(createPinia())
    const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
    await router.push('/help/account/permissions-reference')
    const wrapper = mount(PermissionsReference, { global: { plugins: [i18n, router] } })
    await flushPromises()

    const cells = wrapper.findAll('table tbody tr td').slice(1).map(td => td.text())
    expect(cells).toEqual([
      "Member, checked by the entity's hooks",
      'Any member',
      "Member, checked by the entity's hooks",
      'Admin only'
    ])
  })
})
