/**
 * Tests for DropdownMenu — a generic design-system overflow menu (SSOT for the
 * ~4 hand-rolled row dropdowns, e.g. MachineHistory.vue). Owns the
 * open/close + outside-click logic ONE time so consumers don't re-implement it.
 *
 * Contract:
 *   Props: align?:'left'|'right' (default 'right').
 *   Slots: #trigger (optional; default = a `.btn-icon` button with a
 *          lucide `EllipsisVertical`); default slot = the menu items, exposed a slot
 *          prop { close } so items can close programmatically.
 *   Behavior:
 *     - clicking the trigger toggles open (@click.stop);
 *     - the menu renders only when open;
 *     - clicking OUTSIDE closes it (document listener + container ref .contains);
 *     - clicking any item INSIDE also closes it (the item's own @click still fires);
 *     - the menu is position: fixed under its trigger, so a table's overflow
 *       cannot clip it; align picks the trigger edge it anchors to, and it
 *       follows the trigger when the page or a container scrolls.
 *
 * CLASS NAMESPACING: generic names like `.dropdown-menu`/`.dropdown-item` have
 * collided with global rules (Bootstrap's `display: none` hid such a menu until
 * Bootstrap was removed). So the DS component namespaces its
 * classes under `ocf-`: `.ocf-dropdown` (container), `.ocf-dropdown-menu`,
 * and the item convention `.ocf-dropdown-item`
 * (consumers use `.ocf-dropdown-item` for their menu items). The trigger stays a
 * plain `.btn-icon` (a house class). The menu renders INSIDE the
 * component (no <body> teleport).
 *
 * No i18n: this DS primitive uses no t(); it mounts without an i18n plugin.
 */

import { describe, it, expect, vi } from 'vitest'
import { h } from 'vue'
import { mount } from '@vue/test-utils'

import DropdownMenu from '../../src/components/Common/DropdownMenu.vue'

describe('DropdownMenu', () => {
  it('hides the menu until the default trigger is clicked', async () => {
    const wrapper = mount(DropdownMenu, {
      slots: { default: '<button class="ocf-dropdown-item">Item A</button>' },
    })

    // Default trigger is a .btn-icon with the ellipsis icon.
    const trigger = wrapper.find('.btn-icon')
    expect(trigger.exists()).toBe(true)
    expect(trigger.find('svg.lucide-ellipsis-vertical').exists()).toBe(true)

    // Closed initially.
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(false)

    await trigger.trigger('click')
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(true)
    expect(wrapper.find('.ocf-dropdown-menu').text()).toContain('Item A')
  })

  it('toggles closed when the trigger is clicked again', async () => {
    const wrapper = mount(DropdownMenu, {
      slots: { default: '<button class="ocf-dropdown-item">X</button>' },
    })
    const trigger = wrapper.find('.btn-icon')
    await trigger.trigger('click')
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(true)
    await trigger.trigger('click')
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(false)
  })

  it('renders a custom #trigger slot instead of the default button', async () => {
    const wrapper = mount(DropdownMenu, {
      slots: {
        trigger: '<button class="my-trigger">Open</button>',
        default: '<button class="ocf-dropdown-item">Y</button>',
      },
    })
    // Custom trigger present; default .btn-icon NOT rendered.
    expect(wrapper.find('.my-trigger').exists()).toBe(true)
    expect(wrapper.find('.btn-icon').exists()).toBe(false)

    await wrapper.find('.my-trigger').trigger('click')
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(true)
  })

  it('fires the item handler AND closes the menu when an item is clicked', async () => {
    // Use a render-function slot that closes over a LOCAL vi.fn() — no reliance
    // on app globalProperties leaking into the slot scope.
    const onItem = vi.fn()
    const wrapper = mount(DropdownMenu, {
      attachTo: document.body,
      slots: {
        default: () => h('button', { class: 'ocf-dropdown-item action', onClick: onItem }, 'Do it'),
      },
    })

    await wrapper.find('.btn-icon').trigger('click')
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(true)

    await wrapper.find('.ocf-dropdown-item.action').trigger('click')

    // The item's own handler fired...
    expect(onItem).toHaveBeenCalledTimes(1)
    // ...and the menu auto-closed.
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(false)

    wrapper.unmount()
  })

  it('exposes a `close` slot prop so items can close programmatically', async () => {
    // Scoped render-function slot receives { close } and wires it to the item's
    // click handler directly — no global wiring needed.
    const wrapper = mount(DropdownMenu, {
      slots: {
        default: ({ close }: { close: () => void }) =>
          h('button', { class: 'ocf-dropdown-item prog', onClick: close }, 'Close me'),
      },
    })
    await wrapper.find('.btn-icon').trigger('click')
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(true)
    await wrapper.find('.ocf-dropdown-item.prog').trigger('click')
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(false)
  })

  it('closes when clicking outside the component', async () => {
    const wrapper = mount(DropdownMenu, {
      attachTo: document.body,
      slots: { default: '<button class="ocf-dropdown-item">Z</button>' },
    })
    await wrapper.find('.btn-icon').trigger('click')
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(true)

    // Dispatch a real click on the document body (outside the component).
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(false)
    wrapper.unmount()
  })

  it('anchors the menu under the trigger, to its right edge by default and its left edge when align="left"', async () => {
    const box = { top: 100, bottom: 130, left: 40, right: 80, width: 40, height: 30, x: 40, y: 100, toJSON: () => ({}) }
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(box as DOMRect)

    const right = mount(DropdownMenu, { slots: { default: '<span class="ocf-dropdown-item">a</span>' } })
    await right.find('.btn-icon').trigger('click')
    const rightStyle = (right.find('.ocf-dropdown-menu').element as HTMLElement).style
    expect(rightStyle.right).toBe(`${window.innerWidth - 80}px`)
    expect(rightStyle.top).toBe('134px')

    const left = mount(DropdownMenu, {
      props: { align: 'left' },
      slots: { default: '<span class="ocf-dropdown-item">a</span>' },
    })
    await left.find('.btn-icon').trigger('click')
    const leftStyle = (left.find('.ocf-dropdown-menu').element as HTMLElement).style
    expect(leftStyle.left).toBe('40px')
    expect(leftStyle.right).toBe('')

    spy.mockRestore()
    right.unmount()
    left.unmount()
  })

  it('opens downward, scrolling, when a few items fit below, rather than climbing under the page\'s top bar', async () => {
    const height = window.innerHeight
    window.innerHeight = 720
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      { top: 452, bottom: 480, left: 40, right: 80, width: 40, height: 28, x: 40, y: 452, toJSON: () => ({}) } as DOMRect)
    const tall = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(410)

    const wrapper = mount(DropdownMenu, { slots: { default: '<span class="ocf-dropdown-item">a</span>' } })
    await wrapper.find('.btn-icon').trigger('click')
    await wrapper.vm.$nextTick()

    const style = (wrapper.find('.ocf-dropdown-menu').element as HTMLElement).style
    expect(style.top).toBe('484px')
    expect(style.maxHeight).toBe('232px')
    rect.mockRestore()
    tall.mockRestore()
    window.innerHeight = height
    wrapper.unmount()
  })

  it('lets its own items scroll without placing the menu again', async () => {
    const height = window.innerHeight
    window.innerHeight = 720
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      { top: 452, bottom: 480, left: 40, right: 80, width: 40, height: 28, x: 40, y: 452, toJSON: () => ({}) } as DOMRect)
    const tall = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(410)
    const wrapper = mount(DropdownMenu, { attachTo: document.body, slots: { default: '<span class="ocf-dropdown-item">a</span>' } })
    await wrapper.find('.btn-icon').trigger('click')
    await wrapper.vm.$nextTick()

    const menu = wrapper.find('.ocf-dropdown-menu').element as HTMLElement
    menu.dispatchEvent(new Event('scroll'))
    await wrapper.vm.$nextTick()

    expect(menu.style.maxHeight).toBe('232px')
    rect.mockRestore()
    tall.mockRestore()
    window.innerHeight = height
    wrapper.unmount()
  })

  it('opens upward when almost nothing fits below', async () => {
    const height = window.innerHeight
    window.innerHeight = 720
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      { top: 660, bottom: 688, left: 40, right: 80, width: 40, height: 28, x: 40, y: 660, toJSON: () => ({}) } as DOMRect)
    const tall = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200)

    const wrapper = mount(DropdownMenu, { slots: { default: '<span class="ocf-dropdown-item">a</span>' } })
    await wrapper.find('.btn-icon').trigger('click')
    await wrapper.vm.$nextTick()

    expect((wrapper.find('.ocf-dropdown-menu').element as HTMLElement).style.top).toBe('456px')
    rect.mockRestore()
    tall.mockRestore()
    window.innerHeight = height
    wrapper.unmount()
  })

  it('stays open and follows its trigger when something scrolls', async () => {
    let top = 100
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ top, bottom: top + 30, left: 40, right: 80, width: 40, height: 30, x: 40, y: top, toJSON: () => ({}) }) as DOMRect
    )
    const wrapper = mount(DropdownMenu, { slots: { default: '<span class="ocf-dropdown-item">a</span>' } })
    await wrapper.find('.btn-icon').trigger('click')

    top = 60
    window.dispatchEvent(new Event('scroll'))
    await wrapper.vm.$nextTick()

    const menu = wrapper.find('.ocf-dropdown-menu')
    expect(menu.exists()).toBe(true)
    expect((menu.element as HTMLElement).style.top).toBe('94px')
    spy.mockRestore()
    wrapper.unmount()
  })

  it('names the default trigger with triggerLabel, announces a menu popup and reports its open state', async () => {
    const wrapper = mount(DropdownMenu, {
      props: { triggerLabel: 'Actions for Alice' },
      slots: { default: '<button class="ocf-dropdown-item">X</button>' },
    })
    const trigger = wrapper.find('.btn-icon')

    expect(trigger.attributes('aria-label')).toBe('Actions for Alice')
    expect(trigger.attributes('title')).toBe('Actions for Alice')
    // Decision change (UX review): the trigger announces the menu it opens.
    expect(trigger.attributes('aria-haspopup')).toBe('menu')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')

    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('false')
  })

  it('without triggerLabel, renders the default trigger with no aria-label nor title, and still toggles', async () => {
    const wrapper = mount(DropdownMenu, {
      slots: { default: '<button class="ocf-dropdown-item">X</button>' },
    })
    const trigger = wrapper.find('.btn-icon')

    expect(trigger.attributes('aria-label')).toBeUndefined()
    expect(trigger.attributes('title')).toBeUndefined()
    expect(trigger.find('svg.lucide-ellipsis-vertical').exists()).toBe(true)

    await trigger.trigger('click')
    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(true)
  })

  it('closes on Escape and gives the focus back to the trigger', async () => {
    const wrapper = mount(DropdownMenu, {
      props: { triggerLabel: 'Actions for Alice' },
      slots: { default: '<button class="ocf-dropdown-item">X</button>' },
      attachTo: document.body,
    })
    const trigger = wrapper.find('.btn-icon')
    await trigger.trigger('click')
    const menuItem = wrapper.find('.ocf-dropdown-item')
    ;(menuItem.element as HTMLElement).focus()

    await menuItem.trigger('keydown', { key: 'Escape' })

    expect(wrapper.find('.ocf-dropdown-menu').exists()).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
    expect(trigger.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })
})
