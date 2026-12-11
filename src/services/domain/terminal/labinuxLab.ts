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
 *
 * That NIC's link cannot be dropped either (its driver refuses a carrier
 * change). So on a machine cabled to the internet it stands behind a bridge in
 * a network namespace of its own, and build0 is a veth into it, as on Incus:
 * the far end down is a cut cable, and the port keeps its address and routes.
 */
import type { TemplateLayer } from './labinuxBoot'
import { LabinuxSwitch } from './labinuxSwitch'
import { openLabNic, type NicMachine } from './labinuxNic'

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
  /** What its template's setup script leaves, prepared ahead of the run, to boot over them. */
  templateLayer?: TemplateLayer
  nics: LabNicSpec[]
  /** The port cabled to the lab's internet switch, if any: unkernel's own NIC once the run is built. */
  internetPort?: string
}

/** What wiring needs of a machine: running a command as root, and starting labinux-nic. */
export interface LabMachineHandle extends NicMachine {
  exec(file: string, args: readonly string[], opts: { user: string, signal: AbortSignal, maxBuffer: number }): Promise<{ exitCode: number | null, stdout: string, stderr: string }>
}

const switches = new Map<string, Map<string, LabinuxSwitch>>()

/** A machine's port and the cable in it, whatever it plugs into. */
interface LabPort {
  setConnected(connected: boolean): Promise<void>
  unplug(): void
}
// Each machine's ports, by its terminal.
const ports = new Map<string, Map<string, LabPort>>()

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
const INTERNET_NETNS = 'labinux-internet'

// build0 as a veth whose far end, `cable`, is bridged to unkernel's own NIC in
// INTERNET_NETNS, with the address and the route unkernel gave that NIC.
const WIRE_INTERNET = [
  'set -e',
  "address=$(ip -4 -o addr show dev eth0 | awk '{print $4}')",
  "gateway=$(ip -4 route show default dev eth0 | awk '{print $3}')",
  `ip netns add ${INTERNET_NETNS}`,
  `ip link set eth0 netns ${INTERNET_NETNS}`,
  `ip link add ${BUILD_NIC} type veth peer name cable netns ${INTERNET_NETNS}`,
  `ip -n ${INTERNET_NETNS} link add bridge0 type bridge`,
  ...['eth0', 'cable'].map(nic => `ip -n ${INTERNET_NETNS} link set ${nic} master bridge0 up`),
  `ip -n ${INTERNET_NETNS} link set bridge0 up`,
  `ip addr add "$address" dev ${BUILD_NIC}`,
  `ip link set ${BUILD_NIC} up`,
  `ip route add default via "$gateway" dev ${BUILD_NIC}`
].join('\n')

function internetPort(vm: LabMachineHandle): LabPort {
  return {
    setConnected: connected => run(vm, `ip -n ${INTERNET_NETNS} link set cable ${connected ? 'up' : 'down'}`),
    unplug: () => {}
  }
}

/**
 * Plugs a booted machine into its run's network: unkernel's own NIC moved to
 * build0, then a TAP device for each port that is not the internet's. Throws
 * when the machine cannot carry them.
 */
export async function wireLabMachine(terminal: string, vm: LabMachineHandle, lab: MachineLab): Promise<void> {
  const ofMachine = new Map<string, LabPort>()
  ports.set(terminal, ofMachine)
  await run(vm, lab.internetPort ? WIRE_INTERNET : `ip link set eth0 name ${BUILD_NIC}`)
  if (lab.internetPort) ofMachine.set(lab.internetPort, internetPort(vm))
  const lanPorts = lab.nics.filter(n => n.port !== lab.internetPort)
  if (lanPorts.length === 0) return
  await run(vm, 'test -x /usr/local/bin/labinux-nic').catch(() => {
    throw new Error(`${lab.name} has lab cables but no labinux-nic: its image lacks the network layer`)
  })
  // build0 routes the setup's traffic, onto the TAPs too: labinux-nic plain
  // makes it send what they take (PROTOCOL.md).
  await run(vm, `/usr/local/bin/labinux-nic plain ${BUILD_NIC}`)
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
    ofMachine.set(spec.port, {
      async setConnected(connected) {
        sw.setConnected(key, connected)
        nic.setCarrier(connected)
      },
      unplug: () => sw.unplug(key)
    })
    // Up and without an address, as a plugged NIC: the lab's setup addresses it.
    await run(vm, `ip link set ${spec.port} up`)
  }
}

/**
 * The run is built: a machine cabled to the internet keeps build0 under that
 * cable's port name, cut if its cable was (the build itself needed it); any
 * other has it taken down, its addresses and routes gone, as Incus removes its
 * build NIC. Run once per machine.
 */
export async function finishLabBuild(terminal: string, vm: LabMachineHandle, lab: MachineLab): Promise<void> {
  if (!lab.internetPort) {
    return run(vm, `ip link set ${BUILD_NIC} down && ip addr flush dev ${BUILD_NIC} && ip route flush dev ${BUILD_NIC}`)
  }
  await run(vm, `ip link set ${BUILD_NIC} name ${lab.internetPort}`)
  if (lab.nics.some(n => n.port === lab.internetPort && !n.connected)) await setLabPort(terminal, lab.internetPort, false)
}

/** Cuts (false) or restores (true) the cable of a machine's port; false when the page holds no such port. */
export async function setLabPort(terminal: string, port: string, connected: boolean): Promise<boolean> {
  const wired = ports.get(terminal)?.get(port)
  if (!wired) return false
  await wired.setConnected(connected)
  return true
}

/** Unplugs a stopped machine's ports from its run's switches. */
export function forgetLabMachine(terminal: string): void {
  for (const port of ports.get(terminal)?.values() ?? []) port.unplug()
  ports.delete(terminal)
}
