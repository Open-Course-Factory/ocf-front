/**
 * A lab run's network drawn for the learner: the same nodes as the lab
 * editor's canvas, built from the run's names instead of the lab's ids.
 */
import type { RunLab, RunLabMachine } from '../types/labRun'
import { labLayout, machineNodeId, switchNodeId, vlanSummary } from './labNetwork'

/** A cable's key on the run: a machine's port takes one cable. */
export const cableKey = (machine: string, port: string) => `${machine}:${port}`

/**
 * A lab run's terminals as one entry, its machines named on it: stopping or
 * deleting any machine of a lab run ends the whole lab (ocf-core), so the
 * learner gets one set of actions for it. Other terminals pass through.
 */
export function groupLabRunTerminals<T extends { lab_run_id?: string, lab_machine?: string }>(terminals: T[]) {
  const entries: (T & { lab_machines?: string[] })[] = []
  const byRun = new Map<string, T & { lab_machines: string[] }>()
  for (const terminal of terminals) {
    if (!terminal.lab_run_id) {
      entries.push(terminal)
      continue
    }
    const entry = byRun.get(terminal.lab_run_id)
    if (entry) {
      entry.lab_machines.push(terminal.lab_machine ?? '')
      continue
    }
    const first = { ...terminal, lab_machines: [terminal.lab_machine ?? ''] }
    byRun.set(terminal.lab_run_id, first)
    entries.push(first)
  }
  return entries
}

export function orderedMachines(lab: RunLab): RunLabMachine[] {
  return [...lab.machines].sort((a, b) => a.order - b.order)
}

/**
 * The drawing's nodes and edges. `stepMachine` is the current step's machine
 * ('' for the main one), marked on the drawing; `cut` holds the cables the
 * learner cut since the page opened.
 */
export function runLabFlow(lab: RunLab, { stepMachine, cut }: { stepMachine: string, cut: Set<string> }) {
  // Overlapping parts are laid out, as on the author's drawing.
  const { machines, switches } = labLayout({ machines: orderedMachines(lab), switches: lab.switches })
  const stepName = stepMachine || machines[0]?.name
  const nodes = [
    ...machines.map(machine => ({
      id: machineNodeId(machine.name),
      type: 'machine',
      position: { x: machine.x, y: machine.y },
      data: {
        id: machine.name,
        name: machine.name,
        kind: machine.kind,
        // "Main" is the author's word, never shown to the learner.
        main: false,
        // The run names only the ports that have a cable.
        ports: lab.cables.filter(c => c.machine === machine.name).map(c => c.port),
        highlighted: machine.name === stepName
      }
    })),
    ...switches.map(sw => ({
      id: switchNodeId(sw.name),
      type: 'switch',
      position: { x: sw.x, y: sw.y },
      data: { id: sw.name, name: sw.name, kind: sw.kind }
    }))
  ]
  const edges = lab.cables.map(cable => {
    const key = cableKey(cable.machine, cable.port)
    return {
      id: `cable:${key}`,
      source: machineNodeId(cable.machine),
      sourceHandle: cable.port,
      target: switchNodeId(cable.switch),
      type: 'smoothstep',
      label: vlanSummary(cable) || undefined,
      class: cut.has(key) ? 'is-cut' : '',
      data: { id: key }
    }
  })
  return { nodes, edges }
}
