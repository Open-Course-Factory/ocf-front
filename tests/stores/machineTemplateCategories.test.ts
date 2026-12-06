/**
 * The machine template categories platform administrators manage: every page
 * that offers them lists them in their display order.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { data: [
      { id: 'c2', name: 'Database', display_order: 20 },
      { id: 'c1', name: 'Web', display_order: 10 },
      { id: 'c3', name: 'Networking', display_order: 20 }
    ], totalPages: 1 } })),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

import { useMachineTemplateCategoriesStore } from '../../src/stores/machineTemplateCategories'

describe('machine template categories store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('lists the categories in display order, by name when two share a place', async () => {
    const store = useMachineTemplateCategoriesStore()
    await store.loadCategories()
    expect(store.orderedCategories.map(c => c.name)).toEqual(['Web', 'Database', 'Networking'])
  })
})
