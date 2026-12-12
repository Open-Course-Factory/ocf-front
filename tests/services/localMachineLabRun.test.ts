/**
 * A lab run of several machines in the learner's browser: one machine per
 * terminal of the run, all held by the tab together, booted on one shared
 * kernel with the layers each needs, wired to the run's switches, and served
 * through the run's one agent.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const bootOptions: Record<string, unknown>[] = []
const kernels: { stop: ReturnType<typeof vi.fn>; exec: ReturnType<typeof vi.fn>; exit(e: { kind: string, reason: string }): void }[] = []
// What the next kernel answers instead, once.
let slowKernel: object | undefined
vi.mock('unkernel', () => ({
  checkSupport: async () => ({ ok: true, problems: [] }),
  createKernel: async (opts: Record<string, unknown>) => {
    bootOptions.push(opts)
    let exit!: (e: { kind: string, reason: string }) => void
    const kernel = {
      exited: new Promise<{ kind: string, reason: string }>(r => { exit = r }),
      exit: (e: { kind: string, reason: string }) => exit(e),
      spawn: vi.fn(async () => ({ output: new ReadableStream(), write: vi.fn(), resize: vi.fn(), close: vi.fn(), ended: new Promise(() => {}) })),
      exec: vi.fn().mockResolvedValue({ stdout: 'out', stderr: '', exitCode: 0, signal: null }),
      stop: vi.fn().mockResolvedValue(undefined),
      ...slowKernel
    }
    slowKernel = undefined
    kernels.push(kernel)
    return kernel
  }
}))
const KERNEL = { compiled: true }
const INITRD = Uint8Array.of(7)
// The kernel's download, which a test may stall, once.
let kernelDownload: () => Promise<unknown> = async () => KERNEL
vi.mock('../../src/services/domain/terminal/labinuxKernel', () => ({
  sharedKernel: () => kernelDownload(),
  layerInitrd: async () => INITRD
}))
// The check of a prepared layer's bytes: let through, but by the test that checks it.
let checkLayer = async (run: unknown) => run
vi.mock('../../src/services/domain/terminal/labinuxBoot', () => ({
  checkedTemplateLayer: (run: unknown) => checkLayer(run),
  machineLayers: (base: string, { layers: names = [], templateLayer: template }: { layers?: string[], templateLayer?: { url: string } }) => [...names, ...template ? [`${template.url} over ${base}`] : []],
  layerDisks: (names: string[]) => names.map(name => ({ kind: 'http', url: `/${name}.erofs`, readOnly: true, prefetch: 1 }))
}))
const wired: { terminal: string, name: string }[] = []
const finished: string[] = []
const setLabPort = vi.fn(async (..._: unknown[]) => true)
vi.mock('../../src/services/domain/terminal/labinuxLab', () => ({
  wireLabMachine: async (terminal: string, _vm: unknown, lab: { name: string, nics: unknown[] }) => {
    if (!lab.nics.length) throw new Error(`${lab.name} cannot be wired`)
    wired.push({ terminal, name: lab.name })
  },
  finishLabBuild: async (_terminal: string, _vm: unknown, lab: { name: string }) => { finished.push(lab.name) },
  setLabPort: (...a: unknown[]) => setLabPort(...a),
  forgetLabMachine: vi.fn()
}))

// unkernel's desktop page, which the test DOM cannot load: the machine it hands out.
const desktop = { exited: new Promise(() => {}), spawn: vi.fn(), exec: vi.fn().mockResolvedValue({ stdout: 'from the desktop', stderr: '', exitCode: 0, signal: null }), stop: vi.fn().mockResolvedValue(undefined) }
const bootDesktop = vi.fn(async (..._: unknown[]) => desktop)
vi.mock('../../src/services/domain/terminal/localMachineDesktop', async original => ({
  ...await original<object>(), bootDesktop: (...a: unknown[]) => bootDesktop(...a)
}))

class FakeWebSocket {
  static OPEN = 1
  static instances: FakeWebSocket[] = []
  readyState = 0
  sent: string[] = []
  onopen: (() => void) | null = null
  onmessage: ((e: { data: string }) => void) | null = null
  onclose: ((e: { code: number }) => void) | null = null
  constructor(public url: string) { FakeWebSocket.instances.push(this) }
  send(data: string) { this.sent.push(data) }
  close() { this.readyState = 3 }
  open() { this.readyState = 1; this.onopen?.() }
}

import { finishBrowserLabBuild, openLocalConsole, setConsoleUser, setMachineRun, startLocalAgent, stopMachineOf } from '../../src/services/domain/terminal/localMachine'

const opts = { distroUrl: '/x.erofs', worker: true }
const settle = () => vi.advanceTimersByTimeAsync(0)
const nic = (port: string) => ({ port, switch: 'lan', connected: true })

function labRun(run: string, machines: Record<string, string>) {
  const agentTerminal = Object.values(machines)[0]
  for (const [name, terminal] of Object.entries(machines)) {
    setMachineRun(terminal, { apps: null, memoryMiB: 256, layers: ['network'], lab: { run, agentTerminal, name, nics: [nic('eth0')] } })
  }
}

describe('a lab run of several machines in the browser', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    FakeWebSocket.instances = []
    kernels.length = 0
    bootOptions.length = 0
    wired.length = 0
    vi.stubGlobal('WebSocket', FakeWebSocket)
  })
  afterEach(() => vi.useRealTimers())

  it('boots every machine of the run with its agent, on the shared kernel, with its layers and a build NIC on the run\'s mirror', async () => {
    labRun('run-1', { poste: 'local-p1', routeur: 'local-r1' })
    const agent = startLocalAgent('run-1', 'local-p1', 'tok', () => {}, opts)
    await settle()
    expect(kernels).toHaveLength(2)
    expect(bootOptions[0]).toMatchObject({ kernel: KERNEL, initrd: INITRD, memoryMiB: 256, disks: [expect.objectContaining({ kind: 'http', readOnly: true })] })
    // Each machine asks the Debian mirror as itself, with the key of the run's tab (ocf-core's MirrorAccess).
    const routes = bootOptions.map(o => (o.net as { backend: { routes: Record<string, string> } }).backend.routes['deb.debian.org'])
    const key = routes[0].split('/').at(-1)
    expect(routes[0]).toMatch(/\/local-machine\/apt\/local-p1\/[0-9a-f-]{36}$/)
    expect(routes[1]).toMatch(new RegExp(`/local-machine/apt/local-r1/${key}$`))
    expect(wired.map(w => w.name).sort()).toEqual(['poste', 'routeur'])
    expect(kernels.every(k => k.stop.mock.calls.length === 0)).toBe(true)
    agent.stop()
  })

  it('boots a machine with its template\'s prepared layer over the lab\'s', async () => {
    setMachineRun('local-t11', { apps: null, layers: ['network'], templateLayer: { url: 'frr', size: 13, on: ['a', 'b'] }, lab: { run: 'run-11', agentTerminal: 'local-t11', name: 'routeur', nics: [nic('eth0')] } })
    const agent = startLocalAgent('run-11', 'local-t11', 'tok', () => {}, opts)
    await settle()
    expect((bootOptions[0].disks as { url: string }[]).map(d => d.url)).toEqual(['/network.erofs', '/frr over /x.erofs.erofs'])
    // The machine says whether its sudo was already taken away, with the layer: the page may have booted without it.
    expect(kernels[0].exec.mock.calls[1][1][1]).toMatch(/^\[ -e \/usr\/lib\/kw-layers\/template \] \|\| \{ chmod u-s \/usr\/bin\/sudo.*; \}$/)
    agent.stop()
  })

  it('boots without its template\'s prepared layer when its bytes are not those ocf-core built', async () => {
    const real = await vi.importActual<typeof import('../../src/services/domain/terminal/labinuxBoot')>('../../src/services/domain/terminal/labinuxBoot')
    checkLayer = real.checkedTemplateLayer as typeof checkLayer
    vi.stubGlobal('fetch', async () => new Response('overwritten'))
    setMachineRun('local-t25', { apps: null, layers: ['network'], templateLayer: { url: 'frr', size: 13, on: ['a', 'b'], sha256: '0'.repeat(64) } })
    const agent = startLocalAgent('run-25', 'local-t25', 'tok', () => {}, opts)
    // The hash is the browser's own work, not a timer's: waited for.
    await vi.waitFor(() => expect(bootOptions).toHaveLength(1))
    expect((bootOptions[0].disks as { url: string }[]).map(d => d.url)).toEqual(['/network.erofs'])
    agent.stop()
    checkLayer = async run => run
    vi.unstubAllGlobals()
    vi.stubGlobal('WebSocket', FakeWebSocket)
  })

  it('boots a machine alone in its lab as any other: the shared kernel, its layers, sudo taken away', async () => {
    setMachineRun('local-l13', { apps: null, cpus: 1, layers: ['network'], templateLayer: { url: 'poste', size: 13, on: ['a', 'b'] } })
    const agent = startLocalAgent('run-13', 'local-l13', 'tok', () => {}, opts)
    await settle()
    expect(bootOptions[0]).toMatchObject({ kernel: KERNEL, initrd: INITRD })
    expect((bootOptions[0].disks as { url: string }[]).map(d => d.url)).toEqual(['/network.erofs', '/poste over /x.erofs.erofs'])
    expect(kernels[0].exec.mock.calls[1][1][1]).toContain('chmod u-s /usr/bin/sudo')
    expect(wired).toEqual([])
    agent.stop()
    stopMachineOf('local-l13')
  })

  it('runs a request on the machine it names, and cuts a cable on the run\'s network', async () => {
    labRun('run-2', { poste: 'local-p2', routeur: 'local-r2' })
    const agent = startLocalAgent('run-2', 'local-p2', 'tok', () => {}, opts)
    await settle()
    const socket = FakeWebSocket.instances[0]
    socket.open()
    socket.onmessage?.({ data: JSON.stringify({ id: 1, op: 'exec', machine: 'routeur', command: ['hostname'] }) })
    await settle()
    const routeur = kernels[1]
    expect(routeur.exec).toHaveBeenCalledWith('hostname', [], expect.objectContaining({ user: 'root' }))
    expect(JSON.parse(socket.sent.at(-1)!)).toMatchObject({ id: 1, exit_code: 0, stdout: 'out' })

    socket.onmessage?.({ data: JSON.stringify({ id: 2, op: 'set_port', machine: 'routeur', port: 'eth0', connected: false }) })
    await settle()
    expect(setLabPort).toHaveBeenCalledWith('local-r2', 'eth0', false)
    expect(JSON.parse(socket.sent.at(-1)!)).toEqual({ id: 2 })

    // A cable the machine could not cut: ocf-core hears it, rather than wait for an answer.
    setLabPort.mockRejectedValueOnce(new Error('link set failed'))
    socket.onmessage?.({ data: JSON.stringify({ id: 4, op: 'set_port', machine: 'routeur', port: 'eth0', connected: true }) })
    await settle()
    expect(JSON.parse(socket.sent.at(-1)!)).toEqual({ id: 4, error: 'link set failed' })

    socket.onmessage?.({ data: JSON.stringify({ id: 3, op: 'exec', machine: 'nowhere', command: ['true'] }) })
    await settle()
    expect(JSON.parse(socket.sent.at(-1)!)).toMatchObject({ id: 3, error: expect.stringContaining('nowhere') })
    agent.stop()
  })

  it('boots a desktop of the run in unkernel\'s desktop page, wired and served by the run\'s agent as any machine', async () => {
    labRun('run-9', { poste: 'local-p9' })
    setMachineRun('local-d9', { apps: ['python'], memoryMiB: 1024, layers: ['network'], lab: { run: 'run-9', agentTerminal: 'local-p9', name: 'bureau', nics: [nic('eth0')] } })
    const agent = startLocalAgent('run-9', 'local-p9', 'tok', () => {}, opts)
    await settle()
    expect(kernels).toHaveLength(1)
    expect(bootDesktop).toHaveBeenCalledWith('local-d9', expect.objectContaining({ apps: ['python'], memoryMiB: 1024 }), expect.objectContaining({ distroUrl: '/x.erofs' }))
    expect(wired.map(w => w.name).sort()).toEqual(['bureau', 'poste'])

    const socket = FakeWebSocket.instances[0]
    socket.open()
    socket.onmessage?.({ data: JSON.stringify({ id: 1, op: 'exec', machine: 'bureau', command: ['hostname'] }) })
    await settle()
    expect(JSON.parse(socket.sent.at(-1)!)).toMatchObject({ id: 1, exit_code: 0, stdout: 'from the desktop' })
    agent.stop()
    stopMachineOf('local-p9')
    await settle()
    expect(desktop.stop).toHaveBeenCalled()
  })

  it('gives a prepared desktop\'s user its sudo back, which the layer was built without', async () => {
    desktop.exec.mockClear()
    const lab = { run: 'run-12', agentTerminal: 'local-d12', name: 'bureau', nics: [nic('eth0')] }
    setMachineRun('local-d12', { apps: [], layers: ['network'], templateLayer: { url: 'samba', size: 13, on: ['a', 'b'] }, lab })
    const agent = startLocalAgent('run-12', 'local-d12', 'tok', () => {}, opts)
    await settle()
    expect(desktop.exec.mock.calls.slice(1).map(c => c[1][1])).toEqual([expect.stringMatching(/^\[ ! -e \/usr\/lib\/kw-layers\/template \] \|\| \{ chmod u\+s \/usr\/bin\/sudo/)])
    agent.stop()
    stopMachineOf('local-d12')
  })

  it.each([['console', null], ['desktop', []]])('waits for a slow %s to be up before its first command, 3 minutes at most', async (kind, apps) => {
    const exec = vi.fn((_file: string) => new Promise(() => {}))
    const stop = vi.fn().mockResolvedValue(undefined)
    if (apps) bootDesktop.mockResolvedValueOnce({ ...desktop, exec, stop } as never)
    else slowKernel = { exec, stop }
    const terminal = `local-slow-${kind}`
    setMachineRun(terminal, { apps, layers: ['network'], templateLayer: { url: 'poste', size: 13, on: ['a', 'b'] } })
    const onEnd = vi.fn()
    startLocalAgent(`run-${kind}`, terminal, 'tok', onEnd, opts)
    await vi.advanceTimersByTimeAsync(179_000)
    expect(onEnd).not.toHaveBeenCalled()
    expect(exec.mock.calls.map(c => c[0])).toEqual(['true'])
    // unkernel gives up after 30 s unless it is told otherwise.
    expect(((exec.mock.calls[0] as unknown[])[2] as { timeout: number }).timeout).toBeGreaterThan(180_000)

    await vi.advanceTimersByTimeAsync(1_000)
    expect(onEnd).toHaveBeenCalledExactlyOnceWith('boot_too_slow', 'the machine did not start within 180 s')
    expect(stop).toHaveBeenCalled()
  })

  it('gives a desktop 3 minutes in all, its page and its machine together', async () => {
    const exec = vi.fn((_file: string) => new Promise(() => {}))
    const stop = vi.fn().mockResolvedValue(undefined)
    bootDesktop.mockImplementationOnce(() => new Promise(started => setTimeout(() => started({ ...desktop, exec, stop }), 100_000)) as never)
    setMachineRun('local-d23', { apps: [], layers: ['network'] })
    const onEnd = vi.fn()
    startLocalAgent('run-23', 'local-d23', 'tok', onEnd, opts)
    await vi.advanceTimersByTimeAsync(180_000)
    expect(onEnd).toHaveBeenCalledExactlyOnceWith('boot_too_slow', 'the machine did not start within 180 s')
    expect(stop).toHaveBeenCalled()
  })

  it('says the computer is too slow when the kernel\'s download stalls, rather than wait for good', async () => {
    kernelDownload = () => new Promise(() => {})
    setMachineRun('local-k24', { apps: null, layers: ['network'] })
    const onEnd = vi.fn()
    startLocalAgent('run-24', 'local-k24', 'tok', onEnd, opts)
    await vi.advanceTimersByTimeAsync(180_000)
    kernelDownload = async () => KERNEL
    expect(onEnd).toHaveBeenCalledExactlyOnceWith('boot_too_slow', 'the machine did not start within 180 s')
  })

  it('gives a prepared desktop alone in its lab its sudo back too, and stops it when that fails', async () => {
    desktop.exec.mockClear()
    const prepared = { apps: [], layers: ['network'], templateLayer: { url: 'poste', size: 13, on: ['a', 'b'] } }
    setMachineRun('local-d14', prepared)
    const agent = startLocalAgent('run-14', 'local-d14', 'tok', () => {}, opts)
    await settle()
    expect(desktop.exec.mock.calls.slice(1).map(c => c[1][1])).toEqual([expect.stringContaining('chmod u+s /usr/bin/sudo')])
    agent.stop()
    stopMachineOf('local-d14')
    await settle()

    desktop.stop.mockClear()
    desktop.exec.mockResolvedValueOnce({ exitCode: 0 }).mockRejectedValueOnce(new Error('no answer'))
    setMachineRun('local-d15', prepared)
    const onEnd = vi.fn()
    startLocalAgent('run-15', 'local-d15', 'tok', onEnd, opts)
    await settle()
    expect(onEnd).toHaveBeenCalledWith('boot_failed', 'no answer')
    expect(desktop.stop).toHaveBeenCalled()
  })

  it('leaves no machine running when one cannot be wired to the lab', async () => {
    labRun('run-10', { poste: 'local-p10' })
    setMachineRun('local-d10', { apps: [], lab: { run: 'run-10', agentTerminal: 'local-p10', name: 'bureau', nics: [] } })
    desktop.stop.mockClear()
    const onEnd = vi.fn()
    startLocalAgent('run-10', 'local-p10', 'tok', onEnd, opts)
    await settle()
    expect(onEnd).toHaveBeenCalledWith('boot_failed', 'bureau cannot be wired')
    expect(kernels[0].stop).toHaveBeenCalled()
    expect(desktop.stop).toHaveBeenCalled()
  })

  it('stops every machine of the run when the page stops one, so none is left running unseen', async () => {
    labRun('run-5', { a: 'local-a5', b: 'local-b5' })
    const agent = startLocalAgent('run-5', 'local-a5', 'tok', () => {}, opts)
    await settle()
    agent.stop()
    stopMachineOf('local-a5')
    await settle()
    expect(kernels.map(k => k.stop.mock.calls.length)).toEqual([1, 1])
  })

  it('ends the run when any of its machines dies', async () => {
    labRun('run-6', { a: 'local-a6', b: 'local-b6' })
    const onEnd = vi.fn()
    startLocalAgent('run-6', 'local-a6', 'tok', onEnd, opts)
    await settle()
    kernels[1].exit({ kind: 'fatal', reason: 'out of memory' })
    await settle()
    expect(onEnd).toHaveBeenCalledWith('crashed', 'out of memory')
  })

  it('finishes the build of every machine of the run once, when the run is built', async () => {
    labRun('run-7', { a: 'local-a7', b: 'local-b7' })
    const agent = startLocalAgent('run-7', 'local-a7', 'tok', () => {}, opts)
    await settle()
    await finishBrowserLabBuild('run-7')
    await finishBrowserLabBuild('run-7')
    expect(finished.sort()).toEqual(['a', 'b'])
    agent.stop()
  })

  it('boots no machine of a lab whose main machine this tab does not hold, rather than boot the main one unasked', async () => {
    labRun('run-26', { main: 'local-m26', other: 'local-o26' })
    setConsoleUser('local-o26', undefined)
    openLocalConsole('local-o26', 80, 24, undefined, opts).onopen = () => {}
    await settle()
    expect(kernels).toHaveLength(0)
  })

  it('tells ocf-core which machine\'s console opened', async () => {
    labRun('run-8', { poste: 'local-p8', routeur: 'local-r8' })
    const agent = startLocalAgent('run-8', 'local-p8', 'tok', () => {}, opts)
    await settle()
    const socket = FakeWebSocket.instances[0]
    socket.open()
    setConsoleUser('local-r8', undefined)
    openLocalConsole('local-r8', 80, 24, undefined, opts).onopen = () => {}
    await settle()
    expect(socket.sent.map(m => JSON.parse(m))).toContainEqual({ event: 'console_attached', machine: 'routeur' })
    agent.stop()
  })

  it('boots the lab\'s other machines beside its main one, not once it is up, and stops them all when it is too slow', async () => {
    const stopMain = vi.fn().mockResolvedValue(undefined)
    slowKernel = { exec: vi.fn(() => new Promise(() => {})), stop: stopMain }
    const onEnd = vi.fn()
    // As the run page does: its agent starts as soon as the run is known, before the machines are told.
    startLocalAgent('run-22', 'local-a22', 'tok', onEnd, opts)
    labRun('run-22', { a: 'local-a22', b: 'local-b22' })
    await settle()
    expect(kernels).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(180_000)
    expect(onEnd).toHaveBeenCalledExactlyOnceWith('boot_too_slow', 'the machine did not start within 180 s')
    expect(stopMain).toHaveBeenCalled()
    expect(kernels[1].stop).toHaveBeenCalled()
  })

  // ocf-core's "open elsewhere" is a connected agent: the lock goes with it,
  // so another tab may take the lab once this one has left the run's page.
  it('holds the lab in this browser while its page\'s agent runs, and lets go with the agent', async () => {
    const letGo = vi.fn()
    const request = vi.spyOn(navigator.locks, 'request').mockImplementation((async (name: string, _opts: object, granted: (lock: Lock) => unknown) => {
      await granted({ name, mode: 'exclusive' })
      letGo(name)
    }) as never)
    labRun('run-21', { a: 'local-a21', b: 'local-b21' })
    const agent = startLocalAgent('run-21', 'local-a21', 'tok', () => {}, opts)
    await settle()
    expect(kernels).toHaveLength(2)
    expect(request).toHaveBeenCalledOnce()
    agent.stop()
    await settle()
    expect(letGo).toHaveBeenCalledExactlyOnceWith('labinux-run-run-21')
    expect(kernels.map(k => k.stop.mock.calls.length)).toEqual([0, 0])
    stopMachineOf('local-a21')
    request.mockRestore()
  })

  describe('with another tab of the browser holding the lab', () => {
    let request: ReturnType<typeof vi.spyOn>
    beforeEach(() => {
      request = vi.spyOn(navigator.locks, 'request').mockImplementation((async (_name: string, _opts: object, granted: (lock: null) => unknown) => granted(null)) as never)
    })
    afterEach(() => request.mockRestore())

    it('boots none of its machines, and says the lab is open elsewhere', async () => {
      labRun('run-20', { a: 'local-a20', b: 'local-b20' })
      const onEnd = vi.fn()
      startLocalAgent('run-20', 'local-a20', 'tok', onEnd, opts)
      await vi.advanceTimersByTimeAsync(10_000)
      expect(kernels).toHaveLength(0)
      expect(FakeWebSocket.instances).toHaveLength(0)
      expect(onEnd).toHaveBeenCalledExactlyOnceWith('other_tab')
      expect(request).toHaveBeenCalledWith('labinux-run-run-20', { ifAvailable: true }, expect.any(Function))
    })
  })

  it('stops another run\'s machines, never this run\'s', async () => {
    labRun('run-3', { a: 'local-a3', b: 'local-b3' })
    const first = startLocalAgent('run-3', 'local-a3', 'tok', () => {}, opts)
    await settle()
    first.stop()
    labRun('run-4', { a: 'local-a4' })
    const second = startLocalAgent('run-4', 'local-a4', 'tok', () => {}, opts)
    await settle()
    expect(kernels[0].stop).toHaveBeenCalled()
    expect(kernels[1].stop).toHaveBeenCalled()
    expect(kernels[2].stop).not.toHaveBeenCalled()
    second.stop()
  })
})
