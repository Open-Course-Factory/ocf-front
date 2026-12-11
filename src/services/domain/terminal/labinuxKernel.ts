/**
 * The kernel, compiled once per page and shared by every machine of a browser
 * lab run, and the initramfs that stacks a machine's layers (labinuxBoot).
 * Loaded only by a lab run's machines: a lone machine boots as before.
 */
import kernelUrl from 'unkernel/unkernel.wasm?url'
import { layerInitUrl, withLayerInit } from './labinuxBoot'
import { linuxRead } from './labinuxPageBoot'

let kernel: Promise<WebAssembly.Module> | null = null
let initrd: Promise<Uint8Array> | null = null

/** The kernel, compiled once for every machine of the page. */
export function sharedKernel(): Promise<WebAssembly.Module> {
  if (!kernel) {
    kernel = import('unkernel').then(({ loadKernelModule }) => loadKernelModule(kernelUrl, { onProgress: linuxRead }))
    kernel.catch(() => { kernel = null })
  }
  return kernel
}

/** The initramfs that stacks layers, assembled once. */
export function layerInitrd(): Promise<Uint8Array> {
  if (!initrd) {
    initrd = (async () => {
      const [bundled] = WebAssembly.Module.customSections(await sharedKernel(), 'unkernel.initrd')
      const response = await fetch(layerInitUrl())
      if (!response.ok) throw new Error(`layer init: HTTP ${response.status}`)
      return withLayerInit(bundled, new Uint8Array(await response.arrayBuffer()))
    })()
    initrd.catch(() => { initrd = null })
  }
  return initrd
}
