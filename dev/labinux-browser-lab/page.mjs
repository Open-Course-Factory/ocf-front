// Drives the product's own run page on a browser lab of three machines, one of them a desktop, with
// no ocf-core: this script answers the page's API calls and is the other end of the run's agent
// (its setup and checks, and the cables the page cuts). Needs the desktop page too (README.md).
// Usage: node dev/labinux-browser-lab/page.mjs [vite's port, or the front's URL] [out dir] [machine shown as a desktop: bureau, or serveur, the main one]
//   [machine that fails to boot: the run stops there, on what each tab shows]
// INTERNET=1: the desktop and the machine `client` are cabled to the internet too, and that cable is cut and plugged
// back; INTERNET=cut: the desktop's is cut before the page loads. RELAY: the internet relay's URL, if one runs.
// SETUP: a command run on the desktop's machine while the lab is prepared. CHROMIUM_ARGS: the browser's, separated by |.
import { chromium } from '@playwright/test'
import { memory } from './memory.mjs'

const FRONT = process.argv[2]?.startsWith('http') ? process.argv[2] : `http://localhost:${process.argv[2] || '4105'}`
const OUT = process.argv[3] || '/tmp'
const DESKTOP = process.argv[4] || 'bureau'
const BROKEN = process.argv[5]

const RUN = 'run-desktop'
const ADDRESSES = { serveur: '10.88.0.1', bureau: '10.88.0.2', client: '10.88.0.3' }
const NAMES = Object.keys(ADDRESSES)
// As ocf-core's ids, which the Debian mirror's path takes nothing else for.
const terminalOf = name => `local-0000000${NAMES.indexOf(name)}`
const soon = new Date(Date.now() + 3_600_000).toISOString()
const capabilities = { supervision: false, command_history: false, exposed_ports: false, rewiring: true, packet_capture: true, persistence: false, needs_device_fit: true }
const NIC = { port: 'eth0', switch: 'lan', connected: true }
const INTERNET = process.env.INTERNET
// Every cable of the lab, by machine.
const nicsOf = name => INTERNET && [DESKTOP, 'client'].includes(name)
  ? [NIC, { port: 'wan', switch: 'internet', connected: !(INTERNET === 'cut' && name === DESKTOP) }]
  : [NIC]
let status = 'provisioning'

const run = () => ({
  id: RUN, scenario_id: 'sc', status, provisioning_phase: status === 'provisioning' ? 'setup_script' : '', current_step: 1, started_at: new Date().toISOString(), terminal_session_id: terminalOf('serveur'),
  runtime: 'local', capabilities, console: { kind: 'in_page' }, machine_display: 'terminal',
  machine_boot: { jit: true, verbose: false, display: true, sound: false, append: '', console_hidden: true },
  scenario_text: { title: 'Un poste de travail sur le réseau' },
  lab: {
    allow_rewiring: true,
    machines: NAMES.map((name, order) => ({
      name, order, kind: order ? 'client' : 'server', x: order * 220, y: 0, terminal_session_id: terminalOf(name), memory_mib: 1024, layers: [name === BROKEN ? 'missing' : 'network'], nics: nicsOf(name),
      ...(process.env.RELAY ? { relay: { urls: [process.env.RELAY], token: 'harness' } } : {}),
      ...(name === DESKTOP ? { display: 'desktop', apps: ['python'], console: { kind: 'in_page_desktop' } } : { display: 'terminal', console: { kind: 'in_page' } })
    })),
    switches: [{ name: 'lan', kind: 'lab', x: 220, y: 180 }, ...(INTERNET ? [{ name: 'internet', kind: 'internet', x: 440, y: 180 }] : [])],
    cables: NAMES.flatMap(machine => nicsOf(machine).map(nic => ({ machine, ...nic })))
  }
})
const step = {
  step_order: 1, position: 1, step_orders: [1], total_steps: 1, title: 'Joindre le serveur', step_type: 'terminal', status: 'active',
  text: `Depuis le poste de travail, lancez \`ping -c 3 ${ADDRESSES.serveur}\`{{exec}}.`, hints_total_count: 0, hints_revealed: 0
}
const ANSWERS = [
  [/\/auth\/me$/, () => ({ id: 'u', username: 'lea', display_name: 'Léa', email: 'lea@example.test', email_verified: true, roles: ['Member'] })],
  [/\/terminals\/user-sessions/, () => [{ session_id: terminalOf('serveur'), name: 'lab', status: 'active', state: 'running', expires_at: soon, runtime: 'local', capabilities }]],
  [/\/scenario-sessions\/(by-terminal\/[^/]+|[^/]+(\/info)?)$/, run],
  [/\/(current-step|step\/\d+)$/, () => step],
  [/\/users\/me\/settings/, () => ({ theme: 'light', preferred_language: 'fr' })]
]

// Why ocf-core refuses the next cable change, when it does.
let refusal = null
// The run's agent, as ocf-core drives it.
let agent = null
const pending = new Map()
let nextId = 1
const ask = request => new Promise(resolve => {
  const id = nextId++
  pending.set(id, resolve)
  agent.send(JSON.stringify({ id, ...request }))
})
const exec = async (machine, command) => {
  const r = await ask({ op: 'exec', machine, command: ['sh', '-c', command], timeout: 120 })
  return ((r.stdout ?? '') + (r.stderr ?? '') + (r.error ?? '')).trim() + (r.exit_code ? ` [exit ${r.exit_code}]` : '')
}
const show = async (label, machine, command) => console.log(`\n--- ${label} [${machine}] $ ${command}\n${await exec(machine, command)}`)

const browser = await chromium.launch({ args: process.env.CHROMIUM_ARGS?.split('|') })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR' })
await context.addInitScript(expires => {
  if (window.top !== window) return
  localStorage.setItem('ocf_access_token', 'harness')
  localStorage.setItem('ocf_expires_at', String(expires))
}, Date.now() + 3_600_000)
const page = await context.newPage()
page.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text().slice(0, 300)) })
page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)))
await page.route(/\/api\/v1\//, async route => {
  const { pathname } = new URL(route.request().url())
  const cable = pathname.match(/\/machines\/([^/]+)\/ports\/([^/]+)$/)
  if (cable && refusal) return route.fulfill({ status: 403, json: { reason: refusal } })
  if (cable) await ask({ op: 'set_port', machine: cable[1], port: cable[2], connected: route.request().postDataJSON().connected })
  const answer = ANSWERS.find(([path]) => path.test(pathname))
  await route.fulfill({ json: cable ? {} : answer ? answer[1]() : { data: [] } })
})
await page.routeWebSocket(/\/scenario-sessions\/.*\/agent/, ws => {
  agent = ws
  ws.onMessage(data => {
    const reply = JSON.parse(String(data))
    pending.get(reply.id)?.(reply)
  })
})

const started = Date.now()
await page.goto(`${FRONT}/terminal-session/${terminalOf('serveur')}`)
await page.getByTestId('lab-run-workspace').waitFor({ timeout: 60_000 })
const tab = async name => {
  await page.locator('.ocf-lab-run-terminals [role="tab"]', { hasText: name }).click()
  await page.waitForTimeout(800)
}
const desktopFrame = page.locator('iframe.labinux-desktop-frame')
// Under every tab: what is said of the whole lab, and no desktop over it.
const coveredUnderEveryTab = async said => {
  for (const name of [...NAMES, DESKTOP]) {
    await tab(name)
    const shown = await page.locator(said).isVisible()
    const desktop = await desktopFrame.count() ? await desktopFrame.evaluate(f => f.style.visibility) : 'gone'
    console.log(`${name}'s tab: ${said} ${shown ? 'shown' : 'NOT SHOWN'}, the desktop ${desktop}, "Le bureau démarre" ${await page.getByText('Le bureau démarre').isVisible() ? 'SHOWN' : 'not shown'}`)
  }
}
if (BROKEN) {
  await page.getByTestId('local-machine-banner').waitFor({ state: 'attached', timeout: 60_000 })
  await coveredUnderEveryTab('[data-testid="local-machine-banner"]')
  await page.screenshot({ path: `${OUT}/${DESKTOP}-broken-${BROKEN}.png` })
  await browser.close()
  process.exit()
}
await tab(DESKTOP)
while (!agent) await page.waitForTimeout(200)
await coveredUnderEveryTab('[data-testid="scenario-provisioning-overlay"]')
await desktopFrame.evaluate(frame => { frame.contentWindow.labinuxSameWindow = true })
console.log(`three machines booted and wired in ${Date.now() - started} ms; memory: ${memory()} MiB`)
await page.screenshot({ path: `${OUT}/${DESKTOP}-0-building.png` })
if (process.env.SETUP) await show('setup', DESKTOP, process.env.SETUP)
for (const name of NAMES) await exec(name, `ip addr add ${ADDRESSES[name]}/24 dev eth0; touch /tmp/built`)
status = 'active'

const onDesktop = (fn, arg) => desktopFrame.evaluate((frame, [body, value]) => new Function('KW', 'arg', body)(frame.contentWindow.KW, value), [`return (${fn})(KW, arg)`, arg])
const learnerScreen = () => onDesktop(`KW => { const t = KW.windows.list().find(w => w.name === 'lab'); return t ? KW.windows.text(t.n) : '' }`)
const typeOnDesktop = line => onDesktop(`(KW, line) => KW.windows.send(KW.windows.list().find(w => w.name === 'lab').n, line)`, `${line}\r`)
const until = async (what, test, ms = 60_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(300)) if (await test()) return
  await page.screenshot({ path: `${OUT}/failed.png` })
  throw new Error(`${what}: not within ${ms} ms`)
}
await until('the learner\'s terminal', async () => (await learnerScreen()).includes('⇒'))
const fits = () => desktopFrame.evaluate(f => {
  const [a, b] = [f, document.querySelector('.labinux-desktop-area')].map(el => el.getBoundingClientRect())
  return f.style.visibility === 'visible' && ['left', 'top', 'width', 'height'].every(k => Math.abs(a[k] - b[k]) < 1) && `${a.width}x${a.height}`
})
await until('the desktop in its place', fits)
console.log(`built: the desktop fills its place (${await fits()}), not reloaded: ${await desktopFrame.evaluate(f => f.contentWindow.labinuxSameWindow === true)}`)
console.log(`memory, the desktop in use: ${memory()} MiB`)

await show('the layer and the cables', DESKTOP, 'cat /usr/lib/kw-layers/*; command -v labinux-nic ping tcpdump; ip -br link')
const target = ADDRESSES[DESKTOP === 'serveur' ? 'client' : 'serveur']
await typeOnDesktop(`ping -c 3 ${target}`)
await until('the desktop\'s ping', async () => /3 received/.test(await learnerScreen()))
console.log('\n--- the learner\'s terminal on the desktop\n' + (await learnerScreen()).trimEnd())
for (const [theme, width, height] of [['light', 1440, 900], ['light', 1366, 768], ['dark', 1440, 900], ['dark', 1366, 768]]) {
  // The desktop page follows the browser's colours, not the app's.
  await page.emulateMedia({ colorScheme: theme })
  await page.evaluate(value => document.documentElement.setAttribute('data-theme', value), theme)
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}/${DESKTOP}-${theme}-${width}x${height}.png` })
}

// Its cable, cut and plugged back from the equipment list as a learner does.
const fold = page.getByTestId('lab-run-map-fold')
if (await fold.getAttribute('aria-expanded') === 'false') await fold.click()
const cable = page.locator(`[data-testid="lab-equipment-cable"][title="${DESKTOP} eth0"]`)
await cable.click()
await page.waitForTimeout(1000)
await show('cable cut', DESKTOP, `ip -br link show eth0; ip link show eth0 | head -1; ping -c 2 -W 1 ${target} | tail -2`)
await page.screenshot({ path: `${OUT}/${DESKTOP}-cut.png` })
await cable.click()
await page.waitForTimeout(1500)
await show('cable restored', DESKTOP, `ip link show eth0 | head -1; ping -c 3 -W 1 ${target} | tail -2`)

// The internet's cable: the desktop's from the list, the console machine's from the drawing.
if (INTERNET) {
  const reach = name => show(`its internet`, name, 'ip link show wan | head -1; ip -4 -br addr show wan; ip route | grep wan; rm -rf /var/lib/apt/lists/*; timeout 100 apt-get -o Acquire::Retries=0 update > /tmp/apt 2>&1; tail -2 /tmp/apt; getent hosts example.com || echo "no DNS"; timeout 8 bash -c "exec 3<>/dev/tcp/example.com/80; printf \'GET / HTTP/1.0\\r\\nHost: example.com\\r\\n\\r\\n\' >&3; head -1 <&3" 2>/dev/null || echo "no connection"')
  const said = async () => `"${await page.getByTestId('lab-run-status').innerText()}"`
  const inList = page.locator(`[data-testid="lab-equipment-cable"][title="${DESKTOP} wan"]`)
  const change = async (click, what) => {
    await click()
    await page.waitForTimeout(1500)
    console.log(`\n=== ${what}: ${await said()}`)
  }
  await reach(DESKTOP)
  if (INTERNET !== 'cut') {
    await change(() => inList.click(), `${DESKTOP}'s cut in the list`)
    await page.screenshot({ path: `${OUT}/${DESKTOP}-internet-cut.png` })
    await reach(DESKTOP)
  }
  refusal = 'internet_cut'
  await change(() => inList.click(), 'plugging back refused')
  await page.screenshot({ path: `${OUT}/${DESKTOP}-internet-refused.png` })
  refusal = null
  await change(() => inList.click(), `${DESKTOP}'s plugged back`)
  await reach(DESKTOP)

  await page.locator('#tab-map-drawing').click()
  await page.waitForTimeout(1000)
  const drawn = page.locator('.vue-flow__edge[data-id="cable:client:wan"] .vue-flow__edge-interaction')
  await reach('client')
  await change(() => drawn.dispatchEvent('click'), "client's cut on the drawing")
  await page.screenshot({ path: `${OUT}/${DESKTOP}-internet-drawing.png` })
  await reach('client')
  await change(() => drawn.dispatchEvent('click'), "client's plugged back")
  await reach('client')
  await page.locator('#tab-map-list').click()
  // The drawing squeezed the desktop: its terminal rewraps once it has its width back.
  await page.waitForTimeout(1500)
}

// Another tab and back: the same desktop, its terminal as it was left.
await typeOnDesktop('echo kept-$((40+2))')
const source = await desktopFrame.evaluate(frame => frame.src)
const other = NAMES.find(name => name !== DESKTOP)
await tab(other)
console.log(`\n${other}'s tab open: the desktop is ${await desktopFrame.evaluate(f => f.style.visibility)}`)
await page.screenshot({ path: `${OUT}/${DESKTOP}-other-tab.png` })
await tab(DESKTOP)
console.log(`back on ${DESKTOP}'s: ${await desktopFrame.evaluate(f => f.style.visibility)}, not reloaded: ${await desktopFrame.evaluate((f, src) => f.contentWindow.labinuxSameWindow === true && f.src === src, source)}, its terminal kept: ${/kept-42/.test(await learnerScreen())}`)

// A command of the lab's text goes to the open tab's machine.
await page.locator('.exec-command').first().click()
await until('the pasted command', async () => (await learnerScreen()).trimEnd().endsWith(`ping -c 3 ${ADDRESSES.serveur}`), 10_000)
console.log('the clicked command is in the desktop\'s terminal')
console.log(`memory, at the end: ${memory()} MiB`)
await browser.close()
