/**
 * The link between a lab's page and the window that holds its instructions:
 * the page says what the run is, the window asks for what only the page does,
 * and both find each other again when one of them reloads.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, nextTick, reactive, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { useInstructionsWindow, useLabPage, type InstructionsState } from '../../src/composables/useInstructionsWindow'
import { loadGuestRun, saveGuestRun } from '../../src/services/auth/guestRun'

const setup = <T>(use: () => T) => {
  let result!: T
  const wrapper = mount(defineComponent({ setup: () => { result = use(); return () => null } }), {
    global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })] }
  })
  return { ...result, wrapper }
}
const other = () => ({ closed: false, postMessage: vi.fn(), focus: vi.fn() })
const hears = (data: unknown, source: unknown, origin = window.location.origin) => {
  window.dispatchEvent(new MessageEvent('message', { data, source: source as Window, origin }))
  return nextTick()
}
const base = { run: 'run-1', title: 'Lab', isActive: true, pageUrl: 'https://lab.example/terminal-session/t', endsWithPage: false } as InstructionsState
const guest = { number: 4, run: 'run-1', token: 'guest-secret', expiresAt: '2099-01-01T00:00:00Z' }

beforeEach(() => {
  vi.useFakeTimers()
  sessionStorage.clear()
  localStorage.clear()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('the lab\'s page', () => {
  const state = ref(base)
  const on = vi.fn()
  let popup: ReturnType<typeof other>
  let page: ReturnType<typeof setup<ReturnType<typeof useInstructionsWindow>>>
  const said = () => popup.postMessage.mock.calls.map(c => c[0])

  beforeEach(() => {
    state.value = base
    on.mockReset()
    popup = other()
    vi.spyOn(window, 'open').mockReturnValue(popup as unknown as Window)
    page = setup(() => useInstructionsWindow(() => state.value, on))
  })
  afterEach(() => page.wrapper.unmount())

  it('opens the run\'s window, with no token in its address even for a visitor', async () => {
    saveGuestRun(guest)
    page.open()
    const url = vi.mocked(window.open).mock.calls[0][0] as string
    expect(url).toBe(`${window.location.origin}/lab-instructions/run-1`)
    expect(JSON.stringify(vi.mocked(window.open).mock.calls[0])).not.toContain('guest-secret')
    expect(page.isAway.value).toBe(true)
  })

  it('says what the run is when the window asks, then each time it changes, to this site only', async () => {
    page.open()
    await hears({ labinuxInstructions: 'hello' }, popup)
    expect(JSON.parse(said().at(-1).state)).toMatchObject({ run: 'run-1', isActive: true })
    state.value = { ...base, isActive: false }
    await nextTick()
    expect(JSON.parse(said().at(-1).state)).toMatchObject({ isActive: false })
    expect(popup.postMessage.mock.calls.every(c => c[1] === window.location.origin)).toBe(true)
  })

  it('does what its window asks, and nothing another page or site does', async () => {
    page.open()
    await hears({ labinuxInstructions: 'ask', ask: JSON.stringify(['paste-command', 'ls']) }, popup)
    expect(on).toHaveBeenCalledWith('paste-command', 'ls')
    on.mockClear()
    await hears({ labinuxInstructions: 'ask', ask: JSON.stringify(['paste-command', 'rm']) }, other())
    await hears({ labinuxInstructions: 'ask', ask: JSON.stringify(['paste-command', 'rm']) }, popup, 'https://evil.example')
    expect(on).not.toHaveBeenCalled()
  })

  it('finds its window again after a reload, and takes the instructions back once it is closed', async () => {
    expect(page.isAway.value).toBe(false)
    await hears({ labinuxInstructions: 'hello' }, popup)
    expect(page.isAway.value).toBe(true)
    popup.closed = true
    await vi.advanceTimersByTimeAsync(600)
    expect(page.isAway.value).toBe(false)
  })

  it('tells its window when it goes: a run that stays waits for the page, one that ends with it closes', async () => {
    page.open()
    page.wrapper.unmount()
    expect(said().at(-1)).toEqual({ labinuxInstructions: 'leaving' })
    state.value = { ...base, endsWithPage: true }
    page = setup(() => useInstructionsWindow(() => state.value, on))
    page.open()
    page.wrapper.unmount()
    expect(said().at(-1)).toBe('ocf-terminal-pop-in')
  })
})

describe('the instructions\' window', () => {
  let opener: ReturnType<typeof other>
  let win: ReturnType<typeof setup<ReturnType<typeof useLabPage>>>
  const state = (over: object = {}) => hears({ labinuxInstructions: 'state', state: JSON.stringify({ ...base, ...over }) }, opener)
  const hellos = () => opener.postMessage.mock.calls.filter(c => c[0].labinuxInstructions === 'hello').length

  beforeEach(() => {
    opener = other()
    vi.stubGlobal('opener', opener)
    win = setup(useLabPage)
  })
  afterEach(() => {
    win.wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('asks until the page answers', async () => {
    await vi.advanceTimersByTimeAsync(1000)
    expect(hellos()).toBeGreaterThan(1)
    await state()
    expect(win.link.value).toBe('linked')
    expect(win.state.value).toMatchObject({ run: 'run-1' })
    const sent = hellos()
    await vi.advanceTimersByTimeAsync(5000)
    expect(hellos()).toBe(sent)
  })

  it('takes a visitor\'s run from the page, before its instructions load', async () => {
    await state({ guestRun: guest })
    expect(loadGuestRun()).toEqual(guest)
  })

  it('waits for a page that reloads, and says it is closed when it does not come back', async () => {
    await state()
    // A document that goes is no sender any more: its last word comes from no one.
    await hears({ labinuxInstructions: 'leaving' }, null)
    expect(win.link.value).toBe('reloading')
    await state({ run: 'run-2' })
    expect(win.link.value).toBe('linked')
    expect(win.state.value?.run).toBe('run-2')
    await hears({ labinuxInstructions: 'leaving' }, opener)
    await vi.advanceTimersByTimeAsync(11_000)
    expect(win.link.value).toBe('closed')
    await state()
    expect(win.link.value).toBe('linked')
  })

  it('says at once that the page was closed, and links to the one it reopens', async () => {
    await state()
    opener.closed = true
    await vi.advanceTimersByTimeAsync(600)
    expect(win.link.value).toBe('closed')
    const reopened = other()
    vi.spyOn(window, 'open').mockReturnValue(reopened as unknown as Window)
    win.reopen()
    expect(window.open).toHaveBeenCalledWith(base.pageUrl)
    opener = reopened
    await state()
    expect(win.link.value).toBe('linked')
  })

  it('says what a browser can carry: the lab\'s info is a live object, which no window takes', async () => {
    await state()
    win.ask('scenario-info-loaded', reactive({ title: 'Lab', steps: [{ order: 1 }] }))
    const [message] = opener.postMessage.mock.calls.at(-1)!
    expect(() => structuredClone(message)).not.toThrow()
    expect(JSON.parse(message.ask)).toEqual(['scenario-info-loaded', { title: 'Lab', steps: [{ order: 1 }] }])
  })

  it('brings the page to the front when it types a command there', async () => {
    await state()
    win.ask('paste-command', 'ls')
    expect(opener.postMessage).toHaveBeenLastCalledWith({ labinuxInstructions: 'ask', ask: JSON.stringify(['paste-command', 'ls']) }, window.location.origin)
    expect(opener.focus).toHaveBeenCalled()
  })
})
