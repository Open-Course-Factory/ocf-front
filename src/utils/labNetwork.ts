/**
 * The rules of a lab's network drawing. ocf-core's lab topology hooks hold
 * the same ones on save (one cable per port, VLAN range, names): change both.
 */
import type { CableSide, LabCable, LabMachine, LabSwitch } from '../types/labNetwork'
import { CANONICAL_SIZE_CATALOG } from './quotaFormatters'

export const MIN_VLAN = 1
export const MAX_VLAN = 4094
export const MAX_SWITCHES = 8

/** A lab's main machine, where its steps run by default: the first one (ocf-core's order 0). */
export const isMainMachine = (machine: { order?: number }) => machine.order === 0
export const mainMachine = <T extends { order?: number }>(machines: T[]): T | undefined => machines.find(isMainMachine)

interface PortedTemplate {
  kind?: string
  ports?: { name: string }[] | null
  compatible_instance_types?: { instance_type: string }[] | null
  distribution?: string
}

/** The image a template runs: ocf-core's word for it, else its first distribution; '' when neither. */
export function templateDistribution(template: PortedTemplate | undefined): string {
  return template?.distribution || template?.compatible_instance_types?.[0]?.instance_type || ''
}

/**
 * Hostnames for `count` new machines: the base alone for one, numbered for
 * several, skipping the names the lab already has.
 */
export function numberedHostnames(base: string, count: number, taken: string[]): string[] {
  if (!base) return []
  const used = new Set(taken)
  if (count === 1 && !used.has(base)) return [base]
  const names: string[] = []
  // A lab that has "web" already holds the first of them: the next is web-2.
  for (let i = used.has(base) ? 2 : 1; names.length < count; i++) {
    const name = `${base}-${i}`
    if (!used.has(name)) names.push(name)
  }
  return names
}

/**
 * Gives the steps that name a renamed machine its new name, in place, from one
 * list of the lab's machines to the next: ocf-core has done the same to the
 * stored ones (renameStepsMachine).
 */
export function followRenames(steps: { machine?: string }[], before: LabMachine[], after: LabMachine[]): void {
  const nameOf = new Map(after.map(machine => [machine.id, machine.name]))
  const renamed = new Map(before.map(machine => [machine.name, nameOf.get(machine.id) ?? machine.name]))
  for (const step of steps) {
    const name = step.machine && renamed.get(step.machine)
    if (name) step.machine = name
  }
}

export function machineSlotsLeft(maxMachines: number, machineCount: number): number {
  return Math.max(0, maxMachines - machineCount)
}

/** A machine's ports: its template's, or eth0 when the template names none. */
export function templatePorts(template: PortedTemplate | undefined): string[] {
  const ports = (template?.ports ?? []).map(p => p.name)
  return ports.length ? ports : ['eth0']
}

/** The ports of a machine no cable uses yet: a port takes one cable. */
export function freePorts(machine: LabMachine, template: PortedTemplate | undefined, cables: LabCable[]): string[] {
  const cabled = new Set(cables.filter(c => c.machine_id === machine.id).map(c => c.port))
  return templatePorts(template).filter(port => !cabled.has(port))
}

/** "10, 20, 30-32" as VLAN ids; null when any part is not a VLAN or a range of them. */
export function parseVlanList(text: string): number[] | null {
  const vlans: number[] = []
  for (const part of text.split(',').map(p => p.trim()).filter(Boolean)) {
    const range = /^(\d+)(?:-(\d+))?$/.exec(part)
    if (!range) return null
    const from = Number(range[1])
    const to = range[2] ? Number(range[2]) : from
    if (from < MIN_VLAN || to > MAX_VLAN || to < from) return null
    for (let v = from; v <= to; v++) vlans.push(v)
  }
  return vlans
}

export function formatVlanList(vlans: number[]): string {
  return vlans.join(', ')
}

export type VlanProblem = '' | 'range' | 'both'

export function vlanProblem(vlan: number, tagged: number[]): VlanProblem {
  if (vlan && tagged.length) return 'both'
  if (vlan && (vlan < MIN_VLAN || vlan > MAX_VLAN)) return 'range'
  return ''
}

const GRID_COLUMNS = 4
// A cell is wider and taller than a node, so parts on neighbouring cells keep a gap.
const GRID_WIDTH = 220
const GRID_HEIGHT = 160
const GRID_ORIGIN = { x: 40, y: 40 }

type Point = { x: number, y: number }

/**
 * Where a new part of the drawing goes: the first grid cell no part sits
 * near, so it never covers one, even after the author dragged parts around.
 */
export function freeGridSpot(taken: Point[]): Point {
  const near = (cell: Point) => taken.some(p => Math.abs(p.x - cell.x) < GRID_WIDTH && Math.abs(p.y - cell.y) < GRID_HEIGHT)
  // Terminates: n parts cover at most 4n cells.
  for (let index = 0; ; index++) {
    const cell = {
      x: GRID_ORIGIN.x + (index % GRID_COLUMNS) * GRID_WIDTH,
      y: GRID_ORIGIN.y + Math.floor(index / GRID_COLUMNS) * GRID_HEIGHT
    }
    if (!near(cell)) return cell
  }
}

export function nextMachineOrder(machines: LabMachine[]): number {
  return machines.length ? Math.max(...machines.map(m => m.order)) + 1 : 0
}

export const machineNodeId = (id: string) => `machine:${id}`
export const switchNodeId = (id: string) => `switch:${id}`
export const cableEdgeId = (id: string) => `cable:${id}`

export function toFlowNodes(machines: LabMachine[], switches: LabSwitch[], templates: Record<string, PortedTemplate>, cables: LabCable[] = []) {
  const machineById = new Map(machines.map(m => [m.id, m]))
  const switchById = new Map(switches.map(sw => [sw.id, sw]))
  return [
    ...machines.map(machine => {
      const template = templates[machine.machine_template_id]
      const cableOn = new Map(cables.filter(c => c.machine_id === machine.id).map(c => [c.port, c]))
      return {
        id: machineNodeId(machine.id),
        type: 'machine',
        position: { x: machine.x, y: machine.y },
        data: {
          id: machine.id,
          name: machine.name,
          kind: template?.kind ?? 'server',
          main: isMainMachine(machine),
          freePort: freePorts(machine, template, cables)[0],
          ends: cableEnds(machine, templatePorts(template).map(port => {
            const cable = cableOn.get(port)
            return { id: port, side: cable?.machine_side, toward: cable && switchById.get(cable.switch_id) }
          })),
          color: machineColor(machine),
          textColor: machineTextColor(machine),
          subtitle: templateDistribution(template)
        }
      }
    }),
    ...switches.map(sw => ({
      id: switchNodeId(sw.id),
      type: 'switch',
      position: { x: sw.x, y: sw.y },
      data: {
        id: sw.id,
        name: sw.name,
        kind: sw.kind,
        ends: cableEnds(sw, cables.filter(c => c.switch_id === sw.id)
          .map(c => ({ id: c.id, side: c.switch_side, toward: machineById.get(c.machine_id) })))
      }
    }))
  ]
}

/** The sides of a device's card a cable plugs into (ocf-core's models.CableSides). */
export const CABLE_SIDES: CableSide[] = ['left', 'right', 'top', 'bottom']

/** A cable's end on a device's card: a machine's port, or the cable on a switch. */
export interface CableEnd {
  id: string
  side: CableSide
}

/**
 * The cable ends of a device, each on the side its author chose, else the one
 * facing the device at the cable's other end (`toward`); a port without a
 * cable waits on the left. Those of one side come in the order of their other
 * ends, so two cables do not cross as they leave the card.
 */
export function cableEnds(device: Point, ends: { id: string, side?: CableSide | '', toward?: Point }[]): CableEnd[] {
  const sided = ends.map(end => ({ ...end, side: end.side || (end.toward ? sideFacing(end.toward, device) : 'left') }))
  return CABLE_SIDES.flatMap(side => {
    const along = side === 'left' || side === 'right' ? 'y' : 'x'
    const place = (end: { toward?: Point }) => end.toward?.[along] ?? Number.MAX_VALUE
    return sided.filter(end => end.side === side).sort((a, b) => place(a) - place(b)).map(({ id }) => ({ id, side }))
  })
}

// Two lines of a card on a drawing made small; a name may have 63 characters.
const CARD_NAME_LENGTH = 20

/** A device's name as its card has room for, cut in the middle: names of one lab often differ by their end. */
export function cardName(name: string): string {
  if (name.length <= CARD_NAME_LENGTH) return name
  const end = CARD_NAME_LENGTH / 2 - 1
  return `${name.slice(0, CARD_NAME_LENGTH / 2)}…${name.slice(-end)}`
}

/**
 * Where a port's name goes from the port: beside its cable, on the side the
 * cable does not turn to, so it covers neither the cable nor the card. With
 * several ports on one side (`among`, in order along it), the first and the
 * last write theirs outwards, away from each other.
 */
export function portLabelCorner(side: CableSide, port: Point, other: Point, { id, among }: { id: string, among: CableEnd[] } = { id: '', among: [] }): { right: boolean, below: boolean } {
  const along = among.filter(end => end.side === side)
  const isFirst = along.length > 1 && along[0].id === id
  const isLast = along.length > 1 && along[along.length - 1].id === id
  // Towards the end of the side (right, or below) rather than its start.
  const towardsEnd = (turnsToStart: boolean) => isLast || (!isFirst && turnsToStart)
  return side === 'top' || side === 'bottom'
    ? { right: towardsEnd(other.x <= port.x), below: side === 'bottom' }
    : { right: side === 'right', below: towardsEnd(other.y < port.y) }
}

/** An end of a cable dropped on a side of a device: the same one, or another. */
export interface CableDrop {
  cable: string
  end: 'machine' | 'switch'
  /** The machine's or the switch's id. */
  device: string
  side: CableSide
}

/** What a drop changes of its cable; null for nothing. Another machine takes the cable on `freePort`, its first free one. */
export function plugChanges(cable: LabCable, { end, device, side }: CableDrop, freePort?: string): Partial<LabCable> | null {
  if (end === 'switch') {
    if (device !== cable.switch_id) return { switch_id: device, switch_side: side }
    return side === cable.switch_side ? null : { switch_side: side }
  }
  if (device !== cable.machine_id) return freePort ? { machine_id: device, port: freePort, machine_side: side } : null
  return side === cable.machine_side ? null : { machine_side: side }
}

/** The edges with the active part's cables marked (`is-active`), as its selection. */
export function withActiveCables<E extends { source: string, target: string, class?: string }>(edges: E[], activeNode?: string): E[] {
  return edges.map(edge => {
    const active = !!activeNode && (edge.source === activeNode || edge.target === activeNode)
    return { ...edge, class: [edge.class, active && 'is-active'].filter(Boolean).join(' ') }
  })
}

/** A cable's VLANs in a few words: "VLAN 10", "trunk 10, 20", or nothing when untagged. */
export function vlanSummary(cable: { vlan?: number, tagged_vlans?: number[] }): string {
  if (cable.vlan) return `VLAN ${cable.vlan}`
  return cable.tagged_vlans?.length ? `trunk ${formatVlanList(cable.tagged_vlans)}` : ''
}

/** The side of a device that faces another: a cable left automatic arrives from where it comes. */
export function sideFacing(other: Point, device: Point): CableSide {
  const dx = other.x - device.x
  const dy = other.y - device.y
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right'
  return dy < 0 ? 'top' : 'bottom'
}

export function toFlowEdges(cables: LabCable[], machines: LabMachine[]) {
  const machineById = new Map(machines.map(m => [m.id, m]))
  return cables.map(cable => {
    const machine = machineById.get(cable.machine_id)
    return {
      id: cableEdgeId(cable.id),
      source: machineNodeId(cable.machine_id),
      sourceHandle: cable.port,
      target: switchNodeId(cable.switch_id),
      targetHandle: cable.id,
      // A smooth curve, its port named near the machine (LabCableEdge).
      type: 'cable',
      label: vlanSummary(cable) || undefined,
      data: { id: cable.id, port: cable.port, color: machine ? machineColor(machine) : undefined }
    }
  })
}

const SIZE_ORDER = Object.keys(CANONICAL_SIZE_CATALOG).map(key => key.toUpperCase())

/**
 * What a lab's run costs, in sizes: "1 XS + 2 S", smallest first. Each
 * machine runs at its template's size; one whose template is unread counts
 * as "?".
 */
export function labSizeSummary(machines: LabMachine[], templates: Record<string, { instance_type?: string }>): string {
  return sizeSummary(machines.map(machine => templates[machine.machine_template_id]?.instance_type))
}

/** Sizes counted, smallest first: "1 XS + 2 S"; an unknown size counts as "?". */
export function sizeSummary(sizes: (string | undefined)[]): string {
  const counts = new Map<string, number>()
  for (const raw of sizes) {
    const size = raw?.toUpperCase() || '?'
    counts.set(size, (counts.get(size) ?? 0) + 1)
  }
  const rank = (size: string) => (SIZE_ORDER.includes(size) ? SIZE_ORDER.indexOf(size) : SIZE_ORDER.length)
  return [...counts].sort(([a], [b]) => rank(a) - rank(b)).map(([size, count]) => `${count} ${size}`).join(' + ')
}

/** The colours an author may give a machine: ocf-core's keys (models.LabMachineColors), one value per theme. */
export const MACHINE_COLORS = {
  purple: 'var(--color-purple)',
  blue: 'var(--color-info)',
  orange: 'var(--color-orange)',
  green: 'var(--color-success)',
  coral: 'var(--color-accent-coral)',
  indigo: 'var(--color-primary)'
}
export type MachineColorKey = keyof typeof MACHINE_COLORS
const COLORS_BY_ORDER = Object.values(MACHINE_COLORS)

/** Who a colour is asked for: the author's choice wins, '' or absent leaves it to the machine's place. */
export interface ColoredMachine {
  order: number
  color?: string
}

/** A machine's colour for lines and icons, the same on every page; names take machineTextColor. */
export function machineColor({ order, color }: ColoredMachine): string {
  return MACHINE_COLORS[color as MachineColorKey]
    ?? COLORS_BY_ORDER[((order % COLORS_BY_ORDER.length) + COLORS_BY_ORDER.length) % COLORS_BY_ORDER.length]
}

/** The same colour for the machine's name: drawn towards the page's text until it reads (4.5:1) on both themes. */
export function machineTextColor(machine: ColoredMachine): string {
  return `color-mix(in srgb, ${machineColor(machine)} 50%, var(--color-text-primary))`
}

// A node's room on the drawing: two parts closer than this overlap.
const NODE_ROOM = { x: 120, y: 90 }
const LAYOUT = { switchX: 40, machineX: 240, top: 40, machineGap: 110, switchGap: 150 }

/**
 * The drawing's places: the author's, unless two parts overlap (labs made
 * before the drawing, or from a file, all sit at 0,0). Then switches stack on
 * the left and machines in an evenly spaced column on the right.
 */
export function labLayout<S extends Point, M extends Point>(parts: { switches: S[], machines: M[] }): { switches: S[], machines: M[] } {
  const all: Point[] = [...parts.switches, ...parts.machines]
  const overlap = all.some((a, i) => all.slice(i + 1).some(b => Math.abs(a.x - b.x) < NODE_ROOM.x && Math.abs(a.y - b.y) < NODE_ROOM.y))
  if (!overlap) return parts
  // The switches face the middle of the machines' column.
  const middle = (parts.machines.length - 1) * LAYOUT.machineGap / 2 - (parts.switches.length - 1) * LAYOUT.switchGap / 2
  return {
    switches: parts.switches.map((p, i) => ({ ...p, x: LAYOUT.switchX, y: LAYOUT.top + Math.max(0, middle) + i * LAYOUT.switchGap })),
    machines: parts.machines.map((p, i) => ({ ...p, x: LAYOUT.machineX, y: LAYOUT.top + i * LAYOUT.machineGap }))
  }
}
