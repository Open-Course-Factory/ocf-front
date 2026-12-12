/**
 * The kernel, compiled once per page and shared by every console machine, and
 * the initramfs that stacks a machine's layers (labinuxBoot). A desktop loads
 * its own, in its frame.
 */
import kernelUrl from 'unkernel/unkernel.wasm?url'
import { layerInitUrl, withLayerInit } from './labinuxBoot'
import { linuxRead } from './labinuxPageBoot'
import { MACHINE_START_TIMEOUT_MS, withinStartLimit } from './labinuxMachineStart'

const kernels = new Map<boolean, Promise<WebAssembly.Module>>()
let initrd: Promise<Uint8Array> | null = null

/** The kernel, compiled once for every machine of the page: for one CPU, or for several. */
export function sharedKernel(severalCpus: boolean): Promise<WebAssembly.Module> {
  const known = kernels.get(severalCpus)
  if (known) return known
  // Its URL holds its hash: no need to ask the server again whether it changed.
  // A download that stalls is given up with the machine's start, so the next
  // boot (Retry) downloads again rather than wait on the same one.
  // ponytail: not aborted, it may still finish in the background; pass a signal if loadKernelModule takes one.
  const kernel = withinStartLimit(import('unkernel').then(({ loadKernelModule }) =>
    loadKernelModule(kernelUrl, { smp: severalCpus, onProgress: linuxRead, fetch: { cache: 'default' } })), 'the kernel')
  kernels.set(severalCpus, kernel)
  // A failed load is tried again by the next boot, not remembered.
  kernel.catch(() => kernels.delete(severalCpus))
  return kernel
}

/** The initramfs that stacks layers, assembled once: both kernels hold the same. */
export function layerInitrd(kernel: WebAssembly.Module): Promise<Uint8Array> {
  if (!initrd) {
    initrd = (async () => {
      const [bundled] = WebAssembly.Module.customSections(kernel, 'unkernel.initrd')
      // Given up with the machine's start, as the kernel's download is.
      const response = await fetch(layerInitUrl(), { signal: AbortSignal.timeout(MACHINE_START_TIMEOUT_MS) })
      if (!response.ok) throw new Error(`layer init: HTTP ${response.status}`)
      return withLayerInit(bundled, new Uint8Array(await response.arrayBuffer()))
    })()
    initrd.catch(() => { initrd = null })
  }
  return initrd
}
