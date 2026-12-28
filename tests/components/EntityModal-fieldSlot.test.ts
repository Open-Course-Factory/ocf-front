/**
 * A page draws a field the form has no control for (an ordered pick of labs)
 * in the slot named after it: the form keeps its label, and sends the value
 * the page's control sets.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import EntityModal from '../../src/components/Modals/EntityModal.vue'
import { createMockStore, createTestI18n } from '../helpers/entityModalHelper'

describe('EntityModal — a field drawn by the page', () => {
  it('shows the page control under the field label, and sends what it sets', async () => {
    setActivePinia(createPinia())
    const entityStore = createMockStore({
      fieldList: new Map<string, any>([
        ['scenario_ids', { label: 'Labs', type: 'ordered-ids', display: true, toBeSet: true, toBeEdited: true, defaultValue: [] }]
      ])
    })
    const w = mount(EntityModal, {
      props: { visible: false, entityStore, entityName: 'learning-paths' },
      slots: { 'field-scenario_ids': `<template #field-scenario_ids="{ value, update }">
        <button type="button" class="pick" @click="update([...value, 'lab-1'])">{{ value.length }} picked</button>
      </template>` },
      global: { plugins: [createTestI18n()] }
    })
    await w.setProps({ visible: true })
    await nextTick()

    expect(w.text()).toContain('Labs')
    await w.get('.pick').trigger('click')
    expect(w.get('.pick').text()).toBe('1 picked')
    await w.get('.btn-primary').trigger('click')
    await nextTick()
    expect((w.emitted('submit')![0][0] as Record<string, any>).scenario_ids).toEqual(['lab-1'])
  })
})
