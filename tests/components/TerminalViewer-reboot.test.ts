/**
 * TerminalViewer when the learner reboots the machine.
 *
 * `reboot` hangs up the learner's shell: it exits with 129 (128 + SIGHUP),
 * which tt-backend sends as close code 4129. The machine comes back on its
 * own, so the viewer must not show an error: it says the machine is
 * restarting and reconnects by itself once the shell answers again.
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
        // Surface the reason so the assertion reads what the learner is shown,
        // not which internal ref was set.
        TerminalEndStateOverlay: {
          props: ['reason', 'config'],
          emits: ['action'],
          // The secondary action carries no text, so the copy assertions above
          // read only title, body and primary label.
          template: '<div class="end-state" :data-reason="reason" />'
        }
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

describe('TerminalViewer — the learner reboots the machine (close code 4129)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    FakeWebSocket.instances = []
    vi.stubGlobal('WebSocket', FakeWebSocket)
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  })

  it('says the machine is restarting instead of showing an error', async () => {
    const wrapper = await closeSocketWith(4129, { hasScenario: true })

    expect(wrapper.find('.terminal-rebooting').exists()).toBe(true)
    expect(wrapper.find('.terminal-error').exists()).toBe(false)
    expect(wrapper.find('.end-state').exists()).toBe(false)
  })

  it('reconnects by itself, and drops the notice once the shell answers', async () => {
    const wrapper = await closeSocketWith(4129, { hasScenario: true })
    const hungUp = latestSocket()

    await vi.waitFor(() => expect(latestSocket()).not.toBe(hungUp), { timeout: 8000 })
    const back = latestSocket()
    back.onopen?.()
    await flushPromises()
    expect(wrapper.find('.terminal-rebooting').exists()).toBe(true)

    back.onmessage?.({ data: '$ ' })
    await flushPromises()
    expect(wrapper.find('.terminal-rebooting').exists()).toBe(false)
  }, 15000)

  it('keeps waiting through a console that fails while the machine is down', async () => {
    const wrapper = await closeSocketWith(4129, { hasScenario: true })
    const hungUp = latestSocket()

    await vi.waitFor(() => expect(latestSocket()).not.toBe(hungUp), { timeout: 8000 })
    const tooEarly = latestSocket()
    tooEarly.onerror?.({})
    tooEarly.onclose?.({ code: 1006, reason: '', target: tooEarly })
    await flushPromises()

    expect(wrapper.find('.terminal-rebooting').exists()).toBe(true)
    await vi.waitFor(() => expect(latestSocket()).not.toBe(tooEarly), { timeout: 8000 })
  }, 20000)

  it('keeps an ordinary shell exit an ordinary exit', async () => {
    const wrapper = await closeSocketWith(4001, { hasScenario: true })

    expect(wrapper.find('.terminal-rebooting').exists()).toBe(false)
  })
})
