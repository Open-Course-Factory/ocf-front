/**
 * On a phone or a tablet, the terminal card carries the keys a phone keyboard
 * lacks for a shell (TerminalKeysBar). Its keys reach the shell through
 * xterm's own input, so they travel the same path as typed keys.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: {} }),
  useRouter: () => ({ push: vi.fn() })
}))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ secretToken: 'tok' }) }))
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError: vi.fn(), showSuccess: vi.fn(), showInfo: vi.fn(), showWarning: vi.fn(), showConfirm: vi.fn() })
}))
vi.mock('../../src/services/domain/terminal/terminalService', () => ({ terminalService: { syncSession: vi.fn().mockResolvedValue({}) } }))

const device = { value: 'phone' }
vi.mock('../../src/services/domain/terminal/localMachineFit', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  deviceClass: () => device.value
}))

vi.mock('@xterm/xterm', () => ({
  Terminal: class {
    static last: { input(data: string): void, textarea: HTMLTextAreaElement, cursorMoved(): void }
    constructor() { (this.constructor as { last: unknown }).last = this }
    private dataListener: (data: string) => void = () => {}
    modes = { applicationCursorKeysMode: false }
    open() {}
    loadAddon() {}
    attachCustomKeyEventHandler() {}
    dispose() {}
    onResize() {}
    onData(listener: (data: string) => void) { this.dataListener = listener; return { dispose() {} } }
    // As xterm does: input the user made reaches the onData listeners.
    input(data: string) { this.dataListener(data) }
    focus() {}
    reset() {}
    write(_data: string, done?: () => void) { done?.() }
    cols = 80
    rows = 24
    element = null
    // xterm keeps its input box on the cursor's cell.
    textarea = Object.assign(document.createElement('textarea'), { scrollIntoView: vi.fn() })
    cursorMoved: () => void = () => {}
    onCursorMove(listener: () => void) { this.cursorMoved = listener; return { dispose() {} } }
  }
}))
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { fit() {} dispose() {} } }))

import TerminalViewer from '../../src/components/Terminal/TerminalViewer.vue'
import { Terminal } from '@xterm/xterm'

function lastTerminal() {
  return (Terminal as unknown as { last: { input(data: string): void, textarea: HTMLTextAreaElement, cursorMoved(): void } }).last
}

// A key typed on the phone's own keyboard, as xterm hands it on.
function type(data: string) {
  lastTerminal().input(data)
}

class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  static OPEN = 1
  onopen: (() => void) | null = null
  onclose: ((event: unknown) => void) | null = null
  onmessage: ((event: unknown) => void) | null = null
  onerror: ((event: unknown) => void) | null = null
  readyState = 1
  binaryType = 'arraybuffer'
  sent: unknown[] = []
  constructor() { FakeWebSocket.instances.push(this) }
  send(data: unknown) { this.sent.push(data) }
  close() { this.readyState = 3 }
}

class FakeResizeObserver {
  constructor(private callback: () => void) {}
  observe() { this.callback() }
  unobserve() {}
  disconnect() {}
}

class FakeVisualViewport extends EventTarget {
  height = 800
  offsetTop = 0
}

async function openConsole() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const wrapper = mount(TerminalViewer, {
    props: {
      sessionInfo: { session_id: 'sess-test', state: 'running', expires_at: new Date(Date.now() + 3_600_000).toISOString() },
      autoConnect: true,
      useSettingsCard: true
    },
    global: { plugins: [i18n], stubs: { RecordingIndicator: true, SessionCountdown: true, ExposedPortsChip: true } }
  })
  await vi.waitFor(() => expect(FakeWebSocket.instances.length).toBeGreaterThan(0), { timeout: 5000 })
  const socket = FakeWebSocket.instances[FakeWebSocket.instances.length - 1]
  socket.onopen?.()
  await flushPromises()
  return { wrapper, socket }
}

async function tap(wrapper: Awaited<ReturnType<typeof openConsole>>['wrapper'], label: string) {
  const key = wrapper.findAll('[role="toolbar"] button').find(b => b.text() === label || b.attributes('aria-label') === label)
  if (!key) throw new Error(`no key ${label}`)
  await key.trigger('pointerdown')
}

describe('TerminalViewer — phone keys', () => {
  beforeEach(() => {
    FakeWebSocket.instances = []
    device.value = 'phone'
    vi.stubGlobal('visualViewport', new FakeVisualViewport())
    vi.stubGlobal('innerHeight', 800)
    vi.stubGlobal('WebSocket', FakeWebSocket)
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  })

  it('shows the terminal keys on a phone, and not on a desktop', async () => {
    const { wrapper } = await openConsole()
    expect(wrapper.find('[role="toolbar"][aria-label="Terminal keys"]').exists()).toBe(true)

    device.value = 'desktop'
    const { wrapper: desktop } = await openConsole()
    expect(desktop.find('[role="toolbar"]').exists()).toBe(false)
  })
  it('sends a tapped key to the shell', async () => {
    const { wrapper, socket } = await openConsole()
    await tap(wrapper, 'Up arrow')
    expect(socket.sent).toEqual(['\x1b[A'])
  })
  it('sends Ctrl and the next typed key as one control character, then lets Ctrl go', async () => {
    const { wrapper, socket } = await openConsole()
    await tap(wrapper, 'Ctrl')
    type('c')
    type('c')
    expect(socket.sent).toEqual(['\x03', 'c'])
  })
  it('sits the keys just above the keyboard while the terminal is typed in', async () => {
    const { wrapper } = await openConsole()
    await wrapper.find('.terminal-container').trigger('focusin')
    const viewport = window.visualViewport as unknown as FakeVisualViewport
    viewport.height = 500
    viewport.dispatchEvent(new Event('resize'))
    await flushPromises()

    const bar = wrapper.find('[role="toolbar"]')
    expect(bar.classes()).toContain('ocf-terminal-keys--docked')
    expect(bar.attributes('style')).toContain('bottom: 300px')
  })
  it('brings the cursor line into view once the keyboard opens', async () => {
    const { wrapper } = await openConsole()
    await wrapper.find('.terminal-container').trigger('focusin')
    const viewport = window.visualViewport as unknown as FakeVisualViewport
    viewport.height = 500
    viewport.dispatchEvent(new Event('resize'))

    await vi.waitFor(() => expect(lastTerminal().textarea.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' }))
  })
  it('keeps the cursor line in view as the shell moves it down', async () => {
    const { wrapper } = await openConsole()
    await wrapper.find('.terminal-container').trigger('focusin')
    const viewport = window.visualViewport as unknown as FakeVisualViewport
    viewport.height = 500
    viewport.dispatchEvent(new Event('resize'))
    const scrolled = vi.mocked(lastTerminal().textarea.scrollIntoView)
    await vi.waitFor(() => expect(scrolled).toHaveBeenCalledTimes(1))

    lastTerminal().cursorMoved()
    await vi.waitFor(() => expect(scrolled).toHaveBeenCalledTimes(2))
  })
})
