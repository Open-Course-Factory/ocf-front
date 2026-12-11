/**
 * What a browser lab machine boots with: the base image, the layers its lab
 * needs stacked over it as read-only disks, and the init that stacks them,
 * appended to the kernel's own initramfs.
 */
import { describe, it, expect } from 'vitest'
import { layerDisks, machineLayers, withLayerInit } from '../../src/services/domain/terminal/labinuxBoot'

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
})
