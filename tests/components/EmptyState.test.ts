import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { FlaskConical, Plus } from 'lucide-vue-next'
import EmptyState from '../../src/components/Common/EmptyState.vue'

const mountState = (props: Record<string, unknown> = {}) =>
  mount(EmptyState, { props: { title: 'Nothing here', description: 'Add one.', ...props } })

describe('EmptyState', () => {
  it('draws the icon it is given, and an inbox without one', () => {
    expect(mountState({ icon: FlaskConical }).find('.empty-state-page-icon svg').classes()).toContain('lucide-flask-conical')
    expect(mountState().find('.empty-state-page-icon svg').classes()).toContain('lucide-inbox')
  })

  it('draws the action icon in the action button', () => {
    const wrapper = mountState({ actionText: 'Add', actionIcon: Plus })
    expect(wrapper.find('.empty-state-page-action svg').classes()).toContain('lucide-plus')
  })
})
