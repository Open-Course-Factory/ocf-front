/**
 * The learner's screen inside the class page: a small panel, whose host draws
 * the buttons. The learner's terminal is wider than the panel, and it is theirs.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

const fitted = vi.hoisted(() => ({ size: 4 }))
vi.mock('@xterm/xterm', () => ({
  Terminal: class {
    options: Record<string, unknown>
    cols = 80
    rows = 24
    constructor(options: Record<string, unknown>) { this.options = options; terminals.push(this) }
    open() {} loadAddon() {} attachCustomKeyEventHandler() {} dispose() {} reset() {} write() {}
    resize(cols: number, rows: number) { this.cols = cols; this.rows = rows }
    onData() { return { dispose() {} } }
  }
}))
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { activate() {} fit() {} dispose() {} } }))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ secretToken: 'tok' }) }))
// What would fit the panel: unreadable. The floor the viewer asks for is what matters.
vi.mock('../../src/utils/terminalFit', () => ({ fontSizeToFit: (_t: unknown, max: number, min = 4) => Math.max(min, Math.min(max, fitted.size)) }))

import SupervisionViewer from '../../src/components/Terminal/SupervisionViewer.vue'

const terminals: { options: Record<string, unknown>, cols: number }[] = []
let socket: { sent: string[], readyState: number, onopen?: () => void, onmessage?: (event: { data: unknown }) => void }
const controlFrame = (event: string) => ({ data: new TextEncoder().encode(JSON.stringify({ type: 'attachment', event, cols: 150, rows: 40 })).buffer })

async function mountPanel() {
  const wrapper = mount(SupervisionViewer, {
    props: { sessionId: 'sess-1', bare: true },
    slots: { controls: `<template #controls="c"><button class="take" :disabled="!c.canTakeHand" @click="c.toggleControl">{{ c.hasControl }}</button><button class="grow" @click="c.maximize">+</button></template>` },
    global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} } })] }
  })
  await flushPromises()
  socket.onopen?.()
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  setActivePinia(createPinia())
  terminals.length = 0
  vi.stubGlobal('WebSocket', Object.assign(vi.fn().mockImplementation(function (this: typeof socket) {
    socket = Object.assign(this, { sent: [], readyState: 1, send(data: string) { this.sent.push(data) }, close() {} })
  }), { OPEN: 1 }))
})
afterEach(() => vi.unstubAllGlobals())

describe('SupervisionViewer in a panel', () => {
  // ocf-core drops a request that comes before the server named this connection.
  it('offers the keyboard only once the server can grant it', async () => {
    const wrapper = await mountPanel()
    expect(wrapper.get('.take').attributes('disabled')).toBeDefined()

    socket.onmessage?.(controlFrame('self'))
    await flushPromises()
    expect(wrapper.get('.take').attributes('disabled')).toBeUndefined()

    await wrapper.get('.take').trigger('click')
    expect(socket.sent).toEqual(['{"type":"take_hand"}'])
  })

  it('keeps the text readable, though the whole screen does not fit', async () => {
    await mountPanel()
    socket.onmessage?.(controlFrame('self'))
    await flushPromises()

    expect(terminals[0].cols).toBe(150)
    expect(terminals[0].options.fontSize).toBe(11)
  })

  it('leaves the learner\'s terminal its size, until the trainer fills the window', async () => {
    const wrapper = await mountPanel()
    socket.onmessage?.(controlFrame('self'))
    await flushPromises()
    await wrapper.get('.take').trigger('click')
    socket.onmessage?.(controlFrame('took_hand'))
    await flushPromises()
    expect(socket.sent.filter(message => message.includes('resize'))).toEqual([])

    await wrapper.get('.grow').trigger('click')
    expect(socket.sent.filter(message => message.includes('resize'))).toHaveLength(1)
  })
})
