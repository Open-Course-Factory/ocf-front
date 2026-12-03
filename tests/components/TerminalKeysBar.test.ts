/**
 * The keys a phone keyboard lacks for a shell. A tap must not take the focus
 * from the terminal, or the phone closes its keyboard: the bar acts on
 * pointerdown and cancels it.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import TerminalKeysBar from '../../src/components/Terminal/TerminalKeysBar.vue'

function mountBar(ctrl = false) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(TerminalKeysBar, { props: { ctrl }, global: { plugins: [i18n] } })
}

function press(wrapper: ReturnType<typeof mountBar>, label: string) {
  const button = wrapper.findAll('button').find(b => b.text() === label || b.attributes('aria-label') === label)
  if (!button) throw new Error(`no key ${label}`)
  const event = new PointerEvent('pointerdown', { cancelable: true, bubbles: true })
  button.element.dispatchEvent(event)
  return event
}

describe('TerminalKeysBar', () => {
  it('sends Tab on a tap and keeps the focus where it was', () => {
    const wrapper = mountBar()
    const event = press(wrapper, 'Tab')
    expect(wrapper.emitted('key')).toEqual([['tab']])
    expect(event.defaultPrevented).toBe(true)
  })
  it('arms Ctrl on a tap and shows it held until the next key', () => {
    const wrapper = mountBar()
    press(wrapper, 'Ctrl')
    expect(wrapper.emitted('update:ctrl')).toEqual([[true]])
    const held = mountBar(true).findAll('button').find(b => b.text() === 'Ctrl')
    expect(held?.attributes('aria-pressed')).toBe('true')
  })
})
