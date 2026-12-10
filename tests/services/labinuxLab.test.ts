/**
 * A browser lab run's network in the page: each machine's lab ports are TAP
 * devices held by labinux-nic, plugged into the run's switches, and a cut
 * cable is a link down on the machine.
 */
import { describe, it, expect, vi } from 'vitest'
import { finishLabBuild, forgetLabMachine, setLabPort, wireLabMachine, type MachineLab } from '../../src/services/domain/terminal/labinuxLab'
import { packRecords } from '../../src/services/domain/terminal/labinuxNicRecords'

interface FakeNic { port: string, say(bytes: Uint8Array): void, written: number[][] }

function fakeMachine(execOk = true) {
  const nics: FakeNic[] = []
  const exec = vi.fn(async () => ({ stdout: '', stderr: '', exitCode: execOk ? 0 : 1, signal: null }))
  const spawn = vi.fn(async (_file: string, args: string[]) => {
    let out!: ReadableStreamDefaultController<Uint8Array>
    const written: number[][] = []
    const nic = {
      port: args[1],
      say: (b: Uint8Array) => out.enqueue(b),
      written
    }
    nics.push(nic)
    queueMicrotask(() => nic.say(packRecords([new Uint8Array(0)])))
    return {
      stdout: new ReadableStream<Uint8Array>({ start: c => { out = c } }),
      stdin: new WritableStream<Uint8Array>({ write: c => { written.push(Array.from(c)) } }),
      ended: new Promise(() => {})
    }
  })
  return { vm: { exec, spawn }, exec, spawn, nics }
}

const settle = () => new Promise(r => setTimeout(r, 0))
const lab = (over: Partial<MachineLab>): MachineLab => ({ run: 'run-1', agentTerminal: 't-main', name: 'a', layers: ['network'], nics: [], ...over })
const BROADCAST_FRAME = Uint8Array.from([255, 255, 255, 255, 255, 255, 2, 0, 0, 0, 0, 1, 0x08, 0x00, 1, 2])
const commands = (exec: ReturnType<typeof vi.fn>) => exec.mock.calls.map(c => (c[1] as string[]).join(' '))

describe('a browser lab run\'s network', () => {
  it('gives each lab port a TAP device of its name, up, on the run\'s switch, and carries frames between machines', async () => {
    const a = fakeMachine()
    const b = fakeMachine()
    await wireLabMachine('t-a', a.vm, lab({ run: 'run-w', name: 'a', nics: [{ port: 'eth0', switch: 'lan', connected: true }] }))
    await wireLabMachine('t-b', b.vm, lab({ run: 'run-w', name: 'b', nics: [{ port: 'eth1', switch: 'lan', connected: true }] }))
    expect(a.spawn.mock.calls[0][1]).toEqual(['tap', 'eth0', expect.stringMatching(/^52:54:00(:[0-9a-f]{2}){3}$/)])
    expect(commands(a.exec).some(c => c.includes('ip link set eth0 up'))).toBe(true)

    a.nics[0].say(packRecords([BROADCAST_FRAME]))
    await settle()
    expect(b.nics[0].written.flat()).toEqual(Array.from(packRecords([BROADCAST_FRAME])))
  })

  it('cuts a cable at the switch and on the machine, and restores it', async () => {
    const a = fakeMachine()
    const b = fakeMachine()
    await wireLabMachine('t-c', a.vm, lab({ run: 'run-c', name: 'a', nics: [{ port: 'eth0', switch: 'lan', connected: true }] }))
    await wireLabMachine('t-d', b.vm, lab({ run: 'run-c', name: 'b', nics: [{ port: 'eth0', switch: 'lan', connected: true }] }))

    expect(setLabPort('t-d', 'eth0', false)).toBe(true)
    await settle()
    expect(b.nics[0].written.flat()).toEqual([0, 1, 0])
    a.nics[0].say(packRecords([BROADCAST_FRAME]))
    await settle()
    expect(b.nics[0].written.flat()).toEqual([0, 1, 0])

    setLabPort('t-d', 'eth0', true)
    a.nics[0].say(packRecords([BROADCAST_FRAME]))
    await settle()
    expect(b.nics[0].written.flat()).toEqual([0, 1, 0, 0, 1, 1, ...packRecords([BROADCAST_FRAME])])
  })

  it('takes a stopped machine off its switches', async () => {
    const a = fakeMachine()
    const b = fakeMachine()
    await wireLabMachine('t-s1', a.vm, lab({ run: 'run-s', name: 'a', nics: [{ port: 'eth0', switch: 'lan', connected: true }] }))
    await wireLabMachine('t-s2', b.vm, lab({ run: 'run-s', name: 'b', nics: [{ port: 'eth0', switch: 'lan', connected: true }] }))
    forgetLabMachine('t-s2')
    a.nics[0].say(packRecords([BROADCAST_FRAME]))
    await settle()
    expect(b.nics[0].written).toEqual([])
    expect(setLabPort('t-s2', 'eth0', false)).toBe(false)
  })

  it('knows no port it did not wire', () => {
    expect(setLabPort('t-none', 'eth9', false)).toBe(false)
  })

  it('moves the machine\'s own NIC to build0 before the TAPs, so every port name, eth0 included, is the lab\'s', async () => {
    const m = fakeMachine()
    await wireLabMachine('t-b0', m.vm, lab({ run: 'run-b0', nics: [{ port: 'eth0', switch: 'lan', connected: true }] }))
    const order = commands(m.exec)
    expect(order[0]).toContain('ip link set eth0 name build0')
    expect(order[0]).toContain('labinux-nic plain build0')
    expect(m.spawn.mock.calls[0][1].slice(0, 2)).toEqual(['tap', 'eth0'])
  })

  it('takes build0 down once the run is built, on a machine with no cable to the internet', async () => {
    const m = fakeMachine()
    await finishLabBuild(m.vm, lab({ run: 'run-f1', nics: [{ port: 'eth0', switch: 'lan', connected: true }] }))
    expect(commands(m.exec).join('; ')).toMatch(/ip link set build0 down.*ip addr flush dev build0/)
  })

  it('gives build0 the internet cable\'s port name once the run is built, and keeps it', async () => {
    const m = fakeMachine()
    await finishLabBuild(m.vm, lab({ run: 'run-f2', internetPort: 'wan', nics: [{ port: 'wan', switch: 'internet', connected: true }] }))
    expect(commands(m.exec).join('; ')).toContain('ip link set build0 name wan')
    expect(commands(m.exec).join('; ')).not.toContain('down')
  })

  it('refuses a machine with lab cables but no labinux-nic, rather than boot it unplugged', async () => {
    const m = fakeMachine(false)
    await expect(wireLabMachine('t-n', m.vm, lab({ run: 'run-n', layers: [], nics: [{ port: 'eth0', switch: 'lan', connected: true }] })))
      .rejects.toThrow('labinux-nic')
  })
})
