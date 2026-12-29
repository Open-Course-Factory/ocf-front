/**
 * The labs of a learning path as its author orders them: a numbered list,
 * each lab moved up or down or removed, and the labs left to add below.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'
import PathLabsPicker from '../../src/components/LearningPaths/PathLabsPicker.vue'

const LABS = [{ id: 'a', title: 'Files' }, { id: 'b', title: 'Permissions' }, { id: 'c', title: 'Processes' }]

// The form hands each change back, as EntityModal does through its field slot.
function mountPicker(modelValue: string[]) {
  const wrapper = mount(PathLabsPicker, {
    props: { modelValue, labs: LABS, 'onUpdate:modelValue': (ids: string[]) => wrapper.setProps({ modelValue: ids }) },
    global: { plugins: [createTestI18n()] },
    attachTo: document.body
  })
  return wrapper
}
const lastValue = (wrapper: ReturnType<typeof mountPicker>) => wrapper.emitted('update:modelValue')!.at(-1)![0]

describe('PathLabsPicker', () => {
  it('lists the labs numbered in their order, by title', () => {
    const wrapper = mountPicker(['b', 'a'])
    expect(wrapper.findAll('[data-testid="path-lab"]').map(row => row.text())).toEqual(['1Permissions', '2Files'])
  })

  it('moves a lab up or down, and keeps the first from going up and the last from going down', async () => {
    const wrapper = mountPicker(['a', 'b', 'c'])
    const rows = wrapper.findAll('[data-testid="path-lab"]')
    expect(rows[0].get('[data-testid="path-lab-up"]').attributes('disabled')).toBeDefined()
    expect(rows[2].get('[data-testid="path-lab-down"]').attributes('disabled')).toBeDefined()

    await rows[1].get('[data-testid="path-lab-up"]').trigger('click')
    expect(lastValue(wrapper)).toEqual(['b', 'a', 'c'])
    await wrapper.findAll('[data-testid="path-lab-down"]')[1].trigger('click')
    expect(lastValue(wrapper)).toEqual(['b', 'c', 'a'])
  })

  it('removes a lab, and adds one of the labs not on the path yet', async () => {
    const wrapper = mountPicker(['a', 'b'])
    await wrapper.findAll('[data-testid="path-lab-remove"]')[0].trigger('click')
    expect(lastValue(wrapper)).toEqual(['b'])

    const search = wrapper.get('[data-testid="path-lab-search"]')
    await search.trigger('focus')
    expect(wrapper.findAll('[role="option"]').map(option => option.text())).toEqual(['Files', 'Processes'])
    await search.setValue('proc')
    expect(wrapper.findAll('[role="option"]').map(option => option.text())).toEqual(['Processes'])
    await search.trigger('keydown', { key: 'Enter' })
    expect(lastValue(wrapper)).toEqual(['b', 'c'])
    expect((search.element as HTMLInputElement).value).toBe('')
  })

  it('keeps focus on the moved lab\'s button, and says where the lab now stands', async () => {
    const wrapper = mountPicker(['a', 'b', 'c'])
    await wrapper.findAll('[data-testid="path-lab-down"]')[1].trigger('click')
    await nextTick()

    expect(lastValue(wrapper)).toEqual(['a', 'c', 'b'])
    // Now last, the lab cannot go down: focus moves to its other arrow.
    expect(document.activeElement).toBe(wrapper.findAll('[data-testid="path-lab-up"]')[2].element)
    expect(wrapper.get('[aria-live="polite"]').text()).toBe('Permissions: position 3 of 3')
    wrapper.unmount()
  })

  it('keeps the search field once every lab is on the path, so its label still has a target', () => {
    const search = mountPicker(['a', 'b', 'c']).get('[data-testid="path-lab-search"]')
    expect(search.attributes('disabled')).toBeDefined()
  })

  it('names a lab it cannot find by its id, so the author can still remove it', () => {
    expect(mountPicker(['gone']).get('[data-testid="path-lab"]').text()).toContain('gone')
  })
})
