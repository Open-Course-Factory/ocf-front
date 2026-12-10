/**
 * What a browser lab machine boots with: the base image, the layers its lab
 * needs stacked over it as read-only disks, and the init that stacks them,
 * appended to the kernel's own initramfs.
 */
import { describe, it, expect } from 'vitest'
import { layerDisks, withLayerInit } from '../../src/services/domain/terminal/labinuxBoot'

const LAYERS = { network: { url: 'https://img.example/debian-layer-network.erofs', size: 2101248 } }

describe('labinuxBoot', () => {
  it('appends the layer init after the kernel\'s own initramfs, so the later /init wins', () => {
    expect(Array.from(withLayerInit(Uint8Array.of(1, 2).buffer, Uint8Array.of(9)))).toEqual([1, 2, 9])
  })

  it('gives each layer as a read-only disk fetched whole at boot, in the lab\'s order', () => {
    expect(layerDisks(['network'], LAYERS)).toEqual([
      { kind: 'http', url: LAYERS.network.url, readOnly: true, prefetch: 2101248 }
    ])
    expect(layerDisks([], LAYERS)).toEqual([])
  })

  it('refuses a layer this page has no image for, rather than boot without it', () => {
    expect(() => layerDisks(['desktop'], LAYERS)).toThrow('desktop')
  })
})
