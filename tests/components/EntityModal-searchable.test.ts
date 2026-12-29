/**
 * A searchable select in the entity form: the options load, typing narrows
 * them, and the one picked goes out with the form, shown by its name.
 */
import { describe, it, expect } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { mountEntityModal, createMockStore } from '../helpers/entityModalHelper'

const store = () => createMockStore({
  fieldList: new Map<string, any>([
    ['owner_id', { label: 'Owner', type: 'searchable-select', display: true, toBeSet: true, toBeEdited: true, required: false,
      optionsLoader: async () => [{ value: 'u1', label: 'Alex Martin' }, { value: 'u2', label: 'Sam Durand' }] }]
  ])
})

describe('EntityModal — searchable select', () => {
  it('narrows the loaded options as one types, and sends the one picked', async () => {
    const w = mountEntityModal({ visible: false, entityStore: store() })
    await w.setProps({ visible: true })
    await flushPromises()

    const input = w.get('input#owner_id')
    await input.trigger('focus')
    expect(w.findAll('[role="option"]').map(option => option.text())).toEqual(['Alex Martin', 'Sam Durand'])
    await input.setValue('sam')
    expect(w.findAll('[role="option"]').map(option => option.text())).toEqual(['Sam Durand'])
    await w.findAll('[role="option"]')[0].trigger('mousedown')
    expect((input.element as HTMLInputElement).value).toBe('Sam Durand')

    await w.get('.btn-primary').trigger('click')
    await nextTick()
    expect((w.emitted('submit')![0][0] as Record<string, any>).owner_id).toBe('u2')
  })
})
