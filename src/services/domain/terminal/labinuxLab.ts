/**
 * The network of a lab run whose machines run in the learner's browser: the
 * run's switches live in the page (labinuxSwitch), and each machine's lab
 * port is a TAP device of the port's name, held in the guest by labinux-nic
 * (labinuxNic). A cut cable carries nothing at the switch and is a link down
 * on the machine, as on every runtime.
 *
 * unkernel drives one NIC of its own, eth0, whose only network is a Wisp
 * backend (the Debian mirror, and the internet through the relays). As
 * Incus gives a lab machine a build NIC for its setup, every machine gets it
 * renamed build0 while the run is built, so every port name, eth0 included,
 * is free for the lab. Once the run is built, a machine cabled to the lab's
 * internet switch keeps it under that cable's port name; any other has it
 * taken down (unkernel cannot unplug it).
 */
import { LabinuxSwitch } from './labinuxSwitch'
import { openLabNic, type LabNic, type NicMachine } from './labinuxNic'

export interface LabNicSpec {
  port: string
  switch: string
  vlan?: number
  taggedVlans?: number[]
  /** The cable is plugged in now; a cut one boots with its link down. */
  connected: boolean
}

/** A machine's place in its lab run, as the run page reads it from ocf-core. */
export interface MachineLab {
  /** The run: its machines share the page's switches. */
  run: string
  /** The run's own terminal: its agent serves the run, and its tab's key opens the Debian mirror to every machine. */
  agentTerminal: string
  /** The machine's name in the lab, as the agent's requests name it. */
  name: string
  /** The image layers it needs over the base, the bottom one first. */
  layers: string[]
  nics: LabNicSpec[]
  /** The port cabled to the lab's internet switch, if any: unkernel's own NIC once the run is built. */
  internetPort?: string
}

/** What wiring needs of a machine: running a command as root, and starting labinux-nic. */
export interface LabMachineHandle extends NicMachine {
  exec(file: string, args: readonly string[], opts: { user: string, signal: AbortSignal, maxBuffer: number }): Promise<{ exitCode: number | null, stdout: string, stderr: string }>
}

const switches = new Map<string, Map<string, LabinuxSwitch>>()
const nics = new Map<string, Map<string, { nic: LabNic, sw: LabinuxSwitch, key: string }>>()

const WIRE_TIMEOUT_MS = 30_000

function switchOf(run: string, name: string): LabinuxSwitch {
  let ofRun = switches.get(run)
  if (!ofRun) {
    ofRun = new Map()
    switches.set(run, ofRun)
  }
  let sw = ofRun.get(name)
  if (!sw) {
    sw = new LabinuxSwitch()
    ofRun.set(name, sw)
  }
  return sw
}

// A locally administered address, as Incus gives a container's NIC.
function randomMac(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(3))
  return ['52', '54', '00', ...Array.from(bytes, b => b.toString(16).padStart(2, '0'))].join(':')
}

async function run(vm: LabMachineHandle, command: string): Promise<void> {
  const result = await vm.exec('sh', ['-c', command], { user: 'root', signal: AbortSignal.timeout(WIRE_TIMEOUT_MS), maxBuffer: 1 << 16 })
  if (result.exitCode !== 0) throw new Error(`${command}: ${(result.stderr || result.stdout).trim() || `exit ${result.exitCode}`}`)
}

const BUILD_NIC = 'build0'

/**
 * Plugs a booted machine into its run's network: unkernel's own NIC moved to
 * build0, then a TAP device for each port that is not the internet's. Throws
 * when the machine cannot carry them.
 */
export async function wireLabMachine(terminal: string, vm: LabMachineHandle, lab: MachineLab): Promise<void> {
  const lanPorts = lab.nics.filter(n => n.port !== lab.internetPort)
  // build0 routes the setup's traffic, onto the TAPs too: labinux-nic plain
  // makes it send what they take (PROTOCOL.md).
  const plain = lanPorts.length > 0 ? ` && /usr/local/bin/labinux-nic plain ${BUILD_NIC}` : ''
  await run(vm, `ip link set eth0 name ${BUILD_NIC}${plain}`)
  if (lanPorts.length === 0) return
  await run(vm, 'test -x /usr/local/bin/labinux-nic').catch(() => {
    throw new Error(`${lab.name} has lab cables but no labinux-nic: its image lacks the network layer`)
  })
  const ofMachine = new Map<string, { nic: LabNic, sw: LabinuxSwitch, key: string }>()
  nics.set(terminal, ofMachine)
  for (const spec of lanPorts) {
    const sw = switchOf(lab.run, spec.switch)
    const key = `${terminal}:${spec.port}`
    const nic = await openLabNic(vm, {
      port: spec.port,
      mac: randomMac(),
      connected: spec.connected,
      toSwitch: frame => sw.receive(key, frame),
      lost: reason => console.error(`[lab network] ${lab.name} ${reason}`)
    })
    sw.plug(key, { vlan: spec.vlan, taggedVlans: spec.taggedVlans }, frame => nic.deliver(frame))
    sw.setConnected(key, spec.connected)
    ofMachine.set(spec.port, { nic, sw, key })
    // Up and without an address, as a plugged NIC: the lab's setup addresses it.
    await run(vm, `ip link set ${spec.port} up`)
  }
}

/**
 * The run is built: a machine cabled to the internet keeps build0 under that
 * cable's port name; any other has it taken down, its addresses and routes
 * gone, as Incus removes its build NIC. Run once per machine.
 */
export async function finishLabBuild(vm: LabMachineHandle, lab: MachineLab): Promise<void> {
  await run(vm, lab.internetPort
    ? `ip link set ${BUILD_NIC} name ${lab.internetPort}`
    : `ip link set ${BUILD_NIC} down && ip addr flush dev ${BUILD_NIC} && ip route flush dev ${BUILD_NIC}`)
}

/** Cuts (false) or restores (true) the cable of a machine's port; false when the page holds no such port. */
export function setLabPort(terminal: string, port: string, connected: boolean): boolean {
  const wired = nics.get(terminal)?.get(port)
  if (!wired) return false
  wired.sw.setConnected(wired.key, connected)
  wired.nic.setCarrier(connected)
  return true
}

/** Unplugs a stopped machine's ports from its run's switches. */
export function forgetLabMachine(terminal: string): void {
  for (const { sw, key } of nics.get(terminal)?.values() ?? []) sw.unplug(key)
  nics.delete(terminal)
}
