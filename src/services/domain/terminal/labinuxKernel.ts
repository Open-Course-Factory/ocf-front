/**
 * The kernel, compiled once per page and shared by every console machine, and
 * the initramfs that stacks a machine's layers (labinuxBoot). A desktop loads
 * its own, in its frame.
 */
import kernelUrl from 'unkernel/unkernel.wasm?url'
import { layerInitUrl, withLayerInit } from './labinuxBoot'
import { linuxRead } from './labinuxPageBoot'

const kernels = new Map<boolean, Promise<WebAssembly.Module>>()
let initrd: Promise<Uint8Array> | null = null

/** The kernel, compiled once for every machine of the page: for one CPU, or for several. */
export function sharedKernel(severalCpus: boolean): Promise<WebAssembly.Module> {
  const known = kernels.get(severalCpus)
  if (known) return known
  // Its URL holds its hash: no need to ask the server again whether it changed.
  const kernel = import('unkernel').then(({ loadKernelModule }) =>
    loadKernelModule(kernelUrl, { smp: severalCpus, onProgress: linuxRead, fetch: { cache: 'default' } }))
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
      const response = await fetch(layerInitUrl())
      if (!response.ok) throw new Error(`layer init: HTTP ${response.status}`)
      return withLayerInit(bundled, new Uint8Array(await response.arrayBuffer()))
    })()
    initrd.catch(() => { initrd = null })
  }
  return initrd
}
