/**
 * What a machine of a browser lab run boots with: the base image
 * (VITE_LOCAL_MACHINE_DISTRO_URL), the layers its lab needs stacked over it as
 * read-only disks, as Docker stacks image layers, and the init that stacks
 * them (local-machine-image LAYERS.md).
 */
import type { DiskSpec } from 'unkernel'

/** A layer's image: its URL, and its size, to fetch it whole at boot. */
export interface LayerImage {
  url: string
  size: number
}

// Pinned at build time, as the base is. Each layer fits one base only: its
// manifest (the .json next to it) names the base's sha256.
const LAYERS: Record<string, LayerImage> = JSON.parse(import.meta.env.VITE_LABINUX_LAYERS || '{}')

/** The init that stacks the layers, built for the unkernel version this page runs. */
export function layerInitUrl(): string {
  const url = import.meta.env.VITE_LABINUX_LAYER_INIT_URL
  if (!url) throw new Error('no layer init (VITE_LABINUX_LAYER_INIT_URL)')
  return url
}

/** The kernel's own initramfs, then ours: the kernel reads both, and the later /init wins. */
export function withLayerInit(bundled: ArrayBuffer, init: Uint8Array): Uint8Array {
  const initrd = new Uint8Array(bundled.byteLength + init.byteLength)
  initrd.set(new Uint8Array(bundled))
  initrd.set(init, bundled.byteLength)
  return initrd
}

/** The images of a machine's layers, the bottom one first. */
export function layerImages(names: readonly string[], images: Record<string, LayerImage> = LAYERS): LayerImage[] {
  return names.map(name => {
    const image = images[name]
    if (!image) throw new Error(`no image for the lab's layer "${name}"`)
    return image
  })
}

/** The disks of a machine's layers, the bottom one first. */
export function layerDisks(names: readonly string[], images?: Record<string, LayerImage>): DiskSpec[] {
  return layerImages(names, images).map(({ url, size }) => ({ kind: 'http', url, readOnly: true, prefetch: size }))
}
