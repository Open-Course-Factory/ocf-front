import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { Monitor } from 'lucide-vue-next'
import TabStrip from '../../src/components/Common/TabStrip.vue'

describe('TabStrip tab icon', () => {
  it('draws the lucide icon a tab carries, and none for a tab without one', () => {
    const wrapper = mount(TabStrip, {
      props: { modelValue: 'web', tabs: [{ key: 'web', label: 'web', icon: Monitor }, { key: 'notes', label: 'Notes' }] }
    })

    const [web, notes] = wrapper.findAll('[role="tab"]')
    expect(web.find('svg').classes()).toContain('lucide-monitor')
    expect(web.text()).toBe('web')
    expect(notes.find('svg').exists()).toBe(false)
  })
})
