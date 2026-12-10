// Drives dev/labinux-browser-lab: three machines on one switch, booted by the product's code
// from the published images; a ping across the switch, a cut, a restore. Measures boot and memory.
// Usage (vite running on PORT with the env of README.md): node dev/labinux-browser-lab/run.mjs [port] [memoryMiB] [machines, 3 or more]
import { chromium } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'

const PORT = process.argv[2] || '4105'
const MEM = Number(process.argv[3] || 256)
const COUNT = Math.max(3, Number(process.argv[4] || 3))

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
const pss = pid => { try { return Number(readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8').match(/Pss:\s+(\d+)/)[1]) / 1024 } catch { return 0 } }
const memory = () => {
  const per = descendants(process.pid).map(pss)
  return { totalPssMiB: Math.round(per.reduce((s, x) => s + x, 0)), biggestPssMiB: Math.round(Math.max(...per)) }
}

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
page.on('console', m => { if (m.type() === 'error' || m.text().includes('[local machine]')) console.log('[page]', m.text()) })
page.on('pageerror', e => console.log('[pageerror]', String(e)))
await page.goto(`http://localhost:${PORT}/dev/labinux-browser-lab/index.html`)
await page.waitForFunction(() => window.lab, null, { timeout: 60000 })
console.log(await page.textContent('body'), '| memoryMiB per machine:', MEM)
console.log('memory, no machine:', memory())

const lab = (fn, ...args) => page.evaluate(([fn, args]) => window.lab[fn](...args), [fn, args])
const show = async (label, machine, cmd) => {
  const r = await lab('exec', machine, cmd, 30)
  console.log(`\n--- ${label} [${machine}] $ ${cmd}\n${(r.stdout ?? '') + (r.stderr ?? '') + (r.error ?? '')}`.trimEnd() + `\n(exit ${r.exit_code})`)
  return r
}

const nic = (port, sw) => ({ port, switch: sw, connected: true })
const machines = [
  { name: 'a', terminal: 'local-harness-a', memoryMiB: MEM, nics: [nic('eth0', 'lan')] },
  { name: 'b', terminal: 'local-harness-b', memoryMiB: MEM, nics: [nic('eth0', 'lan')] },
  { name: 'c', terminal: 'local-harness-c', memoryMiB: MEM, nics: [nic('eth1', 'lan')] },
  ...Array.from({ length: COUNT - 3 }, (_, i) => ({ name: `d${i}`, terminal: `local-harness-d${i}`, memoryMiB: MEM, nics: [nic('eth0', 'lan')] }))
]
const wall = Date.now()
console.log(`boot ${machines.length} machines:`, await lab('boot', 'run-harness', machines), 'wall ms:', Date.now() - wall)
await new Promise(r => setTimeout(r, 10000))
console.log(`memory, ${machines.length} machines idle:`, memory())

await show('layers and tools', 'a', 'cat /usr/lib/kw-layers/*; command -v labinux-nic ping; id -un; ip -br link')
const ips = { a: '10.88.0.11', b: '10.88.0.12', c: '10.88.0.13' }
for (const m of machines.slice(0, 3)) await show('address', m.name, `ip addr add ${ips[m.name]}/24 dev ${m.nics[0].port} && ip -br addr show ${m.nics[0].port}`)
await show('cable in: a pings b and c', 'a', 'ping -c 2 -W 1 10.88.0.12 | tail -2; ping -c 2 -W 1 10.88.0.13 | tail -2')
console.log('\ncut b eth0:', await lab('setPort', 'b', 'eth0', false))
await new Promise(r => setTimeout(r, 500))
await show('cable cut: b\'s link', 'b', 'ip -br link show eth0; echo carrier=$(cat /sys/class/net/eth0/carrier 2>&1)')
await show('cable cut: a pings b (fails), c (works)', 'a', 'ping -c 2 -W 1 10.88.0.12 | tail -2; ping -c 2 -W 1 10.88.0.13 | tail -2')
console.log('\nrestore b eth0:', await lab('setPort', 'b', 'eth0', true))
await new Promise(r => setTimeout(r, 1500))
await show('cable restored: b\'s link', 'b', 'ip -br link show eth0; echo carrier=$(cat /sys/class/net/eth0/carrier)')
await show('cable restored: a pings b', 'a', 'ping -c 3 -W 1 10.88.0.12 | tail -2')
await page.screenshot({ path: process.env.SHOT || '/tmp/labinux-harness.png' })
await browser.close()
