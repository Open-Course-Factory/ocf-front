/**
 * A lab machine's console popped out into its own window: the window says
 * which machine it is, in the browser's title and in the terminal's header,
 * since every machine of a lab otherwise looks the same.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const query: Record<string, string> = {}
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: 'sess-1' }, query }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))

vi.mock('../../src/components/Terminal/TerminalViewer.vue', () => ({
  default: { name: 'TerminalViewer', props: ['label'], template: '<div class="viewer-stub" :data-label="label"></div>' }
}))

import TerminalPage from '../../src/components/Pages/TerminalPage.vue'

function mountPage() {
  return mount(TerminalPage)
}

describe('TerminalPage window label', () => {
  beforeEach(() => {
    for (const key of Object.keys(query)) delete query[key]
    document.title = 'Labinux'
  })

  it('names the window and the terminal header after the label it was opened with', () => {
    query.label = 'routeur · Two networks'
    const wrapper = mountPage()

    expect(document.title).toBe('routeur · Two networks')
    expect(wrapper.find('.viewer-stub').attributes('data-label')).toBe('routeur · Two networks')
  })

  it('leaves the window title alone without a label', () => {
    const wrapper = mountPage()

    expect(document.title).toBe('Labinux')
    expect(wrapper.find('.viewer-stub').attributes('data-label')).toBeUndefined()
  })
})
