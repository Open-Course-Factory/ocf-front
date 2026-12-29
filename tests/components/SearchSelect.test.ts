/**
 * The form's one search field that offers a list to pick from: typing narrows
 * the list (the caller filters it), the arrows and Enter or a click pick.
 */
import { describe, it, expect, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import SearchSelect from '../../src/components/Common/SearchSelect.vue'

const OPTIONS = [{ id: 'a', name: 'Files' }, { id: 'b', name: 'Processes' }]

function mountSelect(props: Record<string, unknown> = {}) {
  return mount(SearchSelect, {
    props: { inputId: 'pick', query: '', options: OPTIONS, optionKey: (o: any) => o.id, optionLabel: (o: any) => o.name, noMatchText: 'No match', ...props },
    attrs: { 'aria-describedby': 'pick-help' }
  })
}

describe('SearchSelect', () => {
  it('lists the options once focused, and picks the one highlighted with the arrows and Enter', async () => {
    const wrapper = mountSelect()
    const input = wrapper.get('input#pick')
    expect(input.attributes('role')).toBe('combobox')
    expect(input.attributes('aria-describedby')).toBe('pick-help')

    await input.trigger('focus')
    expect(wrapper.findAll('[role="option"]').map(option => option.text())).toEqual(['Files', 'Processes'])
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-activedescendant')).toBe(wrapper.findAll('[role="option"]')[1].attributes('id'))
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('pick')).toEqual([[OPTIONS[1]]])
  })

  it('hands the typed text back, and picks an option on a click', async () => {
    const wrapper = mountSelect()
    await wrapper.get('input').setValue('fil')
    expect(wrapper.emitted('update:query')).toEqual([['fil']])
    await wrapper.findAll('[role="option"]')[0].trigger('mousedown')
    expect(wrapper.emitted('pick')).toEqual([[OPTIONS[0]]])
  })

  it('says when nothing matches, and that it is searching', async () => {
    const wrapper = mountSelect({ options: [], query: 'zz' })
    await wrapper.get('input').trigger('focus')
    expect(wrapper.get('[role="listbox"]').text()).toBe('No match')
    await wrapper.setProps({ searching: true, searchingText: 'Searching…' })
    expect(wrapper.get('[role="listbox"]').text()).toBe('Searching…')
  })
  it('opens its list in the page\'s flow and brings it into view, so a form\'s scroll never hides the options', async () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    const wrapper = mountSelect()
    await wrapper.get('input').trigger('focus')
    await flushPromises()

    expect(wrapper.get('[role="listbox"]').classes()).toContain('is-in-flow')
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })
  it('picks on Enter only while its list is open, and closes the list once it picks', async () => {
    const wrapper = mountSelect()
    const input = wrapper.get('input')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('pick')).toBeUndefined()

    await input.trigger('focus')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('pick')).toEqual([[OPTIONS[0]]])
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
  })
})
