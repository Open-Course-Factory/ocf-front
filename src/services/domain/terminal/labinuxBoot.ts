/**
 * What a machine of a browser lab run boots with: the base image
 * (VITE_LOCAL_MACHINE_DISTRO_URL), the layers its lab needs stacked over it as
 * read-only disks, as Docker stacks image layers, and the init that stacks
 * them (local-machine-image LAYERS.md).
 */
import type { DiskSpec } from 'unkernel'

/** What a machine boots over the base image. */
export interface MachineLayers {
  /** The image layers it needs, the bottom one first. */
  layers?: readonly string[]
  /** What its template's setup script leaves, prepared ahead of the run, to boot over them. */
  templateLayer?: TemplateLayer
}

/** A layer's image: its URL, and its size, to fetch a small one whole at boot. */
export interface LayerImage {
  url: string
  size: number
  /** The machine boots without it when it cannot be opened. */
  optional?: boolean
}

/**
 * What a machine template's setup script leaves, as a layer built ahead of the
 * run (local-machine-image template-builds/). `on` names the images it was
 * built over, the base first, each by the start of its sha256; null when
 * ocf-core does not know them.
 */
export interface TemplateLayer {
  url: string
  size: number
  on: string[] | null
  /** The SHA-256 (hex) of the layer as built; absent from an older ocf-core. */
  sha256?: string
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

// The start of an image's sha256, as its published name ends with it.
const shaOf = (url: string) => /-([0-9a-f]{16})\.erofs$/.exec(url)?.[1]

/**
 * The images of a machine's layers, the bottom one first. Its template's layer
 * goes on top, when there is one built over the very images this page boots: it
 * holds files that belong with theirs (dpkg's list of packages). Left out, or
 * when it cannot be opened, the machine boots without it, and ocf-core, which
 * asks the machine, runs the setup script. None at all when this page was built
 * without one of them: a machine that cannot do without (its lab has cables)
 * says so when it is plugged in.
 */
export function machineLayers(baseUrl: string, { layers: names = [], templateLayer: template }: MachineLayers, images: Record<string, LayerImage> = LAYERS): LayerImage[] {
  if (!names.every(name => images[name])) {
    console.warn(`[lab layers] this page has no image for one of ${names}: none is stacked`)
    return []
  }
  const layers = names.map(name => images[name])
  if (!template) return layers
  const booted = [baseUrl, ...layers.map(l => l.url)].map(shaOf)
  if (booted.includes(undefined) || booted.join() !== template.on?.join()) {
    console.warn(`[lab layers] prepared layer left out: built on ${template.on}, this page boots ${booted}`)
    return layers
  }
  return [...layers, { url: template.url, size: template.size, optional: true }]
}

/**
 * Up to this size a layer is fetched whole at boot, in one request; a bigger
 * one (k3s) is read by range, as the machine asks for its blocks.
 * ponytail: one threshold for every layer; per-layer hints if the k3s measure says so.
 */
export const LAYER_PREFETCH_MAX_BYTES = 8 * 1024 * 1024

/** The disks of a machine's layers (machineLayers). */
export function layerDisks(layers: readonly LayerImage[]): DiskSpec[] {
  return layers.map(({ url, size, optional }) => ({
    kind: 'http', url, readOnly: true, prefetch: size <= LAYER_PREFETCH_MAX_BYTES ? size : false, optional
  }))
}

const hex = (digest: ArrayBuffer) => Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')

/**
 * The run as it boots, without its template's layer when that layer's bytes
 * are not those built: the layer's URL is public and its bucket writable by
 * the builds. Checked against the full SHA-256 ocf-core gives, or, for a
 * layer built before it gave one, against the start of it that the file name
 * holds (labinux-template-<recipe>-<sha16>.erofs). Never used unread. The
 * machine boots without it, as without any layer it cannot open, and ocf-core
 * runs the setup script.
 * ponytail: checked here, then read again by the disk; a signed URL closes that window.
 */
export async function checkedTemplateLayer<T extends MachineLayers>(run: T, startBy?: number): Promise<T> {
  const layer = run.templateLayer
  if (!layer) return run
  const expected = (layer.sha256 || shaOf(layer.url) || '').toLowerCase()
  if (expected && await isBuiltLayer(layer.url, expected, startBy)) return run
  console.warn(`[lab layers] prepared layer left out: ${layer.url} is not the layer built (sha256 ${expected || 'unknown'})`)
  return { ...run, templateLayer: undefined }
}

// Each layer read once for the page, by URL and the hash it should have: the
// machines of a lab that share a template share its download. A read that
// failed (network, an HTTP error, the machine's start limit) is not kept.
const layerChecks = new Map<string, Promise<boolean>>()

function isBuiltLayer(url: string, expected: string, startBy?: number): Promise<boolean> {
  const key = `${url} ${expected}`
  let check = layerChecks.get(key)
  if (!check) {
    check = (async () => {
      // The server's bytes, as the disk reads them: the layer is served immutable, a cached copy may be stale.
      const response = await fetch(url, { cache: 'no-cache', signal: startBy ? AbortSignal.timeout(Math.max(0, startBy - Date.now())) : undefined })
      if (!response.ok) throw new Error(`layer ${url}: HTTP ${response.status}`)
      return hex(await crypto.subtle.digest('SHA-256', await response.arrayBuffer())).startsWith(expected)
    })()
    layerChecks.set(key, check)
    check.catch(() => layerChecks.delete(key))
  }
  // Unreadable: the disk could not open it either.
  return check.catch(() => false)
}
