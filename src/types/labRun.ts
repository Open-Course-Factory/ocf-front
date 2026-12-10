import type { ConsoleRoute } from './runRuntime'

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
  x: number
  y: number
  terminal_session_id: string
  /** How the page reaches that terminal's console; absent while it has none, or from an older ocf-core. */
  console?: ConsoleRoute
  /** What the machine started with; an older ocf-core leaves them out. */
  distribution?: string
  size?: string
  vcpu?: number
  memory_mb?: number
  /** The image layers a machine in the browser stacks over the base; absent from an older ocf-core. */
  layers?: string[]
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
