import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { Server } from 'lucide-vue-next'
import MachineTile from '../../src/components/Terminal/MachineTile.vue'

describe('MachineTile icon', () => {
  it('draws the lucide icon of a ready-made machine', () => {
    const wrapper = mount(MachineTile, { props: { title: 'Web server', icon: Server, selected: false } })

    expect(wrapper.find('.labinux-machine-tile-icon svg').classes()).toContain('lucide-server')
    expect(wrapper.find('.labinux-machine-tile-icon i').exists()).toBe(false)
  })

  it('draws a distribution by its brand mark, in its brand colour', () => {
    const wrapper = mount(MachineTile, { props: { title: 'Debian', brand: 'fab fa-debian', color: '#A80030', selected: true } })

    const mark = wrapper.find('.labinux-machine-tile-icon i')
    expect(mark.classes()).toEqual(['fab', 'fa-debian'])
    expect(mark.attributes('style')).toContain('color: #A80030')
    expect(wrapper.find('.labinux-machine-tile-icon svg').exists()).toBe(false)
  })
})
