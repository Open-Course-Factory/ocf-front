/**
 * Layout keys its page on the full path, so every navigation remounts it.
 * A route that declares keepMounted stays mounted while only its params
 * change: the template editor's first save replaces /new by the new id, and a
 * test session started from the wizard must survive it.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { defineComponent, h } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: {} })), post: vi.fn(), patch: vi.fn(),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))

import Layout from '../../src/components/Layout.vue'

let mounts = 0
const Page = defineComponent({ setup() { mounts++; return () => h('div', 'page') } })

async function mountAt(path: string) {
  setActivePinia(createPinia())
  mounts = 0
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/machine-templates/:id', name: 'MachineTemplateEditor', component: Page, meta: { keepMounted: true } },
      { path: '/plain/:id', name: 'Plain', component: Page }
    ]
  })
  await router.push(path)
  mount(Layout, {
    global: {
      plugins: [createTestI18n(), router],
      stubs: ['AdminNavMenu', 'MainNavMenu', 'PreferencesNavMenu', 'TopMenu', 'ImpersonationBanner', 'FeedbackButton', 'EmailVerificationBanner', 'InstanceBrand']
    }
  })
  await flushPromises()
  return router
}

describe('Layout — page key', () => {
  it('keeps a keepMounted page mounted when its id changes', async () => {
    const router = await mountAt('/machine-templates/new')
    await router.replace('/machine-templates/t-1')
    await flushPromises()
    expect(mounts).toBe(1)
  })

  it('remounts any other page on a new path, as before', async () => {
    const router = await mountAt('/plain/a')
    await router.push('/plain/b')
    await flushPromises()
    expect(mounts).toBe(2)
  })
})
