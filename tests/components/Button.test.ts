import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { Plus } from 'lucide-vue-next'
import Button from '../../src/components/UI/Button.vue'

describe('Button', () => {
  it('draws the icon it is given beside the label', () => {
    const wrapper = mount(Button, { props: { icon: Plus }, slots: { default: 'Add' } })
    expect(wrapper.find('svg').classes()).toContain('lucide-plus')
    expect(wrapper.text()).toBe('Add')
  })
})
