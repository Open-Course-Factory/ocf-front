/**
 * A lab switch in the page, for machines that run in the learner's browser:
 * it learns where each address is, floods what it does not know, and a cut
 * cable carries nothing either way.
 */
import { describe, it, expect } from 'vitest'
import { LabinuxSwitch } from '../../src/services/domain/terminal/labinuxSwitch'

const MAC = { a: [2, 0, 0, 0, 0, 0xa], b: [2, 0, 0, 0, 0, 0xb], c: [2, 0, 0, 0, 0, 0xc] }
const BROADCAST = [255, 255, 255, 255, 255, 255]

function frame(to: number[], from: number[], payload = [0x08, 0x00, 1, 2, 3]): Uint8Array {
  return Uint8Array.from([...to, ...from, ...payload])
}

function switchWith(...names: string[]) {
  const sw = new LabinuxSwitch()
  const got: Record<string, Uint8Array[]> = {}
  for (const name of names) {
    got[name] = []
    sw.plug(name, {}, f => got[name].push(f))
  }
  return { sw, got }
}

describe('LabinuxSwitch', () => {
  it('floods a frame for an address it does not know, then sends straight to a learned one', () => {
    const { sw, got } = switchWith('a', 'b', 'c')
    sw.receive('a', frame(MAC.b, MAC.a))
    expect(got.b).toHaveLength(1)
    expect(got.c).toHaveLength(1)
    expect(got.a).toHaveLength(0)

    sw.receive('b', frame(MAC.a, MAC.b))
    expect(got.a).toHaveLength(1)
    expect(got.c).toHaveLength(1)
  })

  it('floods a broadcast to every other port', () => {
    const { sw, got } = switchWith('a', 'b', 'c')
    sw.receive('a', frame(BROADCAST, MAC.a))
    expect([got.a.length, got.b.length, got.c.length]).toEqual([0, 1, 1])
  })

  it('carries nothing on a cut cable, either way, until it is restored', () => {
    const { sw, got } = switchWith('a', 'b')
    sw.setConnected('b', false)
    sw.receive('a', frame(BROADCAST, MAC.a))
    sw.receive('b', frame(BROADCAST, MAC.b))
    expect([got.a.length, got.b.length]).toEqual([0, 0])

    sw.setConnected('b', true)
    sw.receive('a', frame(BROADCAST, MAC.a))
    expect(got.b).toHaveLength(1)
  })

  it('drops a frame too short to be Ethernet', () => {
    const { sw, got } = switchWith('a', 'b')
    sw.receive('a', Uint8Array.of(1, 2, 3))
    expect(got.b).toHaveLength(0)
  })

  it('keeps each access VLAN to itself', () => {
    const sw = new LabinuxSwitch()
    const got: Record<string, Uint8Array[]> = { a: [], b: [], c: [] }
    sw.plug('a', { vlan: 10 }, f => got.a.push(f))
    sw.plug('b', { vlan: 10 }, f => got.b.push(f))
    sw.plug('c', { vlan: 20 }, f => got.c.push(f))
    sw.receive('a', frame(BROADCAST, MAC.a))
    expect([got.b.length, got.c.length]).toEqual([1, 0])
    expect(got.b[0]).toEqual(frame(BROADCAST, MAC.a))
  })

  it('tags a VLAN on a trunk, and takes the tag off at an access port', () => {
    const sw = new LabinuxSwitch()
    const got: Record<string, Uint8Array[]> = { access: [], trunk: [] }
    sw.plug('access', { vlan: 10 }, f => got.access.push(f))
    sw.plug('trunk', { taggedVlans: [10, 20] }, f => got.trunk.push(f))

    sw.receive('access', frame(BROADCAST, MAC.a))
    expect(Array.from(got.trunk[0].subarray(12, 16))).toEqual([0x81, 0x00, 0x00, 10])
    expect(Array.from(got.trunk[0].subarray(16))).toEqual([0x08, 0x00, 1, 2, 3])

    const tagged20 = Uint8Array.from([...BROADCAST, ...MAC.b, 0x81, 0x00, 0x00, 20, 0x08, 0x00, 9])
    sw.receive('trunk', tagged20)
    expect(got.access).toHaveLength(0)
    const tagged10 = Uint8Array.from([...BROADCAST, ...MAC.b, 0x81, 0x00, 0x00, 10, 0x08, 0x00, 9])
    sw.receive('trunk', tagged10)
    expect(got.access[0]).toEqual(Uint8Array.from([...BROADCAST, ...MAC.b, 0x08, 0x00, 9]))
  })
})
