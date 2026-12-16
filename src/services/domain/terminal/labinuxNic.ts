/*! labinuxNic: adapted from unlab (https://github.com/gregbell/unlab),
 * src/runtime/tap.ts. Copyright (c) 2026 Greg Bell, MIT licence.
 * The full MIT licence text: Help, "Third-party software"
 * (/help-public/account/third-party-notices). */

// The page's side of a lab NIC on a machine that runs in the learner's
// browser: labinux-nic (the image's network layer) holds a TAP device named
// after the lab's port in the guest, and its frames and carrier orders cross
// the helper's stdin and stdout (labinuxNicRecords).
import { carrierOrder, packRecords, RecordCutter } from './labinuxNicRecords'

const HELPER = '/usr/local/bin/labinux-nic'

// Frames waiting for the helper's stdin, at most. A guest that floods its own
// lab (a bridge loop) loses frames past it rather than fill the page's memory.
const QUEUE_LIMIT = 256

/** What a NIC needs of its machine: unkernel's spawn, without a terminal. */
export interface NicMachine {
  spawn(file: string, args: string[], opts: { pty: false, user: 'root' }): Promise<{
    stdout: ReadableStream<Uint8Array>
    stdin: WritableStream<Uint8Array>
    ended: Promise<unknown>
  }>
}

export interface LabNicOptions {
  /** The lab's port name: the guest's interface. */
  port: string
  mac: string
  /** The cable is plugged in; a cut one starts with its link down. */
  connected: boolean
  toSwitch(frame: Uint8Array): void
  /** The helper ended: the NIC is gone, and says which. */
  lost(reason: string): void
}

export interface LabNic {
  /** A frame from the switch, for the guest. */
  deliver(frame: Uint8Array): void
  /** The link on the machine: down when its cable is cut. */
  setCarrier(on: boolean): void
}

export async function openLabNic(vm: NicMachine, opts: LabNicOptions): Promise<LabNic> {
  const helper = await vm.spawn(HELPER, ['tap', opts.port, opts.mac], { pty: false, user: 'root' })
  let ready!: () => void
  let failed!: (err: Error) => void
  const made = new Promise<void>((resolve, reject) => { ready = resolve; failed = reject })
  void (async () => {
    const cutter = new RecordCutter()
    for (const reader = helper.stdout.getReader(); ;) {
      const { done, value } = await reader.read()
      if (done) return
      for (const record of cutter.push(value)) {
        if (record.length > 0) opts.toSwitch(record)
        else ready()
      }
    }
  })()
  void helper.ended.then(end => {
    const reason = `${opts.port}: labinux-nic ended (${JSON.stringify(end)})`
    failed(new Error(reason))
    opts.lost(reason)
  })

  // Frames and orders, written in the order they came. Orders are never
  // dropped: a cut cable must not look plugged in.
  const pipe = helper.stdin.getWriter()
  let queue: Uint8Array[] = []
  let frames = 0
  let writing = false
  const drain = async () => {
    writing = true
    while (queue.length > 0) {
      const batch = queue
      queue = []
      frames = 0
      await pipe.write(packRecords(batch))
    }
    writing = false
  }
  const send = (record: Uint8Array) => {
    queue.push(record)
    if (!writing) void drain()
  }

  await made
  if (!opts.connected) await pipe.write(carrierOrder(false))
  return {
    deliver(frame) {
      if (frames >= QUEUE_LIMIT) return
      frames++
      send(frame)
    },
    setCarrier(on) {
      send(Uint8Array.of(on ? 1 : 0))
    }
  }
}
