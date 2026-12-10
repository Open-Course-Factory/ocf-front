// Drives spike/browser-lab: boots two machines, pings across the switch, cuts and restores the cable,
// and measures boot time, memory (PSS of the browser's processes) and idle CPU.
// Usage (vite running on 4103): node spike/browser-lab/run.mjs [memoryMiB] [eth0|tap]
import { chromium } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'

const MEM = Number(process.argv[2] || 1024)
const MODE = process.argv[3] || 'eth0'
const NIC = MODE === 'tap' ? 'eth1' : 'eth0'
const URL = 'http://localhost:4103/spike/browser-lab/index.html'

function descendants(pid) {
  const kids = new Map()
  for (const d of readdirSync('/proc')) {
    if (!/^\d+$/.test(d)) continue
    try {
      const ppid = Number(readFileSync(`/proc/${d}/stat`, 'utf8').split(') ')[1].split(' ')[1])
      if (!kids.has(ppid)) kids.set(ppid, [])
      kids.get(ppid).push(Number(d))
    } catch {}
  }
  const out = []
  const walk = p => (kids.get(p) || []).forEach(c => { out.push(c); walk(c) })
  walk(pid)
  return out
}
const field = (pid, file, key) => {
  try { return Number(readFileSync(`/proc/${pid}/${file}`, 'utf8').match(new RegExp(`${key}:\\s+(\\d+)`))[1]) } catch { return 0 }
}
// MiB of PSS, summed, and the biggest single process (the renderer that runs the workers).
function memory() {
  const per = descendants(process.pid).map(p => ({ p, pss: field(p, 'smaps_rollup', 'Pss') / 1024, rss: field(p, 'status', 'VmRSS') / 1024 }))
  const top = per.sort((a, b) => b.pss - a.pss)[0]
  return { totalPssMiB: Math.round(per.reduce((s, x) => s + x.pss, 0)), rendererPssMiB: Math.round(top.pss), rendererRssMiB: Math.round(top.rss) }
}
const ticks = () => descendants(process.pid).reduce((s, p) => {
  try { const f = readFileSync(`/proc/${p}/stat`, 'utf8').split(') ')[1].split(' '); return s + Number(f[11]) + Number(f[12]) } catch { return s }
}, 0)
async function idleCpu(seconds) {
  const t0 = ticks(); await new Promise(r => setTimeout(r, seconds * 1000))
  return `${Math.round((ticks() - t0) / seconds)}% of one core`   // clock ticks are 1/100 s
}
const settle = () => new Promise(r => setTimeout(r, 10000))

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
page.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()) })
await page.goto(URL)
console.log(await page.textContent('body'), 'memoryMiB per machine:', MEM, 'mode:', MODE, 'lab NIC:', NIC)
await settle()
console.log('memory, no machine:', memory())

const lab = (fn, ...args) => page.evaluate(([fn, args]) => window.lab[fn](...args), [fn, args])
const show = async (label, name, cmd, timeoutMs) => {
  const r = await lab('exec', name, cmd, timeoutMs)
  console.log(`\n--- ${label} (${name}: ${cmd}) exit ${r.code}\n${r.out.trim()}`)
  return r
}

let w = Date.now(); console.log('boot a:', await lab('boot', 'a', '52:54:00:88:00:11', MEM, MODE), 'wall ms incl. kernel compile:', Date.now() - w)
await settle()
console.log('memory, 1 machine idle:', memory())
w = Date.now(); console.log('boot b:', await lab('boot', 'b', '52:54:00:88:00:12', MEM, MODE), 'wall ms:', Date.now() - w)
await settle()
console.log('memory, 2 machines idle:', memory())
console.log('CPU, 2 machines idle over 30 s:', await idleCpu(30))

await show('tools', 'a', 'command -v ip ping arping nc python3 busybox bash; ip -br link; uname -r')
for (const [n, ip] of [['a', '10.88.0.11'], ['b', '10.88.0.12']]) {
  await show('address', n, `ip addr flush dev ${NIC}; ip addr add ${ip}/24 dev ${NIC} && ip link set ${NIC} up && ip -br addr show ${NIC}`)
}
// The image has no ping: push Debian trixie's arm64 iputils-ping binary (public/local-machine/ping-arm64, see README).
console.log('push ping:', await lab('push', 'a', '/local-machine/ping-arm64', '/usr/local/bin/ping'))
await show('ping libs', 'a', 'ldd /usr/local/bin/ping')
// Without it: a TCP connect to a closed port proves the path (b answers RST: "refused";
// no answer: timeout), and ip neigh shows whether ARP got through.
const probe = 'sleep 1; ip neigh flush all; if command -v ping >/dev/null; then ping -c 3 -W 1 10.88.0.12; else timeout 3 bash -c "echo > /dev/tcp/10.88.0.12/9" ; echo "connect exit $?"; fi; ip neigh show 10.88.0.12'
await show('cable in', 'a', probe, 20000)
await lab('setPort', 'b', false)
await show('cable cut', 'a', probe, 20000)
await lab('setPort', 'b', true)
await show('cable restored', 'a', probe, 20000)
// Full-size frames, then loss under load: where a TAP over the helper's stdio could fall behind eth0.
await show('full MTU', 'a', 'ping -c 3 -M do -s 1472 10.88.0.12 | tail -2', 20000)
await show('flood', 'a', 'ping -q -c 500 -i 0.002 -s 1400 10.88.0.12 | tail -2', 60000)
console.log('\nswitch counters:', await lab('counters'))
await browser.close()
