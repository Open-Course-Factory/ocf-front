/**
 * An author files a template under one of the categories platform
 * administrators manage, or under none.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createTestI18n } from '../helpers/entityModalHelper'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(() => new Promise(() => {})),
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

import TemplateBaseStep from '../../src/components/MachineTemplates/TemplateBaseStep.vue'
import { useMachineTemplateCategoriesStore } from '../../src/stores/machineTemplateCategories'
import { newTemplateDraft } from '../../src/utils/machineTemplateDraft'

describe('TemplateBaseStep category', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('offers no category, then the categories in display order, and files the template under the chosen one', async () => {
    useMachineTemplateCategoriesStore().entities.push(
      { id: 'c-db', name: 'Database', display_order: 2 },
      { id: 'c-web', name: 'Web', display_order: 1 }
    )
    const draft = newTemplateDraft()
    const wrapper = mount(TemplateBaseStep, {
      props: { draft, distributions: [] },
      global: { plugins: [createTestI18n()] }
    })

    const select = wrapper.get('[data-testid="template-category"]')
    expect(select.findAll('option').map(o => o.text())).toEqual(['No category', 'Web', 'Database'])
    await select.setValue('c-db')
    expect(draft.category_id).toBe('c-db')
    await select.findAll('option')[0].setSelected()
    expect(draft.category_id).toBeNull()
  })
})
