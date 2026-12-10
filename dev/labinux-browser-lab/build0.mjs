// build0 during the build, then given up (no internet) or renamed (internet); memory under a setup-like load.
// Usage (vite running on 4105 with the env of README.md): node dev/labinux-browser-lab/build0.mjs [machines] [memoryMiB] [MiB written per machine]
import { readFileSync, readdirSync } from 'node:fs'
import { chromium } from '@playwright/test'
const N = Number(process.argv[2] || 3), MEM = Number(process.argv[3] || 1024), LOAD = Number(process.argv[4] || 200)
function descendants(pid) {
  const kids = new Map()
  for (const d of readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue
    try { const ppid = Number(readFileSync(`/proc/${d}/stat`, 'utf8').split(') ')[1].split(' ')[1]); if (!kids.has(ppid)) kids.set(ppid, []); kids.get(ppid).push(Number(d)) } catch {} }
  const out = []; const walk = p => (kids.get(p) || []).forEach(c => { out.push(c); walk(c) }); walk(pid); return out
}
const pss = p => { try { return Number(readFileSync(`/proc/${p}/smaps_rollup`, 'utf8').match(/Pss:\s+(\d+)/)[1]) / 1024 } catch { return 0 } }
const memory = () => Math.round(descendants(process.pid).map(pss).reduce((a, b) => a + b, 0))
const browser = await chromium.launch()
const page = await browser.newPage()
page.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()) })
await page.goto('http://localhost:4105/dev/labinux-browser-lab/index.html')
await page.waitForFunction(() => window.lab)
const lab = (fn, ...args) => page.evaluate(([fn, args]) => window.lab[fn](...args), [fn, args])
const sh = async (m, c, t = 60) => { const r = await lab('exec', m, c, t); return ((r.stdout ?? '') + (r.stderr ?? '') + (r.error ?? '')).trim() + (r.exit_code ? ` [exit ${r.exit_code}]` : '') }
const base = memory()
const nic = (port, sw) => ({ port, switch: sw, connected: true })
const machines = [
  { name: 'r', terminal: 'local-b0-r', memoryMiB: MEM, internetPort: 'wan', nics: [nic('eth0', 'lan'), nic('wan', 'internet')] },
  ...Array.from({ length: N - 1 }, (_, i) => ({ name: `m${i}`, terminal: `local-b0-m${i}`, memoryMiB: MEM, nics: [nic('eth0', 'lan')] }))
]
console.log(`boot ${N} x ${MEM} MiB:`, await lab('boot', 'run-b0', machines))
await new Promise(r => setTimeout(r, 8000))
const idle = memory()
console.log('--- during the build, r:\n' + await sh('r', 'ip -br addr'))
console.log('--- during the build, m0:\n' + await sh('m0', 'ip -br addr; ip route'))
await sh('r', 'ip addr add 10.88.0.1/24 dev eth0')
for (let i = 0; i < N - 1; i++) await sh(`m${i}`, `ip addr add 10.88.0.${11 + i}/24 dev eth0`)
console.log('--- m0 pings r across the lab cable named eth0:\n' + await sh('m0', 'ping -c 2 -W 1 10.88.0.1 | tail -2'))
// A setup that installs packages writes to the root's upper layer, which is memory: LOAD MiB per machine.
await Promise.all(machines.map(m => sh(m.name, `dd if=/dev/urandom of=/root/load bs=1M count=${LOAD} 2>&1 | tail -1`, 120)))
await new Promise(r => setTimeout(r, 3000))
const loaded = memory()
await lab('finishBuild', 'run-b0')
console.log('--- built, r (internet):\n' + await sh('r', 'ip -br addr; ip route'))
console.log('--- built, m0 (no internet):\n' + await sh('m0', 'ip -br addr; ip route; echo routes=$(ip route | wc -l)'))
console.log('--- built, m0 pings r:\n' + await sh('m0', 'ping -c 2 -W 1 10.88.0.1 | tail -2'))
console.log(`PSS MiB: page without machines ${base}, ${N} idle ${idle}, after ${LOAD} MiB written per machine ${loaded}`)
await page.screenshot({ path: process.env.SHOT || '/tmp/build0.png' })
await browser.close()
