/**
 * Whether this browser can run a lab's machine, and why not: the card says
 * it before launch, and the launch tells ocf-core.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { computerTooSmall, deviceClass, localMachineUnavailable, runMemoryMiB } from '../../src/services/domain/terminal/localMachineFit'

const wasm = WebAssembly as unknown as Record<string, unknown>

function withJspi(on: boolean) {
  for (const name of ['promising', 'Suspending']) {
    if (on) Object.defineProperty(wasm, name, { value: () => {}, configurable: true })
    else delete wasm[name]
  }
}

function withUserAgent(ua: string, maxTouchPoints = 0) {
  Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true })
  Object.defineProperty(navigator, 'maxTouchPoints', { value: maxTouchPoints, configurable: true })
}

const DESKTOP_CHROME = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'

describe('the computer\'s memory', () => {
  // Chrome never says more than 8 GiB: a 32 GB laptop reads 8.
  it('counts a computer the browser caps at 8 GiB as big enough for any machine', () => {
    expect(computerTooSmall(8192, 8)).toBe(false)
  })

  it('refuses a machine twice as big as a computer the browser says is smaller', () => {
    expect(computerTooSmall(4096, 4)).toBe(true)
  })
})

describe('localMachineUnavailable', () => {
  afterEach(() => {
    withJspi(false)
    withUserAgent(DESKTOP_CHROME)
  })

  it('says nothing in a desktop browser with JSPI', () => {
    withJspi(true)
    withUserAgent(DESKTOP_CHROME)
    expect(localMachineUnavailable(1024)).toBeUndefined()
  })

  it('blames the browser without JSPI', () => {
    withJspi(false)
    withUserAgent(DESKTOP_CHROME)
    expect(localMachineUnavailable(1024)).toBe('browser')
  })

  it('lets a phone whose browser has JSPI run the machine', () => {
    withJspi(true)
    withUserAgent('Mozilla/5.0 (Linux; Android 14) Mobile Safari/537.36')
    expect(localMachineUnavailable(1024)).toBeUndefined()
  })

  it('blames the device on a phone without JSPI, and on an iPad that calls itself a Mac', () => {
    withJspi(false)
    withUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1')
    expect(localMachineUnavailable(1024)).toBe('device')
    withUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 5)
    expect(localMachineUnavailable(1024)).toBe('device')
  })

  it('blames the browser when the lab needs several CPUs and the page can give only one', () => {
    withJspi(true)
    withUserAgent(DESKTOP_CHROME)
    Object.defineProperty(globalThis, 'crossOriginIsolated', { value: false, configurable: true })
    expect(localMachineUnavailable(1024, 2)).toBe('browser')
    expect(localMachineUnavailable(1024, 1)).toBeUndefined()
    Object.defineProperty(globalThis, 'crossOriginIsolated', { value: true, configurable: true })
    expect(localMachineUnavailable(1024, 2)).toBeUndefined()
  })

  it('blames the memory of a computer too small for the machine', () => {
    withJspi(true)
    withUserAgent(DESKTOP_CHROME)
    Object.defineProperty(navigator, 'deviceMemory', { value: 4, configurable: true })
    expect(localMachineUnavailable(4096)).toBe('memory')
    Object.defineProperty(navigator, 'deviceMemory', { value: undefined, configurable: true })
  })
})

describe('deviceClass', () => {
  afterEach(() => withUserAgent(DESKTOP_CHROME))

  it('tells a phone, a tablet and a computer apart', () => {
    const cases: [string, number, string][] = [
      ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1', 5, 'phone'],
      ['Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36', 5, 'phone'],
      ['Mozilla/5.0 (Linux; Android 14; SM-X710) Safari/537.36', 5, 'tablet'],
      ['Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Mobile/15E148', 5, 'tablet'],
      ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 5, 'tablet'],
      ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 0, 'desktop'],
      [DESKTOP_CHROME, 0, 'desktop']
    ]
    for (const [ua, touch, expected] of cases) {
      withUserAgent(ua, touch)
      expect(deviceClass(), ua).toBe(expected)
    }
  })
})

describe('runMemoryMiB', () => {
  it('sums the memory of a lab run\'s machines, which all run in the same browser', () => {
    const lab = { machines: [{ memory_mib: 256 }, { memory_mib: 512 }, {}] }
    expect(runMemoryMiB({ machine_memory_mib: 1024, lab } as never)).toBe(768)
  })

  it('is the run\'s machine\'s memory without a lab', () => {
    expect(runMemoryMiB({ machine_memory_mib: 1024 } as never)).toBe(1024)
  })
})
