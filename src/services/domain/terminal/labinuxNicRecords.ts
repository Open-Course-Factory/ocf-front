/*! labinuxNicRecords: adapted from unlab (https://github.com/gregbell/unlab),
 * src/runtime/tap.ts and nic-pipe.ts. Copyright (c) 2026 Greg Bell, MIT
 * licence. The full MIT licence text: Help, "Third-party software"
 * (/help-public/account/third-party-notices). */

// The records a lab NIC's helper (labinux-nic, in the guest) reads on its
// stdin and writes on its stdout: a 16-bit big-endian length, then that many
// bytes (local-machine-image labinux-nic/PROTOCOL.md). An Ethernet frame is
// never shorter than its 14-byte header, so a 1-byte record on stdin is an
// order, never a frame. An empty record on stdout says the device exists.

const HEADER = 2

/** Frames (or orders) as one write to the helper's stdin. */
export function packRecords(records: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(records.reduce((n, r) => n + HEADER + r.length, 0))
  let at = 0
  for (const r of records) {
    out[at] = r.length >> 8
    out[at + 1] = r.length & 255
    out.set(r, at + HEADER)
    at += HEADER + r.length
  }
  return out
}

/** The helper's stdout, cut back into its records whatever the chunks' boundaries. */
export class RecordCutter {
  #left = new Uint8Array(0)

  push(chunk: Uint8Array): Uint8Array[] {
    let bytes = chunk
    if (this.#left.length > 0) {
      bytes = new Uint8Array(this.#left.length + chunk.length)
      bytes.set(this.#left)
      bytes.set(chunk, this.#left.length)
    }
    const records: Uint8Array[] = []
    let at = 0
    while (bytes.length - at >= HEADER) {
      const end = at + HEADER + ((bytes[at] << 8) | bytes[at + 1])
      if (bytes.length < end) break
      records.push(bytes.slice(at + HEADER, end))
      at = end
    }
    this.#left = bytes.slice(at)
    return records
  }
}

/** The order that sets the NIC's carrier: a cut cable is a link down on the machine. */
export function carrierOrder(on: boolean): Uint8Array {
  return packRecords([Uint8Array.of(on ? 1 : 0)])
}
