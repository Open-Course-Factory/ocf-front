import type { CableSide } from './labNetwork'
import type { ConsoleRoute } from './runRuntime'
import type { TemplateLayer } from '../services/domain/terminal/labinuxBoot'
import type { MachineRelay } from '../services/domain/scenario/scenarioSessionService'

/**
 * A lab run's network, as ocf-core's session info carries it (dto.RunLab):
 * every reference by name, each machine with the terminal its console opens.
 */

export interface RunLabMachine {
  name: string
  /** 0 is the main machine. */
  order: number
  /** Its template's kind: server, client, router… */
  kind: string
  /** The author's colour for it (utils/labNetwork MACHINE_COLORS); absent, by its order. */
  color?: string
  x: number
  y: number
  terminal_session_id: string
  /** How the page reaches that terminal's console; absent while it has none, or from an older ocf-core. */
  console?: ConsoleRoute
  /** A desktop: the apps its launcher offers; absent when none. */
  apps?: string[]
  /** What the machine started with; an older ocf-core leaves them out. */
  distribution?: string
  size?: string
  vcpu?: number
  memory_mb?: number
  /** Its cables, each on the interface named after its port, on every runtime; absent from an older ocf-core. */
  nics?: RunLabNic[]
  /** One of its cables plugs into the internet switch (the plan allowed it). */
  internet?: boolean
  /** A machine in the browser: how it reaches the internet; only on the internet switch. */
  relay?: MachineRelay
  /** A machine in the browser: the image layers it stacks over the base. */
  layers?: string[]
  /** A machine in the browser: the layer prepared from its template, to boot over those. */
  template_layer?: TemplateLayer
  /** A machine in the browser: its memory, for the device-fit check. */
  memory_mib?: number
  /** The uid its console runs as; absent, root. */
  session_user?: number
}

/** One cable of a machine of a lab run, on the interface named `port`. */
export interface RunLabNic {
  port: string
  switch: string
  vlan?: number
  tagged_vlans?: number[]
  connected: boolean
}

export interface RunLabSwitch {
  name: string
  kind: 'lab' | 'internet'
  x: number
  y: number
}

export interface RunLabCable {
  machine: string
  port: string
  switch: string
  vlan?: number
  tagged_vlans?: number[]
  /** The side of each device's card its end is drawn on, as the author chose; absent, the one facing the other device. */
  machine_side?: CableSide
  switch_side?: CableSide
  /** Whether the cable is plugged in now; an older ocf-core leaves it out. */
  connected?: boolean
}

export interface RunLab {
  /** The learner may cut and restore cables. */
  allow_rewiring: boolean
  /** The run's server can cut a cable (Incus 6.21+); an older ocf-core, or one that could not tell, leaves it out. */
  rewiring_supported?: boolean
  machines: RunLabMachine[]
  switches: RunLabSwitch[]
  cables: RunLabCable[]
}

/** A lab run's network as its page shows it now. */
export interface LabRunNetworkState {
  lab: RunLab
  /** The machine whose console is open, by name. */
  active: string
  /** The cut cables, by "machine:port". */
  cut: string[]
  /** Whether the learner may cut cables; unsupported: the lab lets them, the run's server cannot. */
  rewiring: 'none' | 'allowed' | 'unsupported'
}
