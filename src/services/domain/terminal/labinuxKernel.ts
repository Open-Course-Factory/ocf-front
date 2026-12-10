/**
 * The kernel, compiled once per page and shared by every machine of a browser
 * lab run, and the initramfs that stacks a machine's layers (labinuxBoot).
 * Loaded only by a lab run's machines: a lone machine boots as before.
 */
import kernelUrl from 'unkernel/unkernel.wasm?url'
import { withLayerInit } from './labinuxBoot'

// The init that stacks the layers, built for the unkernel version this page runs.
const LAYER_INIT_URL: string = import.meta.env.VITE_LABINUX_LAYER_INIT_URL || ''

let kernel: Promise<WebAssembly.Module> | null = null
let initrd: Promise<Uint8Array> | null = null

/** The kernel, compiled once for every machine of the page. */
export function sharedKernel(): Promise<WebAssembly.Module> {
  if (!kernel) {
    kernel = import('unkernel').then(({ loadKernelModule }) => loadKernelModule(kernelUrl))
    kernel.catch(() => { kernel = null })
  }
  return kernel
}

/** The initramfs that stacks layers, assembled once. */
export function layerInitrd(): Promise<Uint8Array> {
  if (!initrd) {
    initrd = (async () => {
      if (!LAYER_INIT_URL) throw new Error('no layer init (VITE_LABINUX_LAYER_INIT_URL)')
      const [bundled] = WebAssembly.Module.customSections(await sharedKernel(), 'unkernel.initrd')
      const response = await fetch(LAYER_INIT_URL)
      if (!response.ok) throw new Error(`layer init: HTTP ${response.status}`)
      return withLayerInit(bundled, new Uint8Array(await response.arrayBuffer()))
    })()
    initrd.catch(() => { initrd = null })
  }
  return initrd
}
