/**
 * In a lab run of several machines, the console's tools (status, zoom,
 * pop-out, timer) sit in the run's one bar, beside the machine tabs: the
 * console's own card header, with its duplicate title, goes away.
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
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { fit() {} dispose() {} } }))

import TerminalViewer from '../../src/components/Terminal/TerminalViewer.vue'
import { TERMINAL_TOOLS_TARGET } from '../../src/components/Terminal/terminalToolsTarget'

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

// initializeTerminal() waits for a ResizeObserver callback that jsdom never delivers.
class FakeResizeObserver {
  constructor(private callback: () => void) {}
  observe() { this.callback() }
  unobserve() {}
  disconnect() {}
}

describe('TerminalViewer — tools in a lab run\'s bar', () => {
  beforeEach(() => {
    FakeWebSocket.instances = []
    vi.stubGlobal('WebSocket', FakeWebSocket)
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    document.body.innerHTML = '<div id="lab-tools-sess-test"></div>'
  })

  it('puts its tools in the bar the run gives it, and shows no title of its own', async () => {
    setActivePinia(createPinia())
    const wrapper = mount(TerminalViewer, {
      props: {
        sessionId: 'sess-test',
        sessionInfo: { session_id: 'sess-test', state: 'running', expires_at: new Date(Date.now() + 3_600_000).toISOString() },
        autoConnect: true,
        useSettingsCard: true,
        title: 'web'
      },
      attachTo: document.body,
      global: {
        plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {} }, missingWarn: false, fallbackWarn: false })],
        provide: { [TERMINAL_TOOLS_TARGET as symbol]: (id: string) => (id === 'sess-test' ? '#lab-tools-sess-test' : null) },
        stubs: { Button: true, RecordingIndicator: true, SessionCountdown: true, TerminalEndStateOverlay: true, TerminalZoomControl: { template: '<span class="zoom-stub" />' } }
      }
    })
    await flushPromises()
    expect(document.querySelector('#lab-tools-sess-test .zoom-stub')).not.toBeNull()
    expect(wrapper.find('.ocf-lab-card-title').exists()).toBe(false)
    wrapper.unmount()
  })
})
