/**
 * The rules of a lab's network drawing. ocf-core's lab topology hooks hold
 * the same ones on save (one cable per port, VLAN range, names): change both.
 */
import type { LabCable, LabMachine, LabSwitch } from '../types/labNetwork'
import { CANONICAL_SIZE_CATALOG } from './quotaFormatters'

export const MIN_VLAN = 1
export const MAX_VLAN = 4094
export const MAX_SWITCHES = 8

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
  const switchById = new Map(switches.map(sw => [sw.id, sw]))
  return [
    ...machines.map(machine => {
      const template = templates[machine.machine_template_id]
      const ports = templatePorts(template)
      const sides = portSides(machine, ports, cables.filter(c => c.machine_id === machine.id)
        .map(c => ({ port: c.port, toward: switchById.get(c.switch_id) })))
      return {
        id: machineNodeId(machine.id),
        type: 'machine',
        position: { x: machine.x, y: machine.y },
        data: {
          id: machine.id,
          name: machine.name,
          kind: template?.kind ?? 'server',
          main: machine.order === 0,
          ports,
          portSides: sides,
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
      data: { id: sw.id, name: sw.name, kind: sw.kind, portsInUse: cables.filter(c => c.switch_id === sw.id).length }
    }))
  ]
}

/**
 * Each port's side on its machine's card: a cabled port faces its switch, so
 * the cable runs straight; a free one waits on the left.
 */
export function portSides(machine: Point, ports: string[], cabled: { port: string, toward?: Point }[]): Record<string, SwitchSide> {
  const sides: Record<string, SwitchSide> = Object.fromEntries(ports.map(port => [port, 'left' as SwitchSide]))
  for (const { port, toward } of cabled) if (toward) sides[port] = sideFacing(toward, machine)
  return sides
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

export type SwitchSide = 'top' | 'right' | 'bottom' | 'left'

/** The side of a switch that faces a machine: cables arrive from where they come. */
export function sideFacing(machine: Point, sw: Point): SwitchSide {
  const dx = machine.x - sw.x
  const dy = machine.y - sw.y
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right'
  return dy < 0 ? 'top' : 'bottom'
}

export function toFlowEdges(cables: LabCable[], machines: LabMachine[], switches: LabSwitch[]) {
  const machineById = new Map(machines.map(m => [m.id, m]))
  const switchById = new Map(switches.map(s => [s.id, s]))
  return cables.map(cable => {
    const machine = machineById.get(cable.machine_id)
    const sw = switchById.get(cable.switch_id)
    return {
      id: cableEdgeId(cable.id),
      source: machineNodeId(cable.machine_id),
      sourceHandle: cable.port,
      target: switchNodeId(cable.switch_id),
      targetHandle: machine && sw ? sideFacing(machine, sw) : 'left',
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
 * before the drawing, or from a file, all sit at 0,0) or `always` asks for
 * the tidy layout (a learner's narrow column). Then switches stack on the
 * left and machines in an evenly spaced column on the right.
 */
export function labLayout<S extends Point, M extends Point>(parts: { switches: S[], machines: M[] }, always = false): { switches: S[], machines: M[] } {
  const all: Point[] = [...parts.switches, ...parts.machines]
  const overlap = all.some((a, i) => all.slice(i + 1).some(b => Math.abs(a.x - b.x) < NODE_ROOM.x && Math.abs(a.y - b.y) < NODE_ROOM.y))
  if (!overlap && !always) return parts
  // The switches face the middle of the machines' column.
  const middle = (parts.machines.length - 1) * LAYOUT.machineGap / 2 - (parts.switches.length - 1) * LAYOUT.switchGap / 2
  return {
    switches: parts.switches.map((p, i) => ({ ...p, x: LAYOUT.switchX, y: LAYOUT.top + Math.max(0, middle) + i * LAYOUT.switchGap })),
    machines: parts.machines.map((p, i) => ({ ...p, x: LAYOUT.machineX, y: LAYOUT.top + i * LAYOUT.machineGap }))
  }
}
