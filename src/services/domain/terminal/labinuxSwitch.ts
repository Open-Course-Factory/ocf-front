/*! labinuxSwitch: adapted from unlab (https://github.com/gregbell/unlab),
 * src/runtime/fabric.ts: learning per VLAN, access and trunk ports, tags put
 * on and taken off at the port. Copyright (c) 2026 Greg Bell, MIT licence.
 * The full MIT licence text: Help, "Third-party software"
 * (/help-public/account/third-party-notices). */

// One switch of a lab whose machines run in the learner's browser. Every
// cable goes from a machine's port to a switch, never from switch to switch,
// so unlab's cable queues, spanning tree and storm control have nothing to
// do here and are left out. A frame is forwarded inside the call that
// brought it.
//
// A cable's port is untagged (VLAN 0 here: Incus's plain bridge), an access
// port of `vlan`, or a trunk carrying `taggedVlans` tagged, its untagged
// frames in `vlan` (0 without). A cut cable carries nothing either way.

export interface SwitchPortConfig {
  vlan?: number
  taggedVlans?: number[]
}

interface Port {
  native: number
  tagged: Set<number>
  connected: boolean
  deliver(frame: Uint8Array): void
}

const ETH_HEADER = 14
const TAG = 4
// The longest frame Ethernet carries, tag included; anything longer is dropped.
const ETH_MAX = 1518 + TAG
const TPID = 0x8100
const UNTAGGED = 0

function macAt(frame: Uint8Array, at: number): string {
  return Array.from(frame.subarray(at, at + 6)).join(':')
}

function vlanTag(frame: Uint8Array): number | null {
  return ((frame[12] << 8) | frame[13]) === TPID ? ((frame[14] & 0x0f) << 8) | frame[15] : null
}

function withoutTag(frame: Uint8Array): Uint8Array {
  const out = new Uint8Array(frame.length - TAG)
  out.set(frame.subarray(0, 12))
  out.set(frame.subarray(12 + TAG), 12)
  return out
}

function withTag(frame: Uint8Array, vlan: number): Uint8Array {
  const out = new Uint8Array(frame.length + TAG)
  out.set(frame.subarray(0, 12))
  out.set([TPID >> 8, TPID & 0xff, vlan >> 8, vlan & 0xff], 12)
  out.set(frame.subarray(12), 12 + TAG)
  return out
}

export class LabinuxSwitch {
  #ports = new Map<string, Port>()
  // Where each address was last seen, per VLAN: a VLAN is a switch of its own.
  #tables = new Map<number, Map<string, string>>()

  /** Plugs a machine's port in; `deliver` gets each frame for it, which it may keep. */
  plug(key: string, config: SwitchPortConfig, deliver: (frame: Uint8Array) => void): void {
    this.#ports.set(key, {
      native: config.vlan ?? UNTAGGED,
      tagged: new Set(config.taggedVlans ?? []),
      connected: true,
      deliver
    })
  }

  /** Takes a machine's port out: a stopped machine. */
  unplug(key: string): void {
    this.#ports.delete(key)
    for (const table of this.#tables.values()) {
      for (const [mac, port] of table) if (port === key) table.delete(mac)
    }
  }

  /** Cuts (false) or restores (true) the cable of a port. */
  setConnected(key: string, connected: boolean): void {
    const port = this.#ports.get(key)
    if (port) port.connected = connected
  }

  /** A frame a machine sent on its port. */
  receive(from: string, frame: Uint8Array): void {
    const source = this.#ports.get(from)
    if (!source?.connected || frame.length < ETH_HEADER || frame.length > ETH_MAX) return
    const tag = vlanTag(frame)
    if (tag !== null && !source.tagged.has(tag)) return
    const vlan = tag ?? source.native
    const plain = tag === null ? frame : withoutTag(frame)

    const table = this.#tableOf(vlan)
    table.set(macAt(plain, 6), from)
    const broadcast = (plain[0] & 1) === 1
    const known = broadcast ? undefined : table.get(macAt(plain, 0))
    for (const [key, port] of this.#ports) {
      if (key === from || !port.connected || (known && known !== key)) continue
      if (port.native === vlan) port.deliver(plain === frame ? frame.slice() : plain.slice())
      else if (port.tagged.has(vlan)) port.deliver(withTag(plain, vlan))
    }
  }

  #tableOf(vlan: number): Map<string, string> {
    let table = this.#tables.get(vlan)
    if (!table) {
      table = new Map()
      this.#tables.set(vlan, table)
    }
    return table
  }
}
