/**
 * The labs of a learning path as its author orders them: a numbered list,
 * each lab moved up or down or removed, and the labs left to add below.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import PathLabsPicker from '../../src/components/LearningPaths/PathLabsPicker.vue'

const LABS = [{ id: 'a', title: 'Files' }, { id: 'b', title: 'Permissions' }, { id: 'c', title: 'Processes' }]

function mountPicker(modelValue: string[]) {
  return mount(PathLabsPicker, { props: { modelValue, labs: LABS }, global: { plugins: [createTestI18n()] } })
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
    await rows[1].get('[data-testid="path-lab-down"]').trigger('click')
    expect(lastValue(wrapper)).toEqual(['a', 'c', 'b'])
  })

  it('removes a lab, and adds one of the labs not on the path yet', async () => {
    const wrapper = mountPicker(['a', 'b'])
    await wrapper.findAll('[data-testid="path-lab-remove"]')[0].trigger('click')
    expect(lastValue(wrapper)).toEqual(['b'])

    const add = wrapper.get('[data-testid="path-lab-add"]')
    expect(add.findAll('option').map(option => option.text()).slice(1)).toEqual(['Processes'])
    await add.setValue('c')
    expect(lastValue(wrapper)).toEqual(['a', 'b', 'c'])
  })

  it('names a lab it cannot find by its id, so the author can still remove it', () => {
    expect(mountPicker(['gone']).get('[data-testid="path-lab"]').text()).toContain('gone')
  })
})
