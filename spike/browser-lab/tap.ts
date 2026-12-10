// Adapted from unlab (https://github.com/gregbell/unlab), Copyright (c) 2026 Greg Bell, MIT licence.
// (src/runtime/tap.ts and src/runtime/nic-pipe.ts, trimmed for the spike: no queue bound, no `lost` detail.)
//
// A NIC beyond eth0: a TAP device that unlab's helper (unlab-nic.c, pushed to /run/unlab-nic) holds open
// in the guest. Its frames travel on the helper's stdin and stdout, each a big-endian 16-bit length and
// that many bytes; a zero-length frame from the helper says the device exists.
import type { KernelHandle } from 'unkernel'

const HEADER = 2

function packFrames(frames: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(frames.reduce((n, f) => n + HEADER + f.length, 0))
  let at = 0
  for (const f of frames) {
    out[at] = f.length >> 8
    out[at + 1] = f.length & 255
    out.set(f, at + HEADER)
    at += HEADER + f.length
  }
  return out
}

class FrameCutter {
  #left = new Uint8Array(0)
  push(chunk: Uint8Array): Uint8Array[] {
    let bytes = chunk
    if (this.#left.length > 0) {
      bytes = new Uint8Array(this.#left.length + chunk.length)
      bytes.set(this.#left)
      bytes.set(chunk, this.#left.length)
    }
    const frames: Uint8Array[] = []
    let at = 0
    while (bytes.length - at >= HEADER) {
      const end = at + HEADER + ((bytes[at] << 8) | bytes[at + 1])
      if (bytes.length < end) break
      frames.push(new Uint8Array(bytes.subarray(at + HEADER, end)))
      at = end
    }
    this.#left = new Uint8Array(bytes.subarray(at))
    return frames
  }
}

export async function openTap(
  vm: Pick<KernelHandle, 'spawn'>,
  opts: { name: string; mac: string; toSwitch: (f: Uint8Array) => void; lost: (reason: string) => void }
): Promise<{ deliver(frame: Uint8Array): void }> {
  const helper = await vm.spawn('/run/unlab-nic', ['tap', opts.name, opts.mac], { pty: false, user: 'root' })
  const made = Promise.withResolvers<void>()
  void (async () => {
    const cutter = new FrameCutter()
    for (const reader = helper.stdout.getReader(); ;) {
      const { done, value } = await reader.read()
      if (done) return
      for (const f of cutter.push(value)) f.length > 0 ? opts.toSwitch(f) : made.resolve()
    }
  })()
  helper.ended.then(end => { const r = `${opts.name} helper ended: ${JSON.stringify(end)}`; made.reject(new Error(r)); opts.lost(r) })

  const pipe = helper.stdin.getWriter()
  let queue: Uint8Array[] = []
  let writing = false
  const drain = async () => {
    writing = true
    while (queue.length > 0) {
      const frames = queue
      queue = []
      await pipe.write(packFrames(frames))
    }
    writing = false
  }
  await made.promise
  return { deliver(f) { queue.push(f); if (!writing) void drain() } }
}
