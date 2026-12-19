import { h, render, type Component } from 'vue'

/**
 * A lucide icon as a plain element, for markup built outside a template: the
 * code blocks' buttons and the machine titles of a lab's instructions.
 */
export function iconElement(icon: Component, size = 16): Element {
  const host = document.createElement('span')
  render(h(icon, { size, 'aria-hidden': 'true' }), host)
  return host.firstElementChild!
}
