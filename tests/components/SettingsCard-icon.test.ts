import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { Trophy } from 'lucide-vue-next'
import SettingsCard from '../../src/components/UI/SettingsCard.vue'

describe('SettingsCard icon', () => {
  it('draws the lucide icon it is given before the title', () => {
    const wrapper = mount(SettingsCard, { props: { title: 'Current challenge', icon: Trophy } })

    expect(wrapper.find('h2 svg').classes()).toContain('lucide-trophy')
    expect(wrapper.find('h2').text()).toBe('Current challenge')
  })

  it('draws no icon when none is given', () => {
    const wrapper = mount(SettingsCard, { props: { title: 'Current challenge' } })

    expect(wrapper.find('h2 svg').exists()).toBe(false)
  })
})
