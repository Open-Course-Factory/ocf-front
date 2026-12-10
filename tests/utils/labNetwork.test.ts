import { describe, it, expect } from 'vitest'
import {
  numberedHostnames, machineSlotsLeft, templatePorts, freePorts, parseVlanList, formatVlanList,
  vlanProblem, toFlowNodes, toFlowEdges, nextMachineOrder, freeGridSpot, vlanSummary, labSizeSummary, machineColor, labLayout
} from '../../src/utils/labNetwork'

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
    expect(nodes[0].data).toMatchObject({ name: 'router', kind: 'router', main: true, ports: ['eth0', 'eth1'] })
    expect(nodes[1].data).toMatchObject({ main: false, ports: ['eth0'] })
    expect(toFlowEdges(cables, machines, switches)).toEqual([
      expect.objectContaining({ id: 'cable:c1', source: 'machine:m0', sourceHandle: 'eth1', target: 'switch:s1' })
    ])
  })

  it('draws a cable in its machine\'s colour', () => {
    const [cable] = toFlowEdges([{ ...cables[0], machine_id: 'm1' }], machines, switches)
    expect(cable.data.color).toBe(machineColor(1))
  })

  it('plugs a cable into the side of the switch that faces its machine', () => {
    const sideFor = (at: { x: number, y: number }) =>
      toFlowEdges(cables, [{ ...machines[0], ...at }], switches)[0].targetHandle
    // The switch is at (100, 200).
    expect(sideFor({ x: 100, y: 0 })).toBe('top')
    expect(sideFor({ x: 100, y: 400 })).toBe('bottom')
    expect(sideFor({ x: -200, y: 220 })).toBe('left')
    expect(sideFor({ x: 400, y: 180 })).toBe('right')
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

  it('gives each machine a colour of its own, the same on every page', () => {
    const colours = [0, 1, 2, 3, 4, 5].map(machineColor)
    expect(new Set(colours).size).toBe(6)
    expect(colours.every(c => c.startsWith('var(--'))).toBe(true)
    expect(machineColor(6)).toBe(machineColor(0))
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
    expect(nodes[0].data).toMatchObject({ color: machineColor(0), subtitle: 'debian' })
    expect(nodes[1].data).toMatchObject({ color: machineColor(1), subtitle: '' })
    expect(nodes[2].data).toMatchObject({ portsInUse: 1 })
    expect(toFlowEdges(cables, machines, switches)[0]).toMatchObject({ type: 'cable', data: { port: 'eth1' } })
  })
  it('puts a cabled port on the side of its machine that faces the switch, a free one on the left', () => {
    // router (0,0) is cabled on eth1 to lan (100,200), below it.
    const [router] = toFlowNodes(machines, switches, templates, cables)
    expect(router.data.portSides).toEqual({ eth0: 'left', eth1: 'bottom' })
  })
})
