/**
 * The brand in the bars. Without a logo of its own, the instance shows the
 * Labinux logo, with its inverted version for dark mode in the page too: the
 * theme (data-theme, set for "auto" as well) shows one, so the toggle switches
 * it at once. An instance's own logo has no dark version and is shown alone.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import InstanceBrand from '../../src/components/Common/InstanceBrand.vue'
import { useBrandingStore } from '../../src/stores/branding'

describe('InstanceBrand', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it.each(['full', 'mark'] as const)('puts the Labinux %s in both versions, light and dark', (variant) => {
    const wrapper = mount(InstanceBrand, { props: { variant } })
    const light = wrapper.get('.instance-default--light').attributes('src')
    const dark = wrapper.get('.instance-default--dark').attributes('src')
    expect(light).toMatch(variant === 'full' ? /labinux-logo\.svg/ : /labinux-mark\.svg/)
    expect(dark).toMatch(variant === 'full' ? /labinux-logo-dark\.svg/ : /labinux-mark-dark\.svg/)
    expect(wrapper.get('.instance-brand').classes()).not.toContain('instance-brand--own')
  })

  it('shows an instance\'s own logo alone, marked as its own', () => {
    useBrandingStore().branding.logo_version = '3'
    const wrapper = mount(InstanceBrand, { props: { variant: 'mark' } })
    expect(wrapper.findAll('img')).toHaveLength(1)
    expect(wrapper.find('.instance-default--dark').exists()).toBe(false)
    expect(wrapper.get('.instance-brand').classes()).toContain('instance-brand--own')
  })
})
