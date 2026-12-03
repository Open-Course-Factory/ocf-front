/**
 * How much of the window a phone's on-screen keyboard covers, read from the
 * visual viewport: the layout viewport keeps its height, the visual one
 * shrinks to what stays visible above the keyboard.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useKeyboardInset } from '../../src/composables/useKeyboardInset'

class FakeVisualViewport extends EventTarget {
  height = 800
  offsetTop = 0
}

function mountInset() {
  let inset!: ReturnType<typeof useKeyboardInset>
  mount(defineComponent({ setup() { inset = useKeyboardInset(); return () => h('div') } }))
  return inset
}

afterEach(() => vi.unstubAllGlobals())

describe('useKeyboardInset', () => {
  it('measures the height the keyboard covers once it opens', () => {
    const viewport = new FakeVisualViewport()
    vi.stubGlobal('visualViewport', viewport)
    vi.stubGlobal('innerHeight', 800)
    const inset = mountInset()
    expect(inset.value).toBe(0)

    viewport.height = 500
    viewport.offsetTop = 20
    viewport.dispatchEvent(new Event('resize'))
    expect(inset.value).toBe(280)
  })
})
