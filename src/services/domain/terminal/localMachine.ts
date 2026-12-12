/**
 * The machine that runs in the learner's browser (unkernel: Linux compiled to
 * WebAssembly), and its agent. The only module that knows unkernel; it is
 * loaded when a local run first needs its machine, so a page that never opens
 * one downloads none of it.
 */
import type { NetSpec } from 'unkernel'
import type { MachineBoot, MachineRelay } from '../scenario/scenarioSessionService'
import { LocalConsoleSocket, type ConsolePty } from './localConsoleSocket'
import { relayedPty, serveRelay } from './localConsoleRelay'
import { SharedShell } from './sharedShell'
import { bootDesktop, desktopFrames, desktopKW, desktopShell, noWispServer } from './localMachineDesktop'
import { apiWebSocketUrl, webSocketAuthProtocols } from '../../../utils/webSocketAuth'
import { checkedTemplateLayer, layerDisks, machineLayers, type MachineLayers } from './labinuxBoot'
import { pageBoot } from './labinuxPageBoot'
import { MACHINE_START_TIMEOUT_MS, MachineTooSlow, withinStartLimit } from './labinuxMachineStart'
import type { MachineLab } from './labinuxLab'

export interface LocalMachineOptions {
  /** The distro image (erofs), served with Range support. */
  distroUrl: string
  /** Run the kernel in a Web Worker instead of the page's thread. */
  worker: boolean
  /** The guest's network. None by default: the guest has no eth0. */
  net?: NetSpec
  /** When the machine must be up (ms), set once per boot for all its stages (withinStartLimit). */
  startBy?: number
}

interface ExecResult {
  stdout: string
  stderr: string
  exitCode: number | null
  signal: number | null
}

/** What the agent needs of the machine. */
export interface AgentMachine {
  exec(file: string, args: readonly string[], opts: {
    user: string
    env?: Record<string, string>
    /** How long the machine may take to take the command, which it does once it is up; unkernel's default is 30 s. */
    timeout?: number
    signal?: AbortSignal
    maxBuffer: number
  }): Promise<ExecResult>
}

export interface Machine extends AgentMachine {
  spawn(file?: string, args?: readonly string[], opts?: { cols?: number; rows?: number; user?: string | number }): Promise<ConsolePty>
  stop(): Promise<unknown>
  /** Settles when the kernel exits: `stopped` when this tab stopped it. */
  exited?: Promise<{ kind: string; reason: string }>
}

// In a worker, the kernel leaves the page's thread alone: on the page's own
// thread a busy guest made every click wait about 250 ms. Worker mode needs no
// cross-origin isolation; isolation (the front's COOP/COEP headers) adds CPUs (SMP).
function defaultOptions(): LocalMachineOptions {
  return {
    distroUrl: import.meta.env.VITE_LOCAL_MACHINE_DISTRO_URL || '/local-machine/debian.erofs',
    worker: true
  }
}

// The machine of each terminal of one run, for the page's life: leaving the
// run's page and coming back finds them as they were, the learner's shells
// included. A lab run has one per machine; any other run, one. `boot` names
// a machine to ocf-core, which tells a reload from a reconnect by it.
// `mirrorKey` is what it asks the Debian mirror with (machineNet).
interface HeldMachine {
  terminal: string
  boot: string
  mirrorKey: string
  machine: Promise<Machine>
  shell: SharedShell
}
const held = new Map<string, HeldMachine>()

// The images give their default user, `user`, sudo without a password: a
// learner who is not root could read every root-only file of a lab, or skip
// its permission missions with `sudo chmod`. Taken away before anything runs:
// sudo loses its setuid bit, so it refuses at once (a refused sudo otherwise
// hangs for good in this kernel, out of the learner's reach), and the
// password-less rules go. A lab that teaches sudo sets the bit back in its
// setup, with its own rules. The image also types `sudo` in front of `apt`
// and `apt-get` for a user other than root (/etc/profile.d/kw-apt.sh): that
// alias goes too, so such a learner meets apt's own "are you root?", as in a
// container, not sudo's complaint about its missing bit.
// Not on a machine that booted its template's prepared layer: that was done
// before the layer's setup script (local-machine-image boot-commands, kept in
// step with this), which may have given sudo back since. The machine itself is
// asked, as the page may have booted without the layer it was given.
const LOCK_DOWN_SUDO = `[ -e /usr/lib/kw-layers/template ] || { ${[
  'chmod u-s /usr/bin/sudo 2>/dev/null',
  "sed -i '/NOPASSWD/d' /etc/sudoers",
  'for f in /etc/sudoers.d/*; do grep -qs NOPASSWD "$f" && rm -f "$f"; done',
  "sed -i \"s/alias apt='sudo apt' apt-get='sudo apt-get'/:/\" /etc/profile.d/kw-apt.sh 2>/dev/null",
  'true'
].join('; ')}; }`

// The other way round, on a desktop that booted its template's prepared layer:
// the layer was built with sudo taken away, and a desktop's user keeps it (its
// launcher and the learner's shell go through it). Taken from the base image,
// which the machine keeps under its root.
const GIVE_SUDO_BACK = `[ ! -e /usr/lib/kw-layers/template ] || { ${[
  'chmod u+s /usr/bin/sudo',
  'cp -a /run/kw-lower/kw/distro/etc/sudoers.d/kw-user /etc/sudoers.d/',
  'cp -a /run/kw-lower/kw/distro/etc/profile.d/kw-apt.sh /etc/profile.d/'
].join('; ')}; }`

async function asRoot(machine: Machine, command: string): Promise<void> {
  await machine.exec('sh', ['-c', command], {
    user: 'root',
    signal: AbortSignal.timeout(DEFAULT_EXEC_TIMEOUT_SECONDS * 1000),
    maxBuffer: EXEC_MAX_BUFFER
  })
}

// A scenario set to a desktop (its machine_display) shows unkernel's desktop
// page instead of the console: an iframe of this origin laid over the
// console's place (DesktopSlot.vue), whose window.KW.ready() hands out the
// machine, which the agent drives as it drives a console one. Its launcher
// offers the scenario's apps. setMachineRun() tells which, and the machine's
// memory, CPUs and boot settings; the machine boots once it is told, and
// keeps what it booted as.
export interface MachineRun extends MachineLayers {
  /** A desktop's apps; null: a console. */
  apps: string[] | null
  /** The machine's memory (ocf-core: the scenario's size); absent, unkernel's default. */
  memoryMiB?: number
  /** Its CPUs (the scenario's size); absent, unkernel's default. */
  cpus?: number
  /** How it boots (the platform's defaults, the scenario's overrides); absent, unkernel's defaults. */
  boot?: MachineBoot
  /** Its relays to the internet; absent, the Debian mirror only. */
  relay?: MachineRelay
  /** Its place in a lab run of several machines; absent, a machine alone. */
  lab?: MachineLab
}
const machineRuns = new Map<string, { run: Promise<MachineRun>; resolve(run: MachineRun): void; told?: MachineRun }>()

// The machines of each lab run by name, as the agent's requests name them.
const labTerminals = new Map<string, Map<string, string>>()

// The run a terminal's machine belongs to, once the page has said: machines
// of one run share the tab, another run's are stopped.
function runOf(terminal: string): string {
  return machineRuns.get(terminal)?.told?.lab?.run ?? terminal
}

function machineRunEntry(terminal: string) {
  let entry = machineRuns.get(terminal)
  if (!entry) {
    let resolve!: (run: MachineRun) => void
    const run = new Promise<MachineRun>(r => { resolve = r })
    entry = { run, resolve }
    machineRuns.set(terminal, entry)
  }
  return entry
}

/**
 * What terminal's machine is: a desktop or a console, and its memory.
 * Resolves to what the machine was booted as, which a later call does not
 * change: the page shows a desktop when that is one.
 */
export function setMachineRun(terminal: string, run: MachineRun): Promise<MachineRun> {
  const entry = machineRunEntry(terminal)
  entry.told ??= run
  if (run.lab) {
    let names = labTerminals.get(run.lab.run)
    if (!names) labTerminals.set(run.lab.run, names = new Map())
    names.set(run.lab.name, terminal)
  }
  entry.resolve(run)
  return entry.run
}

// The learner's terminal on each desktop, once the run is built.
const learnerTerminals = new Map<string, Promise<number>>()

/**
 * The learner's terminal on terminal's desktop, opened once the run is built,
 * as the console's shell is: a login shell of the run's user (sudo -i, the
 * desktop's user has sudo), so it starts in the world the setup built. Opened
 * again if the learner closed it. The desktop's own console stays as the boot
 * log.
 */
export function desktopLearnerTerminal(terminal: string): Promise<number> {
  // Once the machine runs: the page's terminals exist from then on.
  const machine = held.get(terminal)?.machine ?? null
  const known = learnerTerminals.get(terminal)
  const n = (async () => {
    await machine
    const windows = desktopKW(terminal)?.windows
    if (!windows) throw new Error('no desktop')
    const was = await known?.catch(() => null)
    if (windows.list().some(t => t.n === was && t.state !== 'ended')) return was!
    const user = await consoleUserEntry(terminal).user
    const opened = (await windows.open({ name: 'lab', select: true, file: '/usr/bin/sudo', args: ['-i', '-u', typeof user === 'number' ? `#${user}` : user] })).n
    consolePtys.set(terminal, desktopShell(windows, opened))
    reportConsoleOpened(terminal)
    return opened
  })()
  learnerTerminals.set(terminal, n)
  n.catch(() => { if (learnerTerminals.get(terminal) === n) learnerTerminals.delete(terminal) })
  return n
}

/** Put a command in the learner's terminal on terminal's desktop, without running it, and give it the focus. */
export async function pasteOnDesktop(terminal: string, command: string): Promise<void> {
  const frame = desktopFrames.get(terminal)
  const kw = desktopKW(terminal)
  if (!frame || !kw?.windows || !kw.term) return
  const n = await desktopLearnerTerminal(terminal)
  // Its window in front: an app's window (Neovim, Python) may cover it.
  const window = kw.windows.list().find(t => t.n === n)?.window
  if (window) kw.wm?.focus(window)
  kw.windows.select(n)
  // A paste, as the console's: a command of several lines waits for Enter
  // instead of running line by line.
  kw.term.paste(command)
  // After the desktop has drawn the window in front, which moves the focus.
  await new Promise(resolve => requestAnimationFrame(resolve))
  frame.focus()
  kw.term.focus()
}

/** Another tab of this browser runs the run's machines. */
class OpenElsewhere extends Error {}

// This tab's hold on each run it runs machines of (Web Locks): a second tab of
// the run boots none, and learns it before ocf-core could say so, which it can
// only once a machine is up. Not re-entrant, so one per run. Let go with the
// run's agent, as ocf-core's "open elsewhere" is a connected agent: a tab that
// left the run's page keeps its machines for a while, not the run. A browser
// without Web Locks relies on ocf-core alone.
const runLocks = new Map<string, Promise<() => void>>()

function holdRun(run: string): Promise<() => void> {
  let hold = runLocks.get(run)
  if (hold) return hold
  hold = new Promise<() => void>((resolve, reject) => {
    if (!('locks' in navigator)) return resolve(() => {})
    navigator.locks.request(`labinux-run-${run}`, { ifAvailable: true }, lock => {
      if (!lock) return reject(new OpenElsewhere(`run ${run} is open in another tab`))
      return new Promise<void>(release => resolve(release))
    }).catch(() => resolve(() => {}))
  })
  runLocks.set(run, hold)
  const current = hold
  hold.catch(() => { if (runLocks.get(run) === current) runLocks.delete(run) })
  return hold
}

function letGoOfRun(run: string) {
  runLocks.get(run)?.then(release => release(), () => {})
  runLocks.delete(run)
}

async function boot(terminal: string, mirrorKey: string, given: LocalMachineOptions): Promise<Machine> {
  const run = await machineRunEntry(terminal).run
  await holdRun(runOf(terminal))
  // A machine is never handed from one run to another: the others are stopped.
  for (const other of [...held.keys()]) {
    if (other !== terminal && runOf(other) !== runOf(terminal)) stopMachineOf(other)
  }
  // A desktop loads its own Linux in its frame: nothing to wait for here.
  pageBoot.machines[terminal] = run.apps ? 'starting' : 'waiting'
  // One limit for the whole start, downloads included: a stage that misses
  // it fails, and a machine that comes up too late is stopped.
  const opts = { ...given, startBy: Date.now() + MACHINE_START_TIMEOUT_MS }
  const booting = run.lab
    ? bootLabMachine(terminal, run, run.lab, opts)
    : bootMachine(terminal, run, { ...opts, net: given.net ?? machineNet(terminal, mirrorKey, run.relay) })
  return await withinStartLimit(booting, 'the machine', opts.startBy).catch(err => {
    booting.then(machine => machine.stop(), () => {})
    throw err
  })
}

// Finishes a booted machine. One that fails is stopped: nobody is handed it, so
// nobody else can.
async function finished(machine: Machine, finish: () => Promise<void>): Promise<Machine> {
  try {
    await finish()
  } catch (err) {
    machine.stop().catch(() => {})
    throw err
  }
  return machine
}

// Waits for a machine just created to take commands. Every later command counts
// its own limit from a machine that is up, however slow the computer.
async function untilUp(machine: Machine, startBy?: number): Promise<void> {
  await withinStartLimit(machine.exec('true', [], {
    user: 'root',
    timeout: MACHINE_START_TIMEOUT_MS + 1000, // after ours, which says what did not start
    maxBuffer: EXEC_MAX_BUFFER
  }), 'the machine', startBy)
}

// A machine as its run says, a desktop or a console, with the layers it needs.
async function bootMachine(terminal: string, told: MachineRun, opts: LocalMachineOptions): Promise<Machine> {
  const run = await checkedTemplateLayer(told, opts.startBy)
  const { apps } = run
  const machine = apps ? await bootDesktop(terminal, { ...run, apps }, opts) : await bootConsole(terminal, run, opts)
  return await finished(machine, async () => {
    await untilUp(machine, opts.startBy)
    // On a desktop the user keeps its sudo: the launcher installs and starts
    // the offered apps with it, and the learner's shell is opened with it.
    // A lab that must keep the learner from root uses the console.
    if (!apps) await asRoot(machine, LOCK_DOWN_SUDO)
    else if (run.templateLayer) await asRoot(machine, GIVE_SUDO_BACK)
  })
}

// The emulator's module and its support check, loaded once: a page can start
// loading them before the machine is asked for (warmUpLocalMachine).
let emulator: Promise<{ createKernel: typeof import('unkernel').createKernel }> | null = null

function loadEmulator() {
  if (!emulator) {
    emulator = import('unkernel').then(async ({ checkSupport, createKernel }) => {
      const support = await checkSupport()
      if (!support.ok) throw new Error(support.problems.join('; '))
      return { createKernel }
    })
    // A failed load is tried again by the next boot, not remembered.
    emulator.catch(() => { emulator = null })
  }
  return emulator
}

/** Starts loading the emulator while the visitor reads, so a boot does not wait for it. */
export function warmUpLocalMachine(): void {
  loadEmulator().catch(() => {})
}

// A machine of a lab run, then plugged into the run's switches; unkernel's own
// NIC is its build NIC (build0). Each machine asks the Debian mirror as itself,
// with the key of the run's tab: ocf-core holds one per run (MirrorAccess).
// Only a machine cabled to the internet gets the relays.
async function bootLabMachine(terminal: string, run: MachineRun, lab: MachineLab, given: LocalMachineOptions): Promise<Machine> {
  const { wireLabMachine } = await import('./labinuxLab')
  // The key of the run's tab, which its main machine chose: never a reason to boot that machine from here.
  const mirrorKey = held.get(lab.agentTerminal)?.mirrorKey
  if (!mirrorKey) throw new Error(`the lab's main machine (${lab.agentTerminal}) is not running in this tab`)
  const net = machineNet(terminal, mirrorKey, lab.internetPort ? run.relay : undefined)
  const machine = await bootMachine(terminal, run, { ...given, net })
  pageBoot.machines[terminal] = 'plugging'
  // Machine types spawn with a terminal only; unkernel's also runs labinux-nic without one.
  return await finished(machine, () => withinStartLimit(wireLabMachine(terminal, machine as Machine & Parameters<typeof wireLabMachine>[1], lab), 'the lab network', given.startBy))
}

// A console machine: the kernel compiled once for the page, its layers over the base.
async function bootConsole(terminal: string, run: MachineRun, opts: LocalMachineOptions): Promise<Machine> {
  const [{ createKernel }, { sharedKernel, layerInitrd }] = await Promise.all([loadEmulator(), import('./labinuxKernel')])
  const options = consoleKernelOptions(run)
  const kernel = await sharedKernel((options.cpus ?? 1) > 1)
  const layers = machineLayers(opts.distroUrl, run)
  pageBoot.machines[terminal] = 'starting'
  return await createKernel({
    kernel,
    initrd: layers.length > 0 ? await layerInitrd(kernel) : undefined,
    distro: opts.distroUrl,
    worker: opts.worker,
    disks: layerDisks(layers),
    net: opts.net,
    ...options
  })
}

const finishedBuilds = new Set<string>()

/**
 * The lab run is built (ocf-core's status has left provisioning): each of its
 * machines gives up its build NIC, or keeps it on the internet, once.
 */
export async function finishBrowserLabBuild(run: string): Promise<void> {
  const { finishLabBuild } = await import('./labinuxLab')
  await Promise.all([...labTerminals.get(run)?.values() ?? []].map(async terminal => {
    const machine = held.get(terminal)
    const lab = machineRuns.get(terminal)?.told?.lab
    if (!machine || !lab || finishedBuilds.has(machine.boot)) return
    finishedBuilds.add(machine.boot)
    await finishLabBuild(terminal, (await machine.machine) as Machine & Parameters<typeof finishLabBuild>[1], lab)
  }))
}

/**
 * The SDK's boot options for a console machine. The SDK has no verbose boot
 * (a console shows no kernel messages), and a console has no screen or
 * speaker to give the guest a display or a sound card for, nor a console to
 * hide: those settings are the desktop page's. `append` replaces the kernel's
 * command line, as the desktop page's ?append= does.
 */
export function consoleKernelOptions(run: Omit<MachineRun, 'apps'>): { memoryMiB?: number, cpus?: number, jit?: boolean, cmdline?: string } {
  const { memoryMiB, cpus, boot } = run
  return {
    memoryMiB,
    // The SDK starts as many CPU threads as asked: no more than the host has.
    cpus: cpus ? Math.min(cpus, navigator.hardwareConcurrency || 1) : undefined,
    jit: boot?.jit,
    cmdline: boot?.append || undefined
  }
}

// The uid each terminal's console runs as, once the page has read it from the
// run: the console waits for it rather than open as the wrong user.
const consoleUsers = new Map<string, { user: Promise<string | number>; resolve(user: string | number): void }>()

function consoleUserEntry(terminal: string) {
  let entry = consoleUsers.get(terminal)
  if (!entry) {
    let resolve!: (user: string | number) => void
    const user = new Promise<string | number>(r => { resolve = r })
    entry = { user, resolve }
    consoleUsers.set(terminal, entry)
  }
  return entry
}

/** The uid the run's console runs as, as ocf-core says (session_user); root without one. */
export function setConsoleUser(terminal: string, uid: number | undefined) {
  consoleUserEntry(terminal).resolve(uid ?? 'root')
}

// The machine's only network: plain HTTP to deb.debian.org, answered by the
// platform's Debian mirror through this tab (unkernel's fetch routes; nginx.conf
// /local-machine/apt), which ocf-core opens to this terminal's machine only,
// asked with `key`: the terminal id is no secret, the key only this tab and
// ocf-core know (the agent announces it). A worker takes routes on a Wisp
// backend alone, so it names one that answers nothing: the machine reaches no
// other host.
// In production the mirror has its own hostname (VITE_LOCAL_MACHINE_MIRROR_URL,
// nginx/local-machine-mirror.locations): unkernel appends the guest's path to
// the route as a string, so a `..` there must land on a host that serves
// nothing else, and that host gets none of the app's cookies. Empty: this
// origin (dev).
/** The machine's relays, each URL with the token: the browser cannot set a WebSocket's headers. */
function relayServers(relay: MachineRelay): string[] {
  return relay.urls.map(url => {
    const server = new URL(url)
    server.searchParams.set('token', relay.token)
    return server.href
  })
}

/** The machine's network: the Debian mirror always, and the internet through its relays when it has some. */
export function machineNet(terminal: string, key: string, relay?: MachineRelay): NetSpec {
  const mirror = (import.meta.env.VITE_LOCAL_MACHINE_MIRROR_URL || window.location.origin).replace(/\/+$/, '')
  return {
    kind: 'net',
    backend: {
      kind: 'wisp',
      servers: relay?.urls.length ? relayServers(relay) : noWispServer(),
      routes: { 'deb.debian.org': `${mirror}/local-machine/apt/${terminal}/${key}` }
    }
  }
}

// The terminal's machine, booted if needed (boot stops another run's).
function machineOf(terminal: string, opts: LocalMachineOptions): HeldMachine {
  const known = held.get(terminal)
  if (known) return known
  const mirrorKey = crypto.randomUUID()
  const machine = boot(terminal, mirrorKey, opts)
  const booting: HeldMachine = {
    terminal,
    boot: crypto.randomUUID(),
    mirrorKey,
    machine,
    shell: new SharedShell((cols, rows) => spawnShell(terminal, machine, cols, rows))
  }
  // A failed boot is retried by the next console, not cached.
  booting.machine.then(
    () => { if (held.get(terminal) === booting) pageBoot.machines[terminal] = 'booted' },
    () => { if (held.get(terminal) === booting) held.delete(terminal) }
  )
  held.set(terminal, booting)
  return booting
}

/** Stops terminal's machine in this tab, if it holds one, and the other machines of its lab run. */
export function stopMachineOf(terminal: string | undefined) {
  // A lab run's machines go together: none is left running unseen.
  for (const t of terminal ? runTerminals(terminal) : []) stopHeldMachine(t)
}

function stopHeldMachine(terminal: string) {
  const machine = held.get(terminal)
  if (!machine) return
  machine.machine.then(m => m.stop()).catch(() => {})
  if (machineRuns.get(machine.terminal)?.told?.lab) void import('./labinuxLab').then(({ forgetLabMachine }) => forgetLabMachine(machine.terminal))
  learnerTerminals.delete(machine.terminal)
  held.delete(machine.terminal)
  delete pageBoot.machines[machine.terminal]
  consolePtys.delete(machine.terminal)
}

// The terminals of the machines of terminal's run, terminal's own first.
function runTerminals(terminal: string): string[] {
  const lab = machineRuns.get(terminal)?.told?.lab
  const others = lab ? [...labTerminals.get(lab.run)?.values() ?? []].filter(t => t !== terminal) : []
  return [terminal, ...others]
}

/**
 * A console on the local machine, booting it first if needed.
 * @param outputDrained resolves once the terminal has shown what it was given:
 *   the next chunk is read only then, so a runaway program waits for the
 *   screen instead of queueing output that Ctrl-C can no longer stop.
 */
export function openLocalConsole(
  terminal: string,
  cols: number,
  rows: number,
  outputDrained?: () => Promise<void>,
  opts: LocalMachineOptions = defaultOptions()
): LocalConsoleSocket {
  return new LocalConsoleSocket(() => openShell(terminal, cols, rows, opts), outputDrained)
}

/**
 * A console, in a popped-out window, on the machine of the run page's tab
 * (localConsoleRelay): the window boots no machine of its own.
 */
export function openRelayedConsole(
  terminal: string,
  cols: number,
  rows: number,
  outputDrained?: () => Promise<void>
): LocalConsoleSocket {
  return new LocalConsoleSocket(() => relayedPty(terminal, cols, rows), outputDrained)
}

/**
 * Serves shells of terminal's machine to the run's popped-out window, while
 * this tab runs it: holds its machine, with the agent connected. Returns stop.
 */
export function serveConsoleRelay(terminal: string, opts: LocalMachineOptions = defaultOptions()): () => void {
  return serveRelay(terminal, (cols, rows) =>
    held.has(terminal) && agentSocketOf(terminal)?.readyState === WebSocket.OPEN
      ? openShell(terminal, cols, rows, opts)
      : null)
}

// A console on the learner's shell of terminal's machine, here or in a
// popped-out window: the same shell for both (SharedShell).
function openShell(terminal: string, cols: number, rows: number, opts: LocalMachineOptions): Promise<ConsolePty> {
  return machineOf(terminal, opts).shell.attach(cols, rows) // boots while the page reads the run
}

// The learner's shell, as the run's user: where foreground scripts are typed.
async function spawnShell(terminal: string, machine: Promise<Machine>, cols: number, rows: number): Promise<ConsolePty> {
  const user = await consoleUserEntry(terminal).user
  const pty = await (await machine).spawn(undefined, undefined, { cols, rows, user })
  consolePtys.set(terminal, pty)
  reportConsoleOpened(terminal)
  const forget = () => { if (consolePtys.get(terminal) === pty) consolePtys.delete(terminal) }
  pty.ended.then(forget, forget)
  return pty
}

// The learner's open shell of each machine, where a foreground script is typed.
const consolePtys = new Map<string, Pick<ConsolePty, 'write'>>()

// The connected agent socket of each run, by the terminal it serves, to
// which the shell's opening is reported. A lab run has one, for all its machines.
const agentSockets = new Map<string, WebSocket>()

function agentSocketOf(terminal: string): WebSocket | undefined {
  return runTerminals(terminal).map(t => agentSockets.get(t)).find(Boolean)
}

// A foreground script the build staged while the console was held is typed
// once the shell opens: ocf-core learns it from this, as it learns it from
// tt-backend for a container. Another machine of a lab run than the agent's
// own is named, as ocf-core's requests name it.
function reportConsoleOpened(terminal: string) {
  const socket = agentSocketOf(terminal)
  if (!consolePtys.has(terminal) || socket?.readyState !== WebSocket.OPEN) return
  const own = agentSockets.get(terminal) === socket
  const machine = machineRuns.get(terminal)?.told?.lab?.name
  socket.send(JSON.stringify(own || !machine ? { event: 'console_attached' } : { event: 'console_attached', machine }))
}

/** A request of ocf-core's engine, as src/scenarios/services/localAgents.go sends it. */
export interface AgentRequest {
  id: number
  op: string
  /** The machine of a lab run it is for, by its name; absent, the agent's own. */
  machine?: string
  command?: string[]
  env?: Record<string, string>
  timeout?: number
  data?: string
  /** set_port: the machine's port, and whether its cable is plugged in. */
  port?: string
  connected?: boolean
}

// tt-backend's exec bounds a command too; the server keeps 64 KiB of each stream.
const DEFAULT_EXEC_TIMEOUT_SECONDS = 60
const EXEC_MAX_BUFFER = 1 << 20

/**
 * The answer to one request: run a command as root in the machine (setup and
 * check scripts), or type a line into the learner's shell (a foreground script).
 */
export async function answerAgentRequest(
  machine: AgentMachine,
  shell: Pick<ConsolePty, 'write'> | null,
  req: AgentRequest
): Promise<Record<string, unknown>> {
  switch (req.op) {
    case 'exec': {
      const [file, ...args] = req.command ?? []
      if (!file) return { id: req.id, error: 'exec needs a command' }
      try {
        const result = await machine.exec(file, args, {
          user: 'root',
          env: req.env,
          signal: AbortSignal.timeout((req.timeout || DEFAULT_EXEC_TIMEOUT_SECONDS) * 1000),
          maxBuffer: EXEC_MAX_BUFFER
        })
        const exitCode = result.exitCode ?? 128 + (result.signal ?? 0)
        return { id: req.id, exit_code: exitCode, stdout: result.stdout, stderr: result.stderr }
      } catch (err) {
        return { id: req.id, error: err instanceof Error ? err.message : String(err) }
      }
    }
    case 'console':
      if (!shell) return { id: req.id, error: 'no_console' }
      try {
        await shell.write(req.data ?? '')
      } catch (err) {
        return { id: req.id, error: err instanceof Error ? err.message : String(err) }
      }
      return { id: req.id }
  }
  return { id: req.id, error: `unknown request ${req.op}` }
}

/**
 * A request of the run's agent: on the machine it names (a lab run), or the
 * agent's own; set_port cuts or restores a cable of the run's network.
 */
async function answerRunRequest(terminal: string, own: Machine, req: AgentRequest, opts: LocalMachineOptions): Promise<Record<string, unknown>> {
  let target = terminal
  if (req.machine) {
    const lab = machineRuns.get(terminal)?.told?.lab
    const named = lab && labTerminals.get(lab.run)?.get(req.machine)
    if (!named) return { id: req.id, error: `unknown machine ${req.machine}` }
    target = named
  }
  if (req.op === 'set_port') {
    const { setLabPort } = await import('./labinuxLab')
    try {
      const found = await setLabPort(target, req.port ?? '', req.connected ?? true)
      return found ? { id: req.id } : { id: req.id, error: `no port ${req.port} on ${req.machine ?? 'this machine'}` }
    } catch (err) {
      return { id: req.id, error: err instanceof Error ? err.message : String(err) }
    }
  }
  const machine = target === terminal ? own : await machineOf(target, opts).machine
  return answerAgentRequest(machine, consolePtys.get(target) ?? null, req)
}

// ocf-core keeps the first MaxAgentOutput bytes of each stream, and ends a
// connection whose message passes MaxAgentMessage (localAgents.go).
const AGENT_OUTPUT_KEPT = 64 << 10
const AGENT_MESSAGE_MAX = 256 << 10
const utf8 = new TextEncoder()

function firstBytes(text: unknown, limit: number): unknown {
  if (typeof text !== 'string' || text.length <= limit / 3) return text
  return new TextDecoder().decode(utf8.encode(text).subarray(0, limit))
}

/**
 * An answer as ocf-core takes it: each stream cut to what it keeps, and less
 * when JSON escaping (control characters) would still pass its limit.
 */
export function encodeAgentReply(reply: Record<string, unknown>): string {
  for (let kept = AGENT_OUTPUT_KEPT; ; kept >>= 1) {
    const message = JSON.stringify({ ...reply, stdout: firstBytes(reply.stdout, kept), stderr: firstBytes(reply.stderr, kept) })
    if (kept === 0 || utf8.encode(message).length <= AGENT_MESSAGE_MAX) return message
  }
}

const AGENT_RETRY_MS = 3000
const OTHER_TAB_BELIEVED_AFTER = 3

/** Close codes ocf-core ends an agent with (src/scenarios/services/localAgents.go). */
export const AGENT_CLOSE = {
  /** The run's terminal has ended. */
  ended: 4000,
  /** The run's machine is open in another tab. */
  otherTab: 4409,
  /** This tab booted another machine than the run's (a reload): the run is to be rebuilt. */
  machineLost: 4410
} as const

/**
 * Why the agent ended for good: what ocf-core said (ended, other_tab, lost),
 * or what became of the machine (boot_failed, boot_too_slow, crashed, halted).
 */
export type AgentEnd = 'ended' | 'other_tab' | 'lost' | 'boot_failed' | 'boot_too_slow' | 'crashed' | 'halted'

const AGENT_ENDS: Record<number, AgentEnd> = {
  [AGENT_CLOSE.ended]: 'ended',
  [AGENT_CLOSE.otherTab]: 'other_tab',
  [AGENT_CLOSE.machineLost]: 'lost'
}

/**
 * Connects this tab as the agent of the run's machine, booting the machine if
 * needed, and reconnects until stop() or until ocf-core lets it go for good:
 * then the machine is stopped and onEnd says why. ocf-core runs the run's
 * setup and checks through it, so it must be up before the console is opened:
 * the run is built while the learner waits. A machine that cannot boot, or
 * that dies, is not retried: onEnd says so at once, with the browser's
 * reason (plan rule 7), rather than leave a build to time out or a console
 * to go quiet. With keepEndedMachine, a run ocf-core ended (solved, or out
 * of time) leaves its machine to the page, which stops it when it moves on:
 * a solved challenge's console stays live while its page cheers.
 */
export function startLocalAgent(
  runId: string,
  terminal: string,
  token: string | null | undefined,
  onEnd: (why: AgentEnd, detail?: string) => void,
  opts: LocalMachineOptions = defaultOptions(),
  { keepEndedMachine = false } = {}
): { stop(): void } {
  let stopped = false
  let socket: WebSocket | null = null
  let retry: ReturnType<typeof setTimeout> | null = null
  // A reloaded tab may reach ocf-core before it has seen the old tab's
  // connection close, and be told the run is open in another tab: believed
  // when said that many times in a row.
  let otherTabAnswers = 0
  let watchingExit = false

  // The run this agent holds in this tab, once its machines are told.
  let heldRun: string | null = null
  const letGo = () => { if (heldRun) letGoOfRun(heldRun) }

  const end = (...why: Parameters<typeof onEnd>) => {
    stopped = true
    if (retry) clearTimeout(retry)
    socket?.close()
    letGo()
    if (why[0] !== 'ended' || !keepEndedMachine) stopMachineOf(terminal)
    onEnd(...why)
  }

  const connect = async () => {
    // The page tells a lab run's machines together (tellBrowserRun): once this
    // one is told, so are the others, which boot beside it, not once it is up.
    await machineRunEntry(terminal).run
    heldRun = runOf(terminal)
    const machines = runTerminals(terminal).map(t => machineOf(t, opts))
    const { boot, mirrorKey } = machines[0]
    let vm: Machine
    let others: Machine[]
    try {
      // Machines this tab still holds from an earlier visit boot nothing: the run is held again here.
      await holdRun(heldRun)
      ;[vm, ...others] = await Promise.all(machines.map(m => m.machine))
    } catch (err) {
      if (stopped) return letGo()
      // As when ocf-core says so: a reloaded tab may come before the old one has let go.
      if (err instanceof OpenElsewhere) {
        if (++otherTabAnswers < OTHER_TAB_BELIEVED_AFTER) retry = setTimeout(connect, AGENT_RETRY_MS)
        else end('other_tab')
        return
      }
      end(err instanceof MachineTooSlow ? 'boot_too_slow' : 'boot_failed', err instanceof Error ? err.message : String(err))
      return
    }
    // Stopped while the run was being held: let go of it again.
    if (stopped) return letGo()
    if (!watchingExit) {
      watchingExit = true
      // A worker that runs out of memory, a kernel panic, or `poweroff`, on
      // any machine of the run: the run cannot go on without it.
      for (const m of [vm, ...others]) {
        m.exited?.then(exit => {
          if (!stopped && exit.kind !== 'stopped') end(exit.kind === 'halt' ? 'halted' : 'crashed', exit.reason)
        }, () => {})
      }
    }
    const url = apiWebSocketUrl(`/scenario-sessions/${runId}/agent?boot=${encodeURIComponent(boot)}`)
    const opened = new WebSocket(url, webSocketAuthProtocols(token))
    socket = opened
    opened.onopen = () => {
      opened.send(JSON.stringify({ event: 'mirror_key', key: mirrorKey }))
      agentSockets.set(terminal, opened)
      runTerminals(terminal).forEach(reportConsoleOpened)
    }
    opened.onmessage = async (event) => {
      let req: AgentRequest
      try {
        req = JSON.parse(String(event.data))
      } catch {
        return
      }
      const reply = await answerRunRequest(terminal, vm, req, opts)
      if (opened.readyState === WebSocket.OPEN) opened.send(encodeAgentReply(reply))
    }
    opened.onclose = (event) => {
      if (agentSockets.get(terminal) === opened) agentSockets.delete(terminal)
      // ocf-core closes a stale connection (1000) when the same machine
      // reconnects: a socket already replaced has nothing more to say.
      if (socket !== opened) return
      socket = null
      if (stopped) return
      const why = AGENT_ENDS[event.code]
      // ocf-core refuses after the upgrade, so a refused connection opens
      // too: only a connection that ends otherwise has served.
      otherTabAnswers = why === 'other_tab' ? otherTabAnswers + 1 : 0
      const believed = why !== 'other_tab' || otherTabAnswers >= OTHER_TAB_BELIEVED_AFTER
      if (!why || !believed) {
        retry = setTimeout(connect, AGENT_RETRY_MS)
        return
      }
      end(why)
    }
  }
  connect()

  return {
    stop() {
      stopped = true
      if (retry) clearTimeout(retry)
      socket?.close()
      letGo()
    }
  }
}

// Runs hosted by this tab outside their run page, with how many hold each.
const hostedRuns = new Map<string, { agent: { stop(): void }; holders: number }>()
// Their main terminals, whose machines stay between two holders (two check
// testers of the editor) until the page stops them (stopHostedRuns).
const hostedTerminals = new Set<string>()

/**
 * Runs the machines of a local run in this tab, for a page other than its run
 * page: the scenario editor testing a check on a preview. The page tells them
 * first (tellBrowserRun). One agent per run whoever holds it; it stops when
 * the last holder lets go, or when ocf-core ends it. Returns the release.
 */
export function hostLocalRun(runId: string, terminal: string, token: string | null | undefined): () => void {
  let hosted = hostedRuns.get(runId)
  if (!hosted) {
    hostedTerminals.add(terminal)
    const agent = startLocalAgent(runId, terminal, token, () => hostedRuns.delete(runId))
    hosted = { agent, holders: 0 }
    hostedRuns.set(runId, hosted)
  }
  hosted.holders++
  let released = false
  return () => {
    if (released) return
    released = true
    const current = hostedRuns.get(runId)
    if (current && --current.holders === 0) {
      current.agent.stop()
      hostedRuns.delete(runId)
    }
  }
}

/** Stops every run this tab hosts for a page other than its run page, machines included: that page is leaving. */
export function stopHostedRuns(): void {
  for (const hosted of hostedRuns.values()) hosted.agent.stop()
  hostedRuns.clear()
  for (const terminal of hostedTerminals) stopMachineOf(terminal)
  hostedTerminals.clear()
}
