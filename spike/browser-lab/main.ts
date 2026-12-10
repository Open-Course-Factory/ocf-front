// Spike: two browser machines on one L2 switch in the page. Driven from run.mjs through window.lab.
// Not product code. Two ways to give a machine a lab NIC, both measured:
//   - "eth0": the kernel runs inline in a worker of our own (vm-worker.ts) and eth0 is a NetDevice;
//   - "tap":  the kernel runs in unkernel's own worker mode (as localMachine.ts does today) and the lab
//             NIC is a TAP device (eth1) held by unlab's helper in the guest, its frames on the
//             helper's stdin/stdout (tap.ts).
import { createKernel, loadKernelModule, type WorkerKernel } from 'unkernel'
import { openTap } from './tap'

// Compiled once on this thread and posted to every machine, as unlab does (kernel.ts).
// Served from public/ because vite refuses node_modules reached through a symlinked worktree.
const kernelModule = loadKernelModule('/local-machine/unkernel.wasm', { smp: false })
const DISTRO = '/local-machine/debian.erofs'

interface Result { code: number | null; out: string }
interface LabMachine {
  deliver(frame: Uint8Array): void
  exec(cmd: string, timeoutMs: number): Promise<Result>
  push(url: string, path: string): Promise<Result>
}
interface Port { machine: LabMachine; up: boolean; frames: number; dropped: number }

// A learning switch: MAC -> port, flood the unknown and broadcast. A port that is down drops both ways.
// ponytail: no VLANs, no MAC ageing; unlab's fabric.ts has both for step 5.
const ports = new Map<string, Port>()
const macTable = new Map<string, string>()
const macKey = (f: Uint8Array, at: number) => Array.from(f.subarray(at, at + 6)).join(':')

function forward(from: string, f: Uint8Array) {
  const src = ports.get(from)
  if (!src) return
  if (!src.up) { src.dropped++; return }
  src.frames++
  macTable.set(macKey(f, 6), from)
  const known = f[0] & 1 ? undefined : macTable.get(macKey(f, 0))
  for (const [name, p] of ports) {
    if (name === from || !p.up || (known && known !== name)) continue
    p.machine.deliver(f.slice())
  }
}

let nextId = 0

async function bootInline(name: string, mac: string, memoryMiB: number) {
  const kernel = await kernelModule
  const worker = new Worker(new URL('./vm-worker.ts', import.meta.url), { type: 'module' })
  const pending = new Map<number, (r: Result) => void>()
  const ask = (msg: object) => new Promise<Result>(resolve => {
    const id = nextId++
    pending.set(id, resolve)
    worker.postMessage({ ...msg, id })
  })
  const machine: LabMachine = {
    deliver: f => worker.postMessage({ t: 'frame', f }, [f.buffer]),
    exec: (cmd, timeoutMs) => ask({ t: 'exec', cmd, timeoutMs }),
    push: (url, path) => ask({ t: 'push', url, path })
  }
  ports.set(name, { machine, up: true, frames: 0, dropped: 0 })
  return new Promise(resolve => {
    worker.onmessage = (ev) => {
      const m = ev.data
      if (m.t === 'frame') forward(name, m.f)
      else if (m.t === 'booted') resolve(m)
      else if (m.t === 'exec') pending.get(m.id)?.(m)
    }
    worker.postMessage({ t: 'boot', kernel, distro: DISTRO, mac, memoryMiB })
  })
}

async function bootTap(name: string, mac: string, memoryMiB: number) {
  const t0 = performance.now()
  // No `net`: the guest has no eth0, so it waits for no DHCP lease. The product would keep eth0 on Wisp.
  const vm = await createKernel({ kernel: await kernelModule, distro: DISTRO, memoryMiB, cpus: 1, worker: true }) as WorkerKernel
  const run = async (cmd: string, timeoutMs: number, input?: Uint8Array): Promise<Result> => {
    try {
      const r = await vm.exec('sh', ['-c', cmd], { user: 'root', input, signal: AbortSignal.timeout(timeoutMs), maxBuffer: 1 << 20 })
      return { code: r.exitCode, out: r.stdout + r.stderr }
    } catch (e) { return { code: -1, out: String(e) } }
  }
  const push = async (url: string, path: string) =>
    run(`cat > ${path} && chmod 755 ${path}`, 30000, new Uint8Array(await (await fetch(url)).arrayBuffer()))
  await run('true', 120000)
  const firstExecMs = Math.round(performance.now() - t0)
  await push('/local-machine/unlab-nic', '/run/unlab-nic')
  const tap = await openTap(vm, { name: 'eth1', mac, toSwitch: f => forward(name, f), lost: r => console.error(r) })
  ports.set(name, { machine: { deliver: f => tap.deliver(f), exec: (c, t) => run(c, t), push }, up: true, frames: 0, dropped: 0 })
  return { firstExecMs, tapReadyMs: Math.round(performance.now() - t0) }
}

const boot = (name: string, mac: string, memoryMiB: number, mode: 'eth0' | 'tap' = 'eth0') =>
  mode === 'tap' ? bootTap(name, mac, memoryMiB) : bootInline(name, mac, memoryMiB)
const exec = (name: string, cmd: string, timeoutMs = 30000) => ports.get(name)!.machine.exec(cmd, timeoutMs)
const push = (name: string, url: string, path: string) => ports.get(name)!.machine.push(url, path)
const setPort = (name: string, up: boolean) => { ports.get(name)!.up = up }
const counters = () => Object.fromEntries([...ports].map(([n, p]) => [n, { up: p.up, frames: p.frames, dropped: p.dropped }]))

Object.assign(window, { lab: { boot, exec, push, setPort, counters } })
document.body.textContent = `isolated=${crossOriginIsolated}`
