/**
 * A lab's network, as ocf-core's scenario-machines, scenario-switches and
 * scenario-cables entities return it.
 */

/** A side of a device's card, where a cable's end is drawn (ocf-core's models.CableSides). */
export type CableSide = 'left' | 'right' | 'top' | 'bottom'

export interface LabMachine {
  id: string
  scenario_id: string
  /** The hostname and the terminal tab's label: a DNS label, unique in the lab. */
  name: string
  machine_template_id: string
  /** What the lab adds to the machine: run at each launch, after its template's own script. */
  setup_script?: string
  /** 0 is the main machine: steps default to it; it cannot be deleted. */
  order: number
  /** Its colour on every page, one of MACHINE_COLORS (utils/labNetwork); '' or absent, by its order. */
  color?: string
  x: number
  y: number
}

export type SwitchKind = 'lab' | 'internet'

export interface LabSwitch {
  id: string
  scenario_id: string
  name: string
  kind: SwitchKind
  x: number
  y: number
}

export interface LabCable {
  id: string
  scenario_id: string
  machine_id: string
  port: string
  switch_id: string
  /** Access VLAN, 0 for none. */
  vlan: number
  /** Trunk VLANs; never with an access VLAN. */
  tagged_vlans: number[]
  /** The side of each device's card its end is drawn on; '' or absent, the one facing the other device. */
  machine_side?: CableSide | ''
  switch_side?: CableSide | ''
}
