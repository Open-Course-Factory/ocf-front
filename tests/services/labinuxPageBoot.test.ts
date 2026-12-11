/**
 * What the page says of the machines it boots, for the learner who waits:
 * how much of Linux is read, then each machine, up to ocf-core's turn.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

type Progress = { stage: string, what?: string, loaded?: number }
type Load = { onProgress(p: Progress): void, done(): void }
const gate = () => { let open!: () => void; const opened = new Promise<void>(r => { open = r }); return { opened, open } }
const fake = vi.hoisted(() => ({ load: null as Load | null, loneProgress: null as ((p: Progress) => void) | null, booted: null as any, wired: null as any }))

const kernel = {
  exited: new Promise(() => {}), spawn: vi.fn(), stop: vi.fn().mockResolvedValue(undefined),
  exec: vi.fn().mockResolvedValue({ stdout: '', stderr: '', exitCode: 0, signal: null })
}
vi.mock('unkernel', () => ({
  checkSupport: async () => ({ ok: true, problems: [] }),
  loadKernelModule: (_url: string, opts: { onProgress(p: Progress): void }) => new Promise(resolve => {
    fake.load = { onProgress: opts.onProgress, done: () => resolve({}) }
  }),
  createKernel: async (opts: { onProgress?: (p: Progress) => void }) => {
    fake.loneProgress = opts.onProgress ?? null
    await fake.booted.opened
    return kernel
  }
}))
vi.mock('../../src/services/domain/terminal/labinuxLab', () => ({
  wireLabMachine: () => fake.wired.opened, forgetLabMachine: vi.fn()
}))
vi.stubGlobal('WebSocket', class { send() {} close() {} })

import { setMachineRun, startLocalAgent, stopMachineOf } from '../../src/services/domain/terminal/localMachine'
import { pageBoot } from '../../src/services/domain/terminal/labinuxPageBoot'

const opts = { distroUrl: '/x.erofs', worker: true }
// The boot code loads its modules as it needs them: over waitFor's one second on a busy CI runner.
const SLOW_IMPORT = { timeout: 10_000 }

describe('the boot of the machines in this page', () => {
  beforeEach(() => {
    fake.booted = gate()
    fake.wired = gate()
  })

  it('follows a lab\'s machine from Linux loading to booted, and forgets it once stopped', async () => {
    const terminal = 'local-1'
    setMachineRun(terminal, { apps: null, lab: { run: 'r', agentTerminal: terminal, name: 'poste', layers: [], nics: [] } })
    const agent = startLocalAgent('r', terminal, 'tok', () => {}, opts)
    await vi.waitFor(() => expect(fake.load).not.toBeNull(), SLOW_IMPORT)
    fake.load!.onProgress({ stage: 'download', what: 'kernel', loaded: 8_200_000 })
    expect(pageBoot).toEqual({ linuxMB: 8, machines: { [terminal]: 'waiting' } })

    fake.load!.done()
    await vi.waitFor(() => expect(pageBoot.machines[terminal]).toBe('starting'), SLOW_IMPORT)
    fake.booted.open()
    await vi.waitFor(() => expect(pageBoot.machines[terminal]).toBe('plugging'), SLOW_IMPORT)
    fake.wired.open()
    await vi.waitFor(() => expect(pageBoot.machines[terminal]).toBe('booted'), SLOW_IMPORT)

    agent.stop()
    stopMachineOf(terminal)
    expect(pageBoot.machines).toEqual({})
  })

  it('follows a machine alone, whose kernel unkernel loads itself', async () => {
    const terminal = 'local-2'
    setMachineRun(terminal, { apps: null })
    const agent = startLocalAgent('r2', terminal, 'tok', () => {}, opts)
    await vi.waitFor(() => expect(fake.loneProgress).not.toBeNull(), SLOW_IMPORT)
    fake.loneProgress!({ stage: 'download', what: 'kernel', loaded: 3_000_000 })
    fake.loneProgress!({ stage: 'compile' })
    expect(pageBoot).toEqual({ linuxMB: 3, machines: { [terminal]: 'waiting' } })
    fake.loneProgress!({ stage: 'compiled' })
    expect(pageBoot.machines[terminal]).toBe('starting')
    fake.booted.open()
    await vi.waitFor(() => expect(pageBoot.machines[terminal]).toBe('booted'), SLOW_IMPORT)
    agent.stop()
  })
})
