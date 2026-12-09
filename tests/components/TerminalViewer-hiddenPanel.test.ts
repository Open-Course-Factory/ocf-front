/**
 * A console in a hidden or squeezed panel (a lab run's other machine tab, a
 * quiz) measures 0 px: fitting then sends the shell a size of a few columns,
 * and the learner's lines come out garbled. The console fits only once it has
 * a size, and again whenever its panel changes size.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: {} }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: 'sess-test' }, query: {} }),
  useRouter: () => ({ push: vi.fn() }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))

vi.mock('../../src/stores/currentUser', () => ({
  useCurrentUserStore: () => ({ secretToken: 'tok' })
}))

vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({
    showError: vi.fn(),
    showSuccess: vi.fn(),
    showInfo: vi.fn(),
    showWarning: vi.fn(),
    showConfirm: vi.fn().mockResolvedValue(true)
  })
}))

vi.mock('../../src/services/domain/terminal/terminalService', () => ({
  terminalService: { syncSession: vi.fn().mockResolvedValue({}) }
}))

const written: string[] = []
vi.mock('@xterm/xterm', () => ({
  Terminal: class {
    open() {}
    loadAddon() {}
    attachCustomKeyEventHandler() {}
    dispose() {}
    onResize() {}
    onData() { return { dispose() {} } }
    focus() {}
    reset() {}
    write(data: string) { written.push(data) }
    cols = 80
    rows = 24
    element = null
  }
}))
const fits: number[] = []
vi.mock('@xterm/addon-fit', () => ({
  FitAddon: class {
    proposeDimensions() { return { cols: 100, rows: 30 } }
    fit() { fits.push(Date.now()) }
    dispose() {}
  }
}))

import TerminalViewer from '../../src/components/Terminal/TerminalViewer.vue'

class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  static OPEN = 1
  // Keeps Vue from wrapping the socket in a reactive proxy, like a real WebSocket.
  get [Symbol.toStringTag]() {
    return 'WebSocket'
  }
  onopen: (() => void) | null = null
  onclose: ((event: unknown) => void) | null = null
  onmessage: ((event: unknown) => void) | null = null
  onerror: ((event: unknown) => void) | null = null
  readyState = 1
  binaryType = 'blob'
  constructor(public url: string, public protocols: string[] = []) {
    FakeWebSocket.instances.push(this)
  }
  send() {}
  close() { this.readyState = 3 }
}

// initializeTerminal() waits for a ResizeObserver callback that jsdom never
// delivers; the test fires the observers again when the panel shows.
const observers: (() => void)[] = []
class FakeResizeObserver {
  constructor(private callback: () => void) { observers.push(callback) }
  observe() { this.callback() }
  unobserve() {}
  disconnect() {}
}

describe('TerminalViewer — a console in a hidden panel', () => {
  beforeEach(() => {
    fits.length = 0
    observers.length = 0
    FakeWebSocket.instances = []
    vi.stubGlobal('WebSocket', FakeWebSocket)
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  it('sizes nothing while its panel is 0 px, and fits once the panel shows', async () => {
    setActivePinia(createPinia())
    mount(TerminalViewer, {
      props: {
        sessionId: 'sess-test',
        sessionInfo: { session_id: 'sess-test', state: 'running', expires_at: new Date(Date.now() + 3_600_000).toISOString() },
        autoConnect: true
      },
      global: {
        plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })],
        stubs: { Button: true, RecordingIndicator: true, SessionCountdown: true, TerminalEndStateOverlay: true }
      }
    })
    await vi.waitFor(() => expect(FakeWebSocket.instances.length).toBeGreaterThan(0), { timeout: 5000 })
    observers.forEach(fire => fire())
    await vi.advanceTimersByTimeAsync(200)
    expect(fits).toEqual([])

    // The tab opens: the panel has a size.
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    try {
      observers.forEach(fire => fire())
      await vi.advanceTimersByTimeAsync(200)
      expect(fits.length).toBeGreaterThan(0)
    } finally {
      width.mockRestore()
      height.mockRestore()
      vi.useRealTimers()
    }
  })
})
