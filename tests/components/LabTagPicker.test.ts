/**
 * The lab editor's tags: the author picks them from the platform's list, puts
 * them in order, and the first one gives the lab its colours.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import LabTagPicker from '../../src/components/ScenarioEditor/LabTagPicker.vue'

const options = [
  { key: 'linux', name: 'Linux and shell', color: 'green' },
  { key: 'network', name: 'Networking', color: 'violet' },
  { key: 'security', name: 'Security', color: 'rose' }
]

function mountPicker(modelValue: string[]) {
  const wrapper = mount(LabTagPicker, {
    props: { modelValue, options, 'onUpdate:modelValue': (keys: string[]) => wrapper.setProps({ modelValue: keys }) },
    global: { plugins: [createTestI18n()] }
  })
  return wrapper
}
const chosen = (wrapper: ReturnType<typeof mountPicker>) => wrapper.findAll('[data-testid="lab-tag"]').map(tag => tag.get('.labinux-lab-tag-name').text())

describe('LabTagPicker', () => {
  it('shows the lab\'s tags in order, and offers only the others', () => {
    const wrapper = mountPicker(['network', 'linux'])

    expect(chosen(wrapper)).toEqual(['Networking', 'Linux and shell'])
    expect(wrapper.get('[data-testid="lab-tag-add"]').findAll('option').map(o => o.text()).slice(1)).toEqual(['Security'])
  })

  it('adds a tag at the end, puts one first, and removes one', async () => {
    const wrapper = mountPicker(['network'])

    await wrapper.get('[data-testid="lab-tag-add"]').setValue('security')
    expect(chosen(wrapper)).toEqual(['Networking', 'Security'])

    await wrapper.findAll('[data-testid="lab-tag-earlier"]')[0].trigger('click')
    expect(chosen(wrapper)).toEqual(['Security', 'Networking'])

    await wrapper.findAll('[data-testid="lab-tag-remove"]')[1].trigger('click')
    expect(chosen(wrapper)).toEqual(['Security'])
  })

  it('cannot move the first tag earlier, and says it gives the lab its colours', () => {
    const wrapper = mountPicker(['linux', 'network'])

    expect(wrapper.findAll('[data-testid="lab-tag"]')[0].find('[data-testid="lab-tag-earlier"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('The first tag gives the lab its colours.')
  })
})
