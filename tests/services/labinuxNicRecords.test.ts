/**
 * The records a lab NIC's helper (labinux-nic, in the guest) reads and writes:
 * a 16-bit big-endian length, then that many bytes. A 1-byte record on its
 * stdin is a carrier order.
 */
import { describe, it, expect } from 'vitest'
import { packRecords, RecordCutter, carrierOrder } from '../../src/services/domain/terminal/labinuxNicRecords'

describe('labinux-nic records', () => {
  it('packs frames, each behind its length', () => {
    expect(Array.from(packRecords([Uint8Array.of(1, 2, 3), Uint8Array.of(9)])))
      .toEqual([0, 3, 1, 2, 3, 0, 1, 9])
  })

  it('cuts records out of chunks, whatever their boundaries', () => {
    const cutter = new RecordCutter()
    expect(cutter.push(Uint8Array.of(0, 0, 0))).toEqual([new Uint8Array(0)])
    expect(cutter.push(Uint8Array.of(2, 7))).toEqual([])
    expect(cutter.push(Uint8Array.of(8, 0, 1, 5))).toEqual([Uint8Array.of(7, 8), Uint8Array.of(5)])
  })

  it('says carrier off as 00 01 00 and carrier on as 00 01 01', () => {
    expect(Array.from(carrierOrder(false))).toEqual([0, 1, 0])
    expect(Array.from(carrierOrder(true))).toEqual([0, 1, 1])
  })
})
