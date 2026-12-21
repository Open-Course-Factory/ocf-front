/**
 * What a browser lab machine boots with: the base image, the layers its lab
 * needs stacked over it as read-only disks, and the init that stacks them,
 * appended to the kernel's own initramfs.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { checkedTemplateLayer, layerDisks, machineLayers, withLayerInit } from '../../src/services/domain/terminal/labinuxBoot'

const BASE = 'https://img.example/debian-labs-aaaaaaaaaaaaaaaa.erofs'
const LAYERS = { network: { url: 'https://img.example/debian-layer-network-bbbbbbbbbbbbbbbb.erofs', size: 2101248 } }
const template = (on: string[] | null) => ({ url: 'https://builds.example/stack/labinux-template-cccccccccccccccc-dddddddddddddddd.erofs', size: 13000000, on })

describe('labinuxBoot', () => {
  it('appends the layer init after the kernel\'s own initramfs, so the later /init wins', () => {
    expect(Array.from(withLayerInit(Uint8Array.of(1, 2).buffer, Uint8Array.of(9)))).toEqual([1, 2, 9])
  })

  it('gives each layer as a read-only disk fetched whole at boot, in the lab\'s order', () => {
    expect(layerDisks(machineLayers(BASE, { layers: ['network'] }, LAYERS))).toEqual([
      { kind: 'http', url: LAYERS.network.url, readOnly: true, prefetch: 2101248, optional: undefined }
    ])
    expect(machineLayers(BASE, { layers: [] }, LAYERS)).toEqual([])
  })

  it('stacks any layer the page was built with, k3s over network, fetching small ones whole and reading big ones by range', () => {
    const images = { ...LAYERS, k3s: { url: 'https://img.example/debian-layer-k3s-eeeeeeeeeeeeeeee.erofs', size: 64 * 1024 * 1024 } }
    expect(layerDisks(machineLayers(BASE, { layers: ['network', 'k3s'] }, images))).toEqual([
      { kind: 'http', url: LAYERS.network.url, readOnly: true, prefetch: 2101248, optional: undefined },
      { kind: 'http', url: images.k3s.url, readOnly: true, prefetch: false, optional: undefined }
    ])
  })

  it('boots the base alone when this page has no image for a layer: what needs it says so', () => {
    expect(machineLayers(BASE, { layers: ['network', 'desktop'], templateLayer: template(['aaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbb']) }, LAYERS)).toEqual([])
    expect(machineLayers(BASE, { layers: ['network'] }, {})).toEqual([])
  })

  it('stacks a template\'s prepared layer last, as a disk the machine can boot without', () => {
    const layers = machineLayers(BASE, { layers: ['network'], templateLayer: template(['aaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbb']) }, LAYERS)
    expect(layerDisks(layers).map(d => [(d as { url: string }).url, d.optional])).toEqual([
      [LAYERS.network.url, undefined],
      [template([]).url, true]
    ])
  })

  it('leaves out a template\'s layer built on other images than this page boots', () => {
    for (const on of [['aaaaaaaaaaaaaaaa', '0000000000000000'], ['0000000000000000', 'bbbbbbbbbbbbbbbb'], ['aaaaaaaaaaaaaaaa'], [], null]) {
      expect(machineLayers(BASE, { layers: ['network'], templateLayer: template(on) }, LAYERS)).toEqual([LAYERS.network])
    }
    // Images without their hash in their name, as a developer's: nothing says the layer fits.
    expect(machineLayers('/local-machine/debian.erofs', { layers: ['network'], templateLayer: template(['', 'bbbbbbbbbbbbbbbb']) }, LAYERS)).toEqual([LAYERS.network])
  })

  describe('a prepared layer that ocf-core gives a SHA-256', () => {
    // sha256("abc")
    const ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    const served = vi.fn(async () => new Response('abc'))
    afterEach(() => { vi.unstubAllGlobals(); served.mockClear() })
    const run = (sha256?: string) => ({ apps: null, layers: ['network'], templateLayer: { ...template(['aaaaaaaaaaaaaaaa']), sha256 } })

    it('is left out when its bytes are not those ocf-core built: the machine boots without it', async () => {
      vi.stubGlobal('fetch', served)
      expect((await checkedTemplateLayer(run('0'.repeat(64)))).templateLayer).toBeUndefined()
    })

    it('is kept when its bytes are those ocf-core built', async () => {
      vi.stubGlobal('fetch', served)
      expect((await checkedTemplateLayer(run(ABC))).templateLayer?.url).toBe(template([]).url)
    })

    // Layers built before ocf-core gave the field: their file name holds the start of their SHA-256.
    it('is checked against the start of the SHA-256 its file name holds, when ocf-core gives none', async () => {
      vi.stubGlobal('fetch', served)
      const named = (sha16: string) => ({ apps: null, templateLayer: { url: `https://builds.example/s/labinux-template-frr-${sha16}.erofs`, size: 3, on: null } })
      expect((await checkedTemplateLayer(named(ABC.slice(0, 16)))).templateLayer).toBeDefined()
      expect((await checkedTemplateLayer(named('0'.repeat(16)))).templateLayer).toBeUndefined()
    })

    it('is left out, unread, when nothing says what its bytes should be', async () => {
      vi.stubGlobal('fetch', served)
      const unnamed = { apps: null, templateLayer: { url: 'https://builds.example/s/layer.erofs', size: 3, on: null } }
      expect((await checkedTemplateLayer(unnamed)).templateLayer).toBeUndefined()
      expect(served).not.toHaveBeenCalled()
    })

    it('is read once for the machines that share it, from the server and not a stale cached copy', async () => {
      vi.stubGlobal('fetch', served)
      const shared = { apps: null, templateLayer: { url: `https://builds.example/s/labinux-template-web-${ABC.slice(0, 16)}.erofs`, size: 3, on: null, sha256: ABC } }
      const [a, b] = await Promise.all([checkedTemplateLayer(shared), checkedTemplateLayer(shared)])
      expect([a.templateLayer, b.templateLayer]).toEqual([shared.templateLayer, shared.templateLayer])
      expect(served).toHaveBeenCalledOnce()
      expect(served).toHaveBeenCalledWith(shared.templateLayer.url, expect.objectContaining({ cache: 'no-cache' }))
    })
  })
})
