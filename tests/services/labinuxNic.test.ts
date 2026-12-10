/**
 * The page's side of a lab NIC: labinux-nic holds a TAP device in the guest,
 * and its frames and carrier orders cross its stdin and stdout.
 */
import { describe, it, expect, vi } from 'vitest'
import { openLabNic } from '../../src/services/domain/terminal/labinuxNic'
import { packRecords } from '../../src/services/domain/terminal/labinuxNicRecords'

function fakeHelper(write: (chunk: Uint8Array) => unknown = () => {}) {
  let out!: ReadableStreamDefaultController<Uint8Array>
  const stdout = new ReadableStream<Uint8Array>({ start: c => { out = c } })
  const written: number[][] = []
  const stdin = new WritableStream<Uint8Array>({ write: chunk => { written.push(Array.from(chunk)); return write(chunk) as Promise<void> } })
  let end!: (e: unknown) => void
  const ended = new Promise(r => { end = r })
  const spawn = vi.fn(async () => ({ stdout, stdin, ended }))
  return { vm: { spawn }, spawn, say: (bytes: Uint8Array) => out.enqueue(bytes), written, end }
}

const settle = () => new Promise(r => setTimeout(r, 0))
const FRAME = Uint8Array.from({ length: 20 }, (_, i) => i)

describe('openLabNic', () => {
  it('starts labinux-nic on the port, and is ready once the helper says the device exists', async () => {
    const h = fakeHelper()
    const opening = openLabNic(h.vm, { port: 'eth1', mac: '52:54:00:00:00:01', connected: true, toSwitch: vi.fn(), lost: vi.fn() })
    await settle()
    expect(h.spawn).toHaveBeenCalledWith('/usr/local/bin/labinux-nic', ['tap', 'eth1', '52:54:00:00:00:01'], { pty: false, user: 'root' })
    h.say(packRecords([new Uint8Array(0)]))
    await opening
  })

  it('hands the switch every frame the guest sends, and the guest every frame from the switch', async () => {
    const h = fakeHelper()
    const toSwitch = vi.fn()
    const opening = openLabNic(h.vm, { port: 'eth1', mac: '52:54:00:00:00:01', connected: true, toSwitch, lost: vi.fn() })
    h.say(packRecords([new Uint8Array(0), FRAME]))
    const nic = await opening
    await settle()
    expect(toSwitch).toHaveBeenCalledWith(FRAME)

    nic.deliver(FRAME)
    await settle()
    expect(h.written.flat()).toEqual(Array.from(packRecords([FRAME])))
  })

  it('cuts the link on the machine when the cable is cut, and raises it when restored', async () => {
    const h = fakeHelper()
    const opening = openLabNic(h.vm, { port: 'eth1', mac: '52:54:00:00:00:01', connected: false, toSwitch: vi.fn(), lost: vi.fn() })
    h.say(packRecords([new Uint8Array(0)]))
    const nic = await opening
    nic.setCarrier(true)
    await settle()
    // A cable already cut when the machine boots is down from the start.
    expect(h.written.flat()).toEqual([0, 1, 0, 0, 1, 1])
  })

  it('keeps a bounded queue, so a guest flooding its own lab cannot freeze the page', async () => {
    let release!: () => void
    const blocked = new Promise<void>(r => { release = r })
    const h = fakeHelper(() => blocked)
    const opening = openLabNic(h.vm, { port: 'eth1', mac: '52:54:00:00:00:01', connected: true, toSwitch: vi.fn(), lost: vi.fn() })
    h.say(packRecords([new Uint8Array(0)]))
    const nic = await opening
    for (let i = 0; i < 10_000; i++) nic.deliver(FRAME)
    release()
    await settle()
    await settle()
    const framesWritten = h.written.reduce((n, chunk) => n + chunk.length, 0) / (FRAME.length + 2)
    expect(framesWritten).toBeLessThan(10_000)
  })

  it('says when the helper ends', async () => {
    const h = fakeHelper()
    const lost = vi.fn()
    const opening = openLabNic(h.vm, { port: 'eth1', mac: '52:54:00:00:00:01', connected: true, toSwitch: vi.fn(), lost })
    h.say(packRecords([new Uint8Array(0)]))
    await opening
    h.end({ exitCode: 1 })
    await settle()
    expect(lost).toHaveBeenCalledWith(expect.stringContaining('eth1'))
  })
})
