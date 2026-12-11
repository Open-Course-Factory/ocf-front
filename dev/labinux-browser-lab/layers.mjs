// The routing lab's machines (a router, a file server, a workstation), prepared or not: their setup scripts run in
// the page as today, or a layer prepared from each script boots instead (local-machine-image template-builds/).
// Says which services run, whether the lab works, and the time and the memory both take.
// Usage: node dev/labinux-browser-lab/layers.mjs [port] [layers.json] [case]
//   layers.json: { router: { script, layer: { url, size, on } }, files: { script, layer } }, script being a path
//   case: scripts (today), prepared, missing (the layers' files are gone), misfit (built on other images)
//   DESKTOP=1: the file server shows a desktop.
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { memory } from './memory.mjs'

const [PORT = '4105', LAYERS, CASE = 'prepared'] = process.argv.slice(2)
const templates = JSON.parse(readFileSync(LAYERS, 'utf8'))
const given = {
  scripts: () => undefined,
  prepared: layer => layer,
  missing: layer => ({ ...layer, url: layer.url.replace(/\.erofs$/, '-gone.erofs') }),
  misfit: layer => ({ ...layer, on: ['0000000000000000', layer.on[1]] })
}[CASE]

const browser = await chromium.launch()
const page = await browser.newPage()
page.on('console', m => { if (m.type() === 'error' || /layer|left out/.test(m.text())) console.log('[page]', m.text().slice(0, 250)) })
await page.goto(`http://localhost:${PORT}/dev/labinux-browser-lab/index.html`)
await page.waitForFunction(() => window.lab)
const lab = (fn, ...args) => page.evaluate(([fn, args]) => window.lab[fn](...args), [fn, args])
const exec = async (machine, command) => {
  const r = await lab('exec', machine, command, 300)
  return { code: r.exit_code, said: ((r.stdout ?? '') + (r.stderr ?? '') + (r.error ?? '')).trim() }
}
const show = async (machine, command) => {
  const { code, said } = await exec(machine, command)
  console.log(`\n[${machine}] $ ${command}\n${said}${code ? ` [exit ${code}]` : ''}`)
}
const nic = (port, name) => ({ port, switch: name, connected: true })
let peak = 0
const watching = setInterval(() => { peak = Math.max(peak, memory()) }, 1000)

const started = Date.now()
const seconds = () => ((Date.now() - started) / 1000).toFixed(1)
await lab('boot', 'run-layers', [
  { name: 'poste', terminal: 'local-00000000', memoryMiB: 1024, nics: [nic('eth0', 'lan1')] },
  { name: 'routeur', terminal: 'local-00000001', memoryMiB: 1024, nics: [nic('lan1', 'lan1'), nic('lan2', 'lan2')], templateLayer: given(templates.router.layer) },
  { name: 'fichiers', terminal: 'local-00000002', memoryMiB: 1024, nics: [nic('eth0', 'lan2')], templateLayer: given(templates.files.layer), apps: process.env.DESKTOP ? [] : undefined }
])
console.log(`${CASE}: booted in ${seconds()} s`)
// As ocf-core: a machine that has its template's layer needs no script.
await Promise.all([['routeur', templates.router], ['fichiers', templates.files]].map(async ([name, template]) => {
  const { said } = await exec(name, 'cat /usr/lib/kw-layers/template')
  if (/^[0-9a-f]+$/.test(said)) return console.log(`${name} has its layer, ${said}: no script`)
  const script = Buffer.from(readFileSync(template.script)).toString('base64')
  const { code, said: output } = await exec(name, `echo ${script} | base64 -d > /root/setup; bash /root/setup; code=$?; rm /root/setup; exit $code`)
  console.log(`${name} has no layer: its script ran, exit ${code} ${code ? output.slice(-400) : ''}`)
}))
await lab('finishBuild', 'run-layers')
console.log(`ready in ${seconds()} s; memory: ${memory()} MiB, at most ${Math.max(peak, memory())}`)

await show('routeur', 'ls /usr/lib/kw-layers; systemctl is-active frr; pgrep -a zebra; cat /proc/sys/net/ipv4/ip_forward; dpkg -l frr tcpdump | grep ^ii | cut -c1-60; stat -c %a /usr/bin/sudo; grep -c NOPASSWD /etc/sudoers')
await show('fichiers', 'ls /usr/lib/kw-layers; systemctl is-active smbd; pgrep -a smbd | head -1; cat /srv/commun/bienvenue.txt; stat -c %a /usr/bin/sudo; ls /etc/sudoers.d')
await exec('poste', 'ip addr add 10.1.0.2/24 dev eth0; ip route replace default via 10.1.0.1')
await exec('routeur', 'ip addr add 10.1.0.1/24 dev lan1; ip addr add 10.2.0.1/24 dev lan2')
await exec('fichiers', 'ip addr add 10.2.0.2/24 dev eth0; ip route replace default via 10.2.0.1')
await show('poste', 'ping -c 2 -W 2 10.2.0.2 | tail -2; nc -vz -w 3 10.2.0.2 445')
clearInterval(watching)
await browser.close()
