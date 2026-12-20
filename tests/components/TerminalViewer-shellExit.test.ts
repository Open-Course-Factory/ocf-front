/**
 * TerminalViewer when the learner leaves the shell with `exit`.
 *
 * The machine keeps running: the viewer says the terminal closed and offers to
 * reopen it, without reopening it behind the learner's back.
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
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() }
    }
  }
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: 'sess-test' }, query: {} }),
  useRouter: () => ({ push: vi.fn() }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn(),
  RouterLink: { props: ['to'], template: '<a><slot /></a>' }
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

const mockStopSession = vi.fn().mockResolvedValue({})
vi.mock('../../src/services/domain/terminal/terminalService', () => ({
  terminalService: {
    syncSession: vi.fn().mockResolvedValue({}),
    stopSession: (...args: any[]) => mockStopSession(...args)
  }
}))

vi.mock('@xterm/xterm', () => ({
  Terminal: class {
    open() {}
    loadAddon() {} attachCustomKeyEventHandler() {}
    dispose() {}
    onResize() {}
    onData() {}
    focus() {}
    reset() {}
    write(_data: string, done?: () => void) { done?.() }
    cols = 80
    rows = 24
    element = null
  }
}))
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { fit() {} dispose() {} } }))

import TerminalViewer from '../../src/components/Terminal/TerminalViewer.vue'

class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  static OPEN = 1

  // Vue makes plain class instances reactive when they are stored in a ref,
  // and the viewer's onclose guard compares `event.target !== socket.value`
  // by identity — a proxy would never match and every close would be ignored.
  // Reporting a non-plain type keeps this object raw, exactly like the real
  // host WebSocket.
  get [Symbol.toStringTag]() {
    return 'WebSocket'
  }
  onopen: (() => void) | null = null
  onclose: ((event: unknown) => void) | null = null
  onmessage: ((event: unknown) => void) | null = null
  onerror: ((event: unknown) => void) | null = null
  readyState = 1
  binaryType = 'arraybuffer'

  constructor(public url: string, public protocols: string[] = []) {
    FakeWebSocket.instances.push(this)
  }

  send() {}
  close() {
    this.readyState = 3
  }
}

// initializeTerminal() awaits a ResizeObserver callback before it opens the
// socket; jsdom never delivers one, so fire it as soon as observation starts.
class FakeResizeObserver {
  constructor(private callback: () => void) {}
  observe() {
    this.callback()
  }
  unobserve() {}
  disconnect() {}
}

function createTestI18n() {
  return createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false
  })
}

/**
 * Mount a viewer and open its console socket.
 */
async function openConsole(props: Record<string, unknown> = {}) {
  setActivePinia(createPinia())
  const wrapper = mount(TerminalViewer, {
    props: {
      // `state` (not `status`) is the lifecycle field preConnectError reads;
      // anything else is treated as deleted and the viewer never connects.
      sessionInfo: {
        session_id: 'sess-test',
        state: 'running',
        expires_at: new Date(Date.now() + 3_600_000).toISOString()
      },
      autoConnect: true,
      ...props
    },
    global: {
      plugins: [createTestI18n()],
      stubs: {
        SettingsCard: { template: '<div><slot name="headerActions" /><slot /></div>' },
        Button: true,
        RecordingIndicator: true,
        SessionCountdown: true,
        RouterLink: { props: ['to'], template: '<a><slot /></a>' }
      }
    }
  })

  // The connect path awaits several dynamic imports and a ResizeObserver
  // callback, so the socket appears well after the first flush, and later
  // still on a loaded runner: wait on the socket, not on a number of ticks.
  await vi.waitFor(() => expect(FakeWebSocket.instances.length).toBeGreaterThan(0), { timeout: 5000 })

  const socket = FakeWebSocket.instances[FakeWebSocket.instances.length - 1]

  socket.onopen?.()
  await flushPromises()

  return { wrapper, socket }
}

/**
 * Mount a connected viewer, then close its socket with the given code —
 * the shape the browser delivers when tt-backend ends the console.
 */
async function closeSocketWith(code: number, props: Record<string, unknown> = {}) {
  const { wrapper, socket } = await openConsole(props)

  socket.onclose?.({ code, reason: '', target: socket })
  await flushPromises()
  await wrapper.vm.$nextTick()

  return wrapper
}

const latestSocket = () => FakeWebSocket.instances[FakeWebSocket.instances.length - 1]

describe('TerminalViewer — the learner leaves the shell with exit', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    FakeWebSocket.instances = []
    vi.stubGlobal('WebSocket', FakeWebSocket)
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  })

  it('says the terminal closed and offers to reopen it', async () => {
    const wrapper = await closeSocketWith(1000, { hasScenario: true })

    const overlay = wrapper.find('.terminal-end-state')
    expect(overlay.text()).toContain('The terminal closed')
    expect(overlay.text()).toContain('You left the shell with exit.')
    expect(overlay.find('button').text()).toBe('Reopen the terminal')
  })
  it('opens a fresh shell on the same machine when the learner asks', async () => {
    const wrapper = await closeSocketWith(1000, { hasScenario: true })
    const closed = latestSocket()

    await wrapper.find('.terminal-end-state button').trigger('click')
    await vi.waitFor(() => expect(latestSocket()).not.toBe(closed), { timeout: 5000 })
    latestSocket().onopen?.()
    await flushPromises()

    expect(latestSocket().url).toContain('/terminals/sess-test/console')
    expect(wrapper.find('.terminal-end-state').exists()).toBe(false)
  })

  it('does not reopen the shell by itself', async () => {
    const wrapper = await closeSocketWith(1000, { hasScenario: true })
    const sockets = FakeWebSocket.instances.length

    await new Promise(resolve => setTimeout(resolve, 3500))

    expect(FakeWebSocket.instances.length).toBe(sockets)
    expect(wrapper.find('.terminal-end-state').exists()).toBe(true)
  }, 10000)
  it('gives way to the end of the session', async () => {
    const wrapper = await closeSocketWith(1000, { hasScenario: true })

    await wrapper.setProps({ endReason: 'expired' })

    expect(wrapper.find('.terminal-end-state').text()).not.toContain('The terminal closed')
    expect(wrapper.find('.end-state--expired').exists()).toBe(true)
  })
  it('says the same when the last command before exit had failed', async () => {
    // A bare `exit` returns the last command's status: after a failed one the
    // console closes with 4000 + that status.
    const wrapper = await closeSocketWith(4001, { hasScenario: true })

    expect(wrapper.find('.terminal-end-state').text()).toContain('The terminal closed')
    expect(wrapper.find('.terminal-error').exists()).toBe(false)
  })
  it('keeps the stopped screen when the platform stops the session', async () => {
    const wrapper = await closeSocketWith(4300, { hasScenario: true })

    expect(wrapper.find('.end-state--stopped').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('The terminal closed')
  })
})
