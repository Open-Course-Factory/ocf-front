import { describe, it, expect } from 'vitest'
import { orderedMachines, runLabFlow, cableKey, runMachineDetail, terminalTitle } from '../../src/utils/labRun'
import { machineColor, machineTextColor } from '../../src/utils/labNetwork'
import type { RunLab } from '../../src/types/labRun'

const lab: RunLab = {
  allow_rewiring: true,
  machines: [
    { name: 'web', order: 1, kind: 'server', x: 300, y: 0, terminal_session_id: 'term-web' },
    { name: 'router', order: 0, kind: 'router', x: 0, y: 0, terminal_session_id: 'term-router' }
  ],
  switches: [{ name: 'lan', kind: 'lab', x: 150, y: 200 }],
  cables: [
    { machine: 'router', port: 'eth1', switch: 'lan', vlan: 10 },
    { machine: 'web', port: 'eth0', switch: 'lan' }
  ]
}

describe('a lab run\'s drawing', () => {
  it('lists the machines main first', () => {
    expect(orderedMachines(lab).map(m => m.name)).toEqual(['router', 'web'])
  })

  // "Main" is an author's word: a learner sees machines, none of them marked.
  it('draws each machine with its cabled ports and the step\'s machine marked, no main badge', () => {
    const { nodes } = runLabFlow(lab, { openMachine: 'web', cut: new Set() })
    expect(nodes.map(n => n.id)).toEqual(['machine:router', 'machine:web', 'switch:lan'])
    expect(nodes[0].data).toMatchObject({ name: 'router', kind: 'router', main: false, ends: [{ id: 'eth1', side: expect.any(String) }], highlighted: false })
    expect(nodes[1].data).toMatchObject({ name: 'web', main: false, ends: [{ id: 'eth0', side: expect.any(String) }], highlighted: true })
  })

  it('marks the main machine when the step names none', () => {
    const { nodes } = runLabFlow(lab, { openMachine: '', cut: new Set() })
    expect(nodes[0].data.highlighted).toBe(true)
  })

  it('draws a cut cable dashed, and each cable in its machine\'s colour', () => {
    const { edges } = runLabFlow(lab, { openMachine: '', cut: new Set([cableKey('web', 'eth0')]) })
    expect(edges.map(e => [e.id, e.source, e.sourceHandle, e.target])).toEqual([
      ['cable:router:eth1', 'machine:router', 'eth1', 'switch:lan'],
      ['cable:web:eth0', 'machine:web', 'eth0', 'switch:lan']
    ])
    expect(edges[0]).toMatchObject({ label: 'VLAN 10', class: '' })
    expect(edges[1]).toMatchObject({ class: 'is-cut' })
    expect(edges[1].data).toEqual({ id: 'web:eth0', port: 'eth0', color: machineColor({ order: 1 }) })
  })
  it('lays a run out tidily, switches left and machines in a column, whatever the author\'s places', () => {
    const { nodes } = runLabFlow(lab, { openMachine: '', cut: new Set() })
    const [router, web, lan] = nodes
    expect(router.position.x).toBe(web.position.x)
    expect(lan.position.x).toBeLessThan(router.position.x)
  })

  it('lays out a run whose parts all sit at the same place', () => {
    const stacked = { ...lab, machines: lab.machines.map(m => ({ ...m, x: 0, y: 0 })), switches: lab.switches.map(sw => ({ ...sw, x: 0, y: 0 })) }
    const { nodes } = runLabFlow(stacked, { openMachine: '', cut: new Set() })
    expect(new Set(nodes.map(n => `${n.position.x},${n.position.y}`)).size).toBe(nodes.length)
  })
  it('colours each machine by its order, counts each switch\'s cables, and draws cables as curves, each into its own place on the switch', () => {
    const { nodes, edges } = runLabFlow(lab, { openMachine: '', cut: new Set() })
    expect(nodes[0].data).toMatchObject({ color: machineColor({ order: 0 }), textColor: machineTextColor({ order: 0 }) })
    expect(nodes[1].data).toMatchObject({ color: machineColor({ order: 1 }), textColor: machineTextColor({ order: 1 }) })
    expect(edges[0]).toMatchObject({ type: 'cable', data: { port: 'eth1' }, targetHandle: 'router:eth1' })
    expect(nodes[2].data.ends.map(end => end.id).sort()).toEqual(['router:eth1', 'web:eth0'])
  })
  it('plugs each cable on the sides the lab\'s author chose', () => {
    const chosen = { ...lab, cables: [{ ...lab.cables[0], machine_side: 'top' as const, switch_side: 'bottom' as const }, lab.cables[1]] }
    const { nodes } = runLabFlow(chosen, { openMachine: '', cut: new Set() })
    expect(nodes[0].data.ends).toEqual([{ id: 'eth1', side: 'top' }])
    expect(nodes[2].data.ends).toContainEqual({ id: 'router:eth1', side: 'bottom' })
  })
  it('says what each machine runs: distribution, vCPU and memory, as far as the run reports them', () => {
    expect(runMachineDetail({ distribution: 'debian', size: 'XS', vcpu: 0.5, memory_mb: 512 })).toBe('debian · 0.5 vCPU · 512 MiB')
    expect(runMachineDetail({ distribution: 'alpine', size: 'S' })).toBe('alpine · S')
    expect(runMachineDetail({})).toBe('')
  })
  it('writes each machine\'s distribution under its card, when the run reports it', () => {
    const withDistro = { ...lab, machines: lab.machines.map(m => ({ ...m, distribution: 'debian' })) }
    expect(runLabFlow(withDistro, { openMachine: '', cut: new Set() }).nodes[0].data).toMatchObject({ subtitle: 'debian' })
  })
})

describe('terminalTitle', () => {
  it('strips only the machine suffix, so a lab title holding " · " stays whole', () => {
    expect(terminalTitle({ name: 'scenario-Routing · client side · client', lab_run_id: 'r1', lab_machine: 'client' }))
      .toBe('Routing · client side')
  })
  it('reads the lab title ocf-core gives, whatever the learner renamed the terminal to', () => {
    expect(terminalTitle({ name: 'my router', lab_title: 'Routing lab', lab_machine: 'router' })).toBe('Routing lab')
  })
})
