import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import {
  numberedHostnames, machineSlotsLeft, templatePorts, freePorts, parseVlanList, formatVlanList,
  vlanProblem, toFlowNodes, toFlowEdges, nextMachineOrder, freeGridSpot, vlanSummary, labSizeSummary, machineColor, machineTextColor, labLayout, cableEnds, portLabelCorner, plugChanges, followRenames
} from '../../src/utils/labNetwork'

type Rgb = number[]
const variables = readFileSync('src/assets/styles/variables.css', 'utf8')
// A theme's colours given as a value, by variable.
function themeColors(selector: string): Record<string, string> {
  const block = variables.slice(variables.indexOf(`${selector} {`)).split('\n}')[0]
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6});/gi)].map(([, name, value]) => [name, value]))
}
const rgb = (hex: string): Rgb => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))
const mix = (a: string, b: string, share: number): Rgb => rgb(a).map((value, i) => value * share + rgb(b)[i] * (1 - share))
const luminance = (color: Rgb) => color
  .map(value => value / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
function contrast(a: Rgb, b: Rgb): number {
  const [dark, bright] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (bright + 0.05) / (dark + 0.05)
}

const machines = [
  { id: 'm0', scenario_id: 'l', name: 'router', machine_template_id: 't-router', order: 0, x: 0, y: 0 },
  { id: 'm1', scenario_id: 'l', name: 'web-1', machine_template_id: 't-web', order: 1, x: 200, y: 40 }
]
const switches = [{ id: 's1', scenario_id: 'l', name: 'lan', kind: 'lab' as const, x: 100, y: 200 }]
const cables = [{ id: 'c1', scenario_id: 'l', machine_id: 'm0', port: 'eth1', switch_id: 's1', vlan: 0, tagged_vlans: [] }]
const templates = {
  't-router': { id: 't-router', kind: 'router', ports: [{ name: 'eth0', role: 'wan' }, { name: 'eth1', role: 'lan' }], compatible_instance_types: [{ instance_type: 'debian' }] },
  't-web': { id: 't-web', kind: 'server', ports: [] }
} as any

describe('lab network', () => {
  it('numbers hostnames when there are several, skipping names the lab has', () => {
    expect(numberedHostnames('web', 1, [])).toEqual(['web'])
    expect(numberedHostnames('web', 3, ['web-1'])).toEqual(['web-2', 'web-3', 'web-4'])
    expect(numberedHostnames('router', 1, ['router'])).toEqual(['router-2'])
    expect(numberedHostnames('', 2, [])).toEqual([])
  })

  it('counts the machine slots the plan leaves', () => {
    expect(machineSlotsLeft(4, 2)).toBe(2)
    expect(machineSlotsLeft(1, 1)).toBe(0)
    expect(machineSlotsLeft(2, 5)).toBe(0)
  })

  it('gives a machine its template\'s ports, eth0 when it names none', () => {
    expect(templatePorts(templates['t-router'])).toEqual(['eth0', 'eth1'])
    expect(templatePorts(templates['t-web'])).toEqual(['eth0'])
    expect(templatePorts(undefined)).toEqual(['eth0'])
  })

  it('lists the ports a cable may still take', () => {
    expect(freePorts(machines[0], templates['t-router'], cables)).toEqual(['eth0'])
    expect(freePorts(machines[1], templates['t-web'], cables)).toEqual(['eth0'])
  })

  it('reads and writes trunk VLAN lists, refusing what ocf-core refuses', () => {
    expect(parseVlanList('10, 20,30-32')).toEqual([10, 20, 30, 31, 32])
    expect(parseVlanList('')).toEqual([])
    expect(parseVlanList('0')).toBeNull()
    expect(parseVlanList('4095')).toBeNull()
    expect(parseVlanList('abc')).toBeNull()
    expect(parseVlanList('20-10')).toBeNull()
    expect(formatVlanList([10, 20])).toBe('10, 20')
    expect(vlanProblem(0, [])).toBe('')
    expect(vlanProblem(10, [])).toBe('')
    expect(vlanProblem(5000, [])).toBe('range')
    expect(vlanProblem(10, [20])).toBe('both')
  })

  it('draws machines with their ports and the main badge, switches, and one edge per cable', () => {
    const nodes = toFlowNodes(machines, switches, templates)
    expect(nodes.map(n => [n.id, n.type, n.position])).toEqual([
      ['machine:m0', 'machine', { x: 0, y: 0 }],
      ['machine:m1', 'machine', { x: 200, y: 40 }],
      ['switch:s1', 'switch', { x: 100, y: 200 }]
    ])
    expect(nodes[0].data).toMatchObject({ name: 'router', kind: 'router', main: true })
    expect(nodes[0].data.ends.map(end => end.id)).toEqual(['eth0', 'eth1'])
    expect(nodes[1].data).toMatchObject({ main: false, ends: [{ id: 'eth0', side: 'left' }] })
    expect(toFlowEdges(cables, machines)).toEqual([
      expect.objectContaining({ id: 'cable:c1', source: 'machine:m0', sourceHandle: 'eth1', target: 'switch:s1' })
    ])
  })

  it('draws a cable in its machine\'s colour', () => {
    const [cable] = toFlowEdges([{ ...cables[0], machine_id: 'm1' }], machines)
    expect(cable.data.color).toBe(machineColor({ order: 1 }))
  })

  it('plugs a cable into the side of the switch that faces its machine', () => {
    const endAt = (at: { x: number, y: number }) =>
      toFlowNodes([{ ...machines[0], ...at }], switches, templates, cables)[1].data.ends
    // The switch is at (100, 200).
    expect(endAt({ x: 100, y: 0 })).toEqual([{ id: 'c1', side: 'top' }])
    expect(endAt({ x: 100, y: 400 })).toEqual([{ id: 'c1', side: 'bottom' }])
    expect(endAt({ x: -200, y: 220 })).toEqual([{ id: 'c1', side: 'left' }])
    expect(endAt({ x: 400, y: 180 })).toEqual([{ id: 'c1', side: 'right' }])
    expect(toFlowEdges(cables, machines)[0].targetHandle).toBe('c1')
  })

  it('puts a new machine after the last one', () => {
    expect(nextMachineOrder(machines)).toBe(2)
    expect(nextMachineOrder([])).toBe(0)
  })
  it('lays a new part on the first grid cell no part covers, wherever parts were dragged', () => {
    expect(freeGridSpot([])).toEqual({ x: 40, y: 40 })
    expect(freeGridSpot([{ x: 40, y: 40 }])).toEqual({ x: 260, y: 40 })
    // Dragged between the first two cells: both are too close to it.
    expect(freeGridSpot([{ x: 150, y: 60 }])).toEqual({ x: 480, y: 40 })
    // A full first row: the second row starts.
    expect(freeGridSpot([40, 260, 480, 700].map(x => ({ x, y: 40 })))).toEqual({ x: 40, y: 200 })
  })
  it('sums a cable\'s VLANs up in a few words', () => {
    expect(vlanSummary(cables[0])).toBe('')
    expect(vlanSummary({ ...cables[0], vlan: 10 })).toBe('VLAN 10')
    expect(vlanSummary({ ...cables[0], tagged_vlans: [10, 20] })).toBe('trunk 10, 20')
  })
  it('sums a lab\'s machines up by size, smallest first', () => {
    const sized = { 't-s': { instance_type: 's' }, 't-xs': { instance_type: 'XS' } }
    const lab = ['t-s', 't-xs', 't-s'].map((id, order) => ({ ...machines[0], id: `m${order}`, order, machine_template_id: id }))
    expect(labSizeSummary(lab, sized)).toBe('1 XS + 2 S')
    expect(labSizeSummary([], sized)).toBe('')
  })
})

describe('lab network drawing: layout and colours', () => {
  const at = (x: number, y: number) => ({ x, y })

  it('gives each machine a colour of its own by its place, the same on every page', () => {
    const colours = [0, 1, 2, 3, 4, 5].map(order => machineColor({ order }))
    expect(new Set(colours).size).toBe(6)
    expect(colours.every(c => c.startsWith('var(--'))).toBe(true)
    expect(machineColor({ order: 6 })).toBe(machineColor({ order: 0 }))
  })

  it('gives a machine the colour its author chose, or its place\'s without one, or with one it does not know', () => {
    const chosen = ['purple', 'blue', 'orange', 'green', 'coral', 'indigo'].map(color => machineColor({ order: 3, color }))
    expect(chosen).toEqual([0, 1, 2, 3, 4, 5].map(order => machineColor({ order })))
    expect(machineColor({ order: 1, color: '' })).toBe(machineColor({ order: 1 }))
    expect(machineColor({ order: 1, color: 'teal' })).toBe(machineColor({ order: 1 }))
  })

  it.each(['light', 'dark'] as const)('writes every machine\'s name readably (4.5:1) on the %s theme, on a page, a card and the picked one', theme => {
    const [light, dark] = [':root', '[data-theme="dark"]'].map(themeColors)
    const valueOf = (name: string) => (theme === 'dark' && dark[name]) || light[name]
    for (let order = 0; order < 6; order++) {
      const [, own, share, ink] = /^color-mix\(in srgb, var\((.+?)\) (\d+)%, var\((.+?)\)\)$/.exec(machineTextColor({ order }))!
      const name = mix(valueOf(own), valueOf(ink), Number(share) / 100)
      const card = rgb(valueOf('--color-bg-tertiary'))
      for (const ground of [rgb(valueOf('--color-bg-primary')), rgb(valueOf('--color-bg-secondary')), card, mix(valueOf(own), valueOf('--color-bg-tertiary'), 0.12)]) {
        expect(contrast(name, ground), `${own} on ${ground}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('keeps the author\'s places when no two parts overlap', () => {
    const parts = { switches: [at(40, 40)], machines: [at(400, 40), at(400, 200)] }
    expect(labLayout(parts)).toEqual(parts)
  })

  it('lays the parts out when they overlap: switches on the left, machines in a column on the right', () => {
    const laid = labLayout({ switches: [at(0, 0)], machines: [at(0, 0), at(10, 5), at(0, 0)] })
    expect(laid.switches[0].x).toBeLessThan(laid.machines[0].x)
    expect(new Set(laid.machines.map(m => m.x)).size).toBe(1)
    const ys = laid.machines.map(m => m.y)
    expect(ys[1] - ys[0]).toBe(ys[2] - ys[1])
    expect(ys[1] - ys[0]).toBeGreaterThan(80)
  })
  it('draws each machine in its colour with its distribution, each switch with its ports in use, cables as curves', () => {
    const nodes = toFlowNodes(machines, switches, templates, cables)
    expect(nodes[0].data).toMatchObject({ color: machineColor({ order: 0 }), textColor: machineTextColor({ order: 0 }), subtitle: 'debian' })
    expect(nodes[1].data).toMatchObject({ color: machineColor({ order: 1 }), textColor: machineTextColor({ order: 1 }), subtitle: '' })
    expect(nodes[2].data).toMatchObject({ ends: [{ id: 'c1' }] })
    expect(toFlowEdges(cables, machines)[0]).toMatchObject({ type: 'cable', data: { port: 'eth1' } })
  })
  it('puts a cabled port on the side of its machine that faces the switch, a free one on the left', () => {
    // router (0,0) is cabled on eth1 to lan (100,200), below it.
    const [router] = toFlowNodes(machines, switches, templates, cables)
    expect(router.data.ends).toEqual([{ id: 'eth0', side: 'left' }, { id: 'eth1', side: 'bottom' }])
  })

  it('plugs each end on the side its author chose, the other end staying automatic', () => {
    const sideOf = (chosen: object) => {
      const [router, , lan] = toFlowNodes(machines, switches, templates, [{ ...cables[0], ...chosen }])
      return [router.data.ends.find(e => e.id === 'eth1')!.side, lan.data.ends[0].side]
    }
    expect(sideOf({ machine_side: 'right', switch_side: '' })).toEqual(['right', 'top'])
    expect(sideOf({ machine_side: '', switch_side: 'left' })).toEqual(['bottom', 'left'])
  })

  it('orders the cables of one side as their other ends are, so they do not cross at the card', () => {
    const at = { x: 0, y: 0 }
    const ends = cableEnds(at, [
      { id: 'free' }, { id: 'low', side: 'right', toward: { x: 400, y: 300 } }, { id: 'high', toward: { x: 400, y: -50 } },
      { id: 'east', side: 'top', toward: { x: 90, y: 0 } }, { id: 'west', side: 'top', toward: { x: -90, y: 0 } }
    ])
    expect(ends.filter(e => e.side === 'right').map(e => e.id)).toEqual(['high', 'low'])
    expect(ends.filter(e => e.side === 'top').map(e => e.id)).toEqual(['west', 'east'])
    expect(ends.filter(e => e.side === 'left').map(e => e.id)).toEqual(['free'])
  })

  it('writes a port\'s name beside its cable, on the side the cable does not turn to', () => {
    const port = { x: 0, y: 0 }
    expect(portLabelCorner('bottom', port, { x: -50, y: 90 })).toEqual({ right: true, below: true })
    expect(portLabelCorner('top', port, { x: 50, y: -90 })).toEqual({ right: false, below: false })
    expect(portLabelCorner('left', port, { x: -90, y: 50 })).toEqual({ right: false, below: false })
    expect(portLabelCorner('right', port, { x: 90, y: -50 })).toEqual({ right: true, below: true })
  })

  it('writes the names of the ports at the two ends of a side outwards, so they do not cover each other', () => {
    const port = { x: 0, y: 0 }
    const along = (id: string, side: 'bottom' | 'left') => ({ id, among: [{ id: 'a', side }, { id: 'b', side }] })
    expect(portLabelCorner('bottom', port, { x: -50, y: 90 }, along('a', 'bottom')).right).toBe(false)
    expect(portLabelCorner('bottom', port, { x: -50, y: 90 }, along('b', 'bottom')).right).toBe(true)
    expect(portLabelCorner('left', port, { x: -90, y: 50 }, along('b', 'left')).below).toBe(true)
    expect(portLabelCorner('left', port, { x: -90, y: -50 }, along('a', 'left')).below).toBe(false)
  })
})

describe('a cable\'s end dropped on the drawing', () => {
  const drop = (end: 'machine' | 'switch', device: string, side: 'left' | 'top', freePort?: string) =>
    plugChanges(cables[0], { cable: 'c1', end, device, side }, freePort)

  it('changes side on the same device', () => {
    expect(drop('machine', 'm0', 'top', 'eth0')).toEqual({ machine_side: 'top' })
    expect(drop('switch', 's1', 'left')).toEqual({ switch_side: 'left' })
  })

  it('moves to another switch, or to another machine\'s first free port', () => {
    expect(drop('switch', 's2', 'left')).toEqual({ switch_id: 's2', switch_side: 'left' })
    expect(drop('machine', 'm1', 'top', 'eth0')).toEqual({ machine_id: 'm1', port: 'eth0', machine_side: 'top' })
  })

  it('changes nothing on a machine with no free port, nor where the cable already is', () => {
    expect(drop('machine', 'm1', 'top')).toBeNull()
    expect(plugChanges({ ...cables[0], switch_side: 'left' }, { cable: 'c1', end: 'switch', device: 's1', side: 'left' })).toBeNull()
  })

  it('finds the first free port of each machine, none once all are cabled', () => {
    const full = [...cables, { ...cables[0], id: 'c2', machine_id: 'm1', port: 'eth0' }]
    expect(toFlowNodes(machines, switches, templates, full).slice(0, 2).map(node => node.data.freePort)).toEqual(['eth0', undefined])
  })
})

describe('followRenames', () => {
  const renamed = [{ ...machines[0], name: 'gateway' }, machines[1]]
  const follow = (after: typeof machines, names: (string | undefined)[], before = machines) => {
    const steps = names.map(machine => ({ machine }))
    followRenames(steps, before, after)
    return steps.map(step => step.machine)
  }

  it('gives the steps of a renamed machine its new name, and leaves the others', () => {
    expect(follow(renamed, ['router', 'web-1', '', undefined])).toEqual(['gateway', 'web-1', '', undefined])
  })

  it('changes nothing when machines are read, added or removed', () => {
    expect(follow(machines, ['router'], [])).toEqual(['router'])
    expect(follow([machines[1]], ['router'])).toEqual(['router'])
  })
})
