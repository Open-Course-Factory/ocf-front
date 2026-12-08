/**
 * EntityCard — a select field shows the label of its option, not the stored value.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import EntityCard from '../../src/components/Cards/EntityCard.vue'
import i18n from '../../src/i18n'

describe('EntityCard — select fields', () => {
  it('shows the option label of a select field', () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const fieldList = new Map<string, any>([
      ['kind', { key: 'kind', name: 'Kind', type: 'select', display: true, options: [
        { value: 'course', text: 'Course' },
        { value: 'challenge', text: 'Challenge' },
      ] }],
    ])

    const wrapper = mount(EntityCard, {
      props: {
        entity: { name: 'Lab', kind: 'challenge' },
        entityStore: { $id: 'scenarios', fieldList } as any,
      },
      global: { plugins: [i18n, pinia] },
    })

    expect(wrapper.text()).toContain('Challenge')
    expect(wrapper.text()).not.toContain('challenge')
  })
})
