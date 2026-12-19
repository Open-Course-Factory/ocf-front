/*
 * Open Course Factory - Front
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { h, reactive } from 'vue'

// ---- Mocks (must be declared before component imports) ----

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() }
    }
  }
}))

const mockRouterPush = vi.fn().mockResolvedValue(undefined)
const mockRouterReplace = vi.fn().mockResolvedValue(undefined)
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: { edit: 't2' }, path: '/themes' }),
  useRouter: () => ({ push: mockRouterPush, replace: mockRouterReplace })
}))

const showSuccessSpy = vi.fn()
const showErrorSpy = vi.fn()
const showConfirmSpy = vi.fn().mockResolvedValue(true)
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showError: showErrorSpy,
    showSuccess: showSuccessSpy,
    showConfirm: showConfirmSpy,
    showInfo: vi.fn(),
    showWarning: vi.fn()
  })
}))

vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({ userId: null, userRoles: [] })
}))

import axios from 'axios'
import Entity from '../../src/components/Pages/Entity.vue'
import appI18n from '../../src/i18n'
import { useBaseStore } from '../../src/stores/baseStore'

// Wrapped in reactive() to mirror the Pinia store proxy used in production:
// deleteEntity mutates `store.entities` in place (findIndex + splice), which
// must be tracked reactively.
function makeThemesStore() {
  const base = useBaseStore()
  const fieldList = new Map<string, any>([
    ['name', { label: 'Theme Name', type: 'input', display: true, toBeSet: true, toBeEdited: true }]
  ])
  return reactive({ ...base, fieldList })
}

function createTestI18n() {
  return createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false
  })
}

function mountEntity(store: any, entityName = 'themes') {
  return mount(Entity, {
    props: { entityName, entityStore: store },
    slots: {
      card: (slotProps: any) => h('span', { class: 'e-name' }, slotProps.entity?.name)
    },
    global: {
      plugins: [createTestI18n()],
      stubs: {
        EntityModal: { props: ['visible', 'entity'], template: '<div class="modal-stub" :data-visible="String(visible)" :data-entity="entity?.id"></div>' },
        EntityCard: true,
        EmptyState: true
      }
    }
  })
}

function cursorPage(data: any[], extra: Record<string, any> = {}) {
  return { data: { data, nextCursor: null, hasMore: false, total: data.length, ...extra } }
}

/**
 * A link from another page opens one entity's edit dialog: "Modifier le plan"
 * on the plan health page points at /admin/subscription-plans?edit=<id>.
 */
describe('Entity.vue — opening an entity from a link', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    ;(axios.get as any).mockResolvedValue(cursorPage([{ id: 't1', name: 'Nord' }, { id: 't2', name: 'Sud' }]))
  })

  it('opens the edit dialog of the entity named by ?edit', async () => {
    const wrapper = mountEntity(makeThemesStore())
    await flushPromises()

    const modal = wrapper.get('.modal-stub')
    expect(modal.attributes('data-visible')).toBe('true')
    expect(modal.attributes('data-entity')).toBe('t2')
  })
})
