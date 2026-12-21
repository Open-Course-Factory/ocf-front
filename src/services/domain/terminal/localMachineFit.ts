/**
 * Whether a learner's computer can hold the machine a lab runs in their
 * browser. The machine takes its memory (ocf-core: the lab's size) out of the
 * computer, which also needs room for its system and the browser: twice the
 * machine's memory. Only Chrome and Edge say how much the computer has
 * (navigator.deviceMemory, rounded and capped at 8 GiB); elsewhere the card
 * only warns.
 */

/** Up to this, a lab needs nothing special of the computer. */
export const LOCAL_MACHINE_PLAIN_MIB = 2048

/** The RAM, in GiB, a computer needs for a machine of memoryMiB. */
export function computerGiBNeeded(memoryMiB: number): number {
  return Math.ceil(memoryMiB / 1024) * 2
}

/** The most navigator.deviceMemory ever says, whatever the computer has. */
const DEVICE_MEMORY_CAP_GIB = 8

/**
 * True when the browser says the computer has less RAM than the machine
 * needs; false when it fits or the browser does not say. A computer the
 * browser rounds to its cap may have far more, so it counts as enough.
 */
export function computerTooSmall(
  memoryMiB: number | undefined,
  deviceMemoryGiB: number | undefined = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
): boolean {
  if (!memoryMiB || memoryMiB <= LOCAL_MACHINE_PLAIN_MIB || !deviceMemoryGiB) return false
  if (deviceMemoryGiB >= DEVICE_MEMORY_CAP_GIB) return false
  return deviceMemoryGiB < computerGiBNeeded(memoryMiB)
}

/**
 * Why this browser cannot run a lab's machine, in the words ocf-core's launch
 * takes (local_machine_unavailable: services.LocalMachineUnavailableReasons).
 */
export type LocalMachineUnavailable = 'browser' | 'memory' | 'device'

// iPadOS Safari calls itself a Mac: a Mac with a touch screen is a tablet.
export type DeviceClass = 'phone' | 'tablet' | 'desktop'

/**
 * What kind of device this browser runs on, from its user agent: an iPad that
 * calls itself a Mac gives itself away by its touch screen, and an Android
 * tablet by the "Mobile" its phones carry.
 */
export function deviceClass(): DeviceClass {
  const ua = navigator.userAgent
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'tablet'
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? 'phone' : 'tablet'
  return /iPhone|Mobi/i.test(ua) ? 'phone' : 'desktop'
}

// unkernel's own test, in each CPU's thread: JSPI (Chrome and Edge 137,
// Firefox 153 and later).
function hasJspi(): boolean {
  const wasm = WebAssembly as unknown as { promising?: unknown, Suspending?: unknown }
  return typeof wasm.promising === 'function' && typeof wasm.Suspending === 'function'
}

/**
 * The machine gets one CPU only: its other CPUs are threads sharing memory,
 * which only a cross-origin isolated page has (nginx.conf: COOP/COEP); Safari
 * cannot isolate it.
 */
export const oneCpuOnly = () => !globalThis.crossOriginIsolated

/**
 * Why this browser cannot run a machine of memoryMiB that needs minCpus, or
 * undefined when it can. Without memoryMiB, only the browser and the device
 * are judged; without minCpus, one CPU is enough.
 */
export function localMachineUnavailable(memoryMiB?: number, minCpus?: number): LocalMachineUnavailable | undefined {
  // A phone whose browser has JSPI runs the machine; one without (every iOS
  // browser) is told to use a computer rather than another browser.
  if (!hasJspi()) return deviceClass() === 'desktop' ? 'browser' : 'device'
  if (minCpus && minCpus > 1 && oneCpuOnly()) return 'browser'
  if (computerTooSmall(memoryMiB)) return 'memory'
  return undefined
}

/**
 * The memory a run's machines take from the computer: a lab run's all run in
 * the same browser, so they add up. The kernel the page compiles once for all
 * of them is not counted per machine.
 */
export function runMemoryMiB(run: { machine_memory_mib?: number, lab?: { machines: { memory_mib?: number }[] } }): number | undefined {
  if (!run.lab) return run.machine_memory_mib
  return run.lab.machines.reduce((sum, m) => sum + (m.memory_mib ?? 0), 0)
}
