/**
 * A run on a machine in the learner's browser opens its console in the page,
 * and its runtime records no command history (the parent reads the
 * capability). It pops out like a container's: the window reaches the
 * machine through this tab.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import TerminalSessionPanel from '../../src/components/Terminal/TerminalSessionPanel.vue'

const TerminalViewerStub = {
  name: 'TerminalViewer',
  props: ['popMode', 'consoleRoute'],
  template: '<div class="viewer-stub" :data-pop-mode="String(popMode)" :data-console="consoleRoute?.kind ?? \'proxied\'"></div>'
}

function mountPanel(props: Record<string, unknown>) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(TerminalSessionPanel, {
    props: { sessionInfo: { session_id: 'sess-1' }, isActive: true, ...props },
    global: { plugins: [i18n], stubs: { TerminalViewer: TerminalViewerStub, CommandHistory: true, ValidatedFlags: true } }
  })
}

describe('TerminalSessionPanel on a local machine', () => {
  it('opens the console on the local machine, with pop-out and without command history', () => {
    const wrapper = mountPanel({ consoleRoute: { kind: 'in_page' }, showHistory: false })
    const viewer = wrapper.find('.viewer-stub')
    expect(viewer.attributes('data-console')).toBe('in_page')
    expect(viewer.attributes('data-pop-mode')).toBe('out')
    expect(wrapper.findComponent({ name: 'CommandHistory' }).exists()).toBe(false)
  })

  it('keeps both for a container', () => {
    const wrapper = mountPanel({})
    const viewer = wrapper.find('.viewer-stub')
    expect(viewer.attributes('data-console')).toBe('proxied')
    expect(viewer.attributes('data-pop-mode')).toBe('out')
    expect(wrapper.findComponent({ name: 'CommandHistory' }).exists()).toBe(true)
  })
})
