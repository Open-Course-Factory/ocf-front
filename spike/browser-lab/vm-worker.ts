// Adapted from unlab (https://github.com/gregbell/unlab), Copyright (c) 2026 Greg Bell, MIT licence.
// (src/runtime/vm-worker.ts and src/runtime/nic.ts: one machine per worker, its kernel run inline here
// so that eth0 can be a NetDevice; createKernel's own worker mode takes only a NetSpec.)
//
// Spike only: one machine, alone in this worker, eth0's frames posted to the page's switch.
import { createKernel, type Kernel, type NetDevice } from 'unkernel'

type ToVm =
  | { t: 'boot'; kernel: WebAssembly.Module; distro: string; mac: string; memoryMiB: number }
  | { t: 'frame'; f: Uint8Array }
  | { t: 'exec'; id: number; cmd: string; timeoutMs: number }
  | { t: 'push'; id: number; url: string; path: string }

const parseMac = (s: string) => Uint8Array.from(s.split(':').map(h => parseInt(h, 16)))

let kernel: Kernel | undefined
const nic: NetDevice = {
  mac: undefined,
  attach(k) { kernel = k },
  // The array may be a view into wasm memory, reused once this returns: post a right-sized copy.
  send(frame) {
    const f = frame.slice()
    self.postMessage({ t: 'frame', f }, [f.buffer])
  }
}

let vm: Awaited<ReturnType<typeof createKernel>> | undefined

self.onmessage = async (ev: MessageEvent<ToVm>) => {
  const m = ev.data
  if (m.t === 'frame') { kernel?.receiveFrame(m.f); return }
  if (m.t === 'boot') {
    // No MAC: no eth0, to time a boot that waits for no DHCP lease.
    if (m.mac) nic.mac = parseMac(m.mac)
    const t0 = performance.now()
    try {
      vm = await createKernel({ kernel: m.kernel, distro: m.distro, net: m.mac ? nic : undefined, memoryMiB: m.memoryMiB, cpus: 1 })
      const created = performance.now()
      // createKernel resolves once the kernel runs; the machine is usable once a command answers.
      await vm.exec('true', [], { user: 'root', signal: AbortSignal.timeout(120000), maxBuffer: 1024 })
      self.postMessage({ t: 'booted', createMs: Math.round(created - t0), firstExecMs: Math.round(performance.now() - t0) })
    } catch (e) {
      self.postMessage({ t: 'booted', error: String(e) })
    }
    return
  }
  if (m.t === 'exec') {
    try {
      const r = await vm!.exec('sh', ['-c', m.cmd], { user: 'root', signal: AbortSignal.timeout(m.timeoutMs), maxBuffer: 1 << 20 })
      self.postMessage({ t: 'exec', id: m.id, code: r.exitCode, out: r.stdout + r.stderr })
    } catch (e) {
      self.postMessage({ t: 'exec', id: m.id, code: -1, out: String(e) })
    }
    return
  }
  if (m.t === 'push') {
    // A file into the guest through exec's stdin (the agent's `push` op would do the same).
    const input = new Uint8Array(await (await fetch(m.url)).arrayBuffer())
    const r = await vm!.exec('sh', ['-c', `cat > ${m.path} && chmod 755 ${m.path}`], { user: 'root', input, maxBuffer: 1 << 16 })
    self.postMessage({ t: 'exec', id: m.id, code: r.exitCode, out: r.stdout + r.stderr })
    return
  }
}
