/**
 * One lab's network: its machines, switches and cables, read and written
 * through ocf-core's scenario-machines, scenario-switches and scenario-cables
 * routes. Every call the Network tab makes lives here.
 *
 * A refusal becomes `problem`, a translation key the tab shows: ocf-core's
 * messages are English, so the key is chosen by the action and the status.
 */
import { ref } from 'vue'
import axios from 'axios'
import type { LabCable, LabMachine, LabSwitch, SwitchKind } from '../types/labNetwork'
import { browserLabRefusal } from '../utils/browserLabRefusal'
import { freeGridSpot, mainMachine, nextMachineOrder } from '../utils/labNetwork'

export interface NetworkProblem {
  key: string
  params?: Record<string, unknown>
}

type Point = { x: number, y: number }
type MachineChange = 'rename' | 'color' | 'template' | 'script'

const MACHINES = '/scenario-machines'
const SWITCHES = '/scenario-switches'
const CABLES = '/scenario-cables'
// A lab has at most 16 machines and 8 switches; its cables fit one page.
const ONE_PAGE = 200

const P = 'labNetwork.problem.'

const MACHINE_REFUSALS: Record<MachineChange, Record<number, string>> = {
  rename: { 409: 'nameTaken' },
  color: {},
  template: { 403: 'templateNotReadable', 409: 'templateDropsCabledPort' },
  script: {}
}

function statusOf(err: any): number | undefined {
  return err?.response?.status
}

/** A lab's machines alone, for the step editor's machine picker. */
export async function loadLabMachines(scenarioId: string): Promise<LabMachine[]> {
  const { data } = await axios.get(`${MACHINES}?scenario_id=${scenarioId}&size=${ONE_PAGE}`)
  return data?.data ?? data ?? []
}

export function useLabNetwork(scenarioId: string) {
  const machines = ref<LabMachine[]>([])
  const switches = ref<LabSwitch[]>([])
  const cables = ref<LabCable[]>([])
  const loading = ref(false)
  const problem = ref<NetworkProblem | null>(null)

  const listOf = async <T>(endpoint: string): Promise<T[]> => {
    if (endpoint === MACHINES) return loadLabMachines(scenarioId) as Promise<T[]>
    const { data } = await axios.get(`${endpoint}?scenario_id=${scenarioId}&size=${ONE_PAGE}`)
    return data?.data ?? data ?? []
  }

  // A new part lands on a free cell of the drawing's grid, so parts never
  // cover each other; the author drags them where they belong.
  const freeSpot = () => freeGridSpot([...machines.value, ...switches.value])

  async function load(): Promise<void> {
    loading.value = true
    problem.value = null
    try {
      const [m, s, c] = await Promise.all([listOf<LabMachine>(MACHINES), listOf<LabSwitch>(SWITCHES), listOf<LabCable>(CABLES)])
      machines.value = m
      switches.value = s
      // ocf-core's null, for a lab read from a file, is no tagged VLAN.
      cables.value = c.map(cable => ({ ...cable, tagged_vlans: cable.tagged_vlans ?? [] }))
    } catch {
      problem.value = { key: P + 'loadFailed' }
    } finally {
      loading.value = false
    }
  }

  /**
   * Adds one machine per name, one request after the other: each takes the
   * next order, and the first refusal stops the rest. With replaceMain, the
   * first name goes to the main machine instead (its name and template): a
   * lab's untouched default machine is replaced, not kept beside them, since
   * the main machine itself never goes (ocf-core's lab topology hooks).
   * Returns how many were added or replaced.
   */
  async function addMachines(templateId: string, names: string[], options: { replaceMain?: boolean } = {}): Promise<number> {
    problem.value = null
    let added = 0
    const main = options.replaceMain ? mainMachine(machines.value) : undefined
    if (main && names.length) {
      const replaced = await updateMachine(main.id, { name: names[0], machine_template_id: templateId }, 'template')
      if (!replaced) return 0
      names = names.slice(1)
      added++
    }
    // ponytail: one POST per machine, in sequence: at most 16 creates (the
    // run's ceiling), each checked by the backend hooks (name, order, plan
    // cap). An exception to "no API calls in a loop", agreed for this rare
    // authoring action; a bulk route if counts ever grow.
    for (const name of names) {
      try {
        const { data } = await axios.post(MACHINES, {
          scenario_id: scenarioId,
          name,
          machine_template_id: templateId,
          order: nextMachineOrder(machines.value),
          ...freeSpot()
        })
        machines.value = [...machines.value, data]
        added++
      } catch (err) {
        problem.value = problemOf(err, { 403: 'planCap', 409: 'nameTaken' })
        break
      }
    }
    return added
  }

  async function updateMachine(id: string, changes: Partial<LabMachine>, change: MachineChange): Promise<boolean> {
    return patchPart(MACHINES, machines, id, changes, MACHINE_REFUSALS[change])
  }

  async function deleteMachine(id: string): Promise<boolean> {
    // The main machine is never offered for deletion: a 409 is its steps.
    return deletePart(MACHINES, machines, id, { 409: 'machineHasSteps' }, () => {
      cables.value = cables.value.filter(c => c.machine_id !== id)
    })
  }

  async function addSwitch(kind: SwitchKind, name: string): Promise<boolean> {
    problem.value = null
    try {
      const { data } = await axios.post(SWITCHES, { scenario_id: scenarioId, name, kind, ...freeSpot() })
      switches.value = [...switches.value, data]
      return true
    } catch (err) {
      problem.value = problemOf(err, { 403: 'tooManySwitches', 409: kind === 'internet' ? 'internetTaken' : 'nameTaken' })
      return false
    }
  }

  function updateSwitch(id: string, changes: Partial<LabSwitch>): Promise<boolean> {
    return patchPart(SWITCHES, switches, id, changes, { 409: 'nameTaken' })
  }

  function deleteSwitch(id: string): Promise<boolean> {
    return deletePart(SWITCHES, switches, id, {}, () => {
      cables.value = cables.value.filter(c => c.switch_id !== id)
    })
  }

  async function addCable(machineId: string, port: string, switchId: string): Promise<boolean> {
    problem.value = null
    try {
      const { data } = await axios.post(CABLES, {
        scenario_id: scenarioId, machine_id: machineId, port, switch_id: switchId, vlan: 0, tagged_vlans: []
      })
      cables.value = [...cables.value, data]
      return true
    } catch (err) {
      problem.value = problemOf(err, { 409: 'portTaken' })
      return false
    }
  }

  function updateCable(id: string, changes: Partial<LabCable>): Promise<boolean> {
    return patchPart(CABLES, cables, id, changes, { 409: 'portTaken' })
  }

  // Drawn at once, as the author dropped it; put back when refused.
  async function plugCable(id: string, changes: Partial<LabCable>): Promise<boolean> {
    const before = cables.value.find(c => c.id === id)
    if (!before) return false
    const draw = (cable: LabCable) => { cables.value = cables.value.map(c => (c.id === id ? cable : c)) }
    draw({ ...before, ...changes })
    const saved = await patchPart(CABLES, cables, id, changes, { 400: 'noSuchPort', 409: 'portTaken' })
    if (!saved) draw(before)
    return saved
  }

  function deleteCable(id: string): Promise<boolean> {
    return deletePart(CABLES, cables, id, {})
  }

  function moveNode(type: 'machine' | 'switch', id: string, to: Point): Promise<boolean> {
    return type === 'machine'
      ? patchPart(MACHINES, machines, id, to, {})
      : patchPart(SWITCHES, switches, id, to, {})
  }

  async function patchPart<T extends { id: string }>(
    endpoint: string, list: { value: T[] }, id: string, changes: Partial<T>, keys: Record<number, string>
  ): Promise<boolean> {
    problem.value = null
    try {
      await axios.patch(`${endpoint}/${id}`, changes)
      list.value = list.value.map(item => (item.id === id ? { ...item, ...changes } : item))
      return true
    } catch (err) {
      problem.value = problemOf(err, keys)
      return false
    }
  }

  async function deletePart<T extends { id: string }>(
    endpoint: string, list: { value: T[] }, id: string, keys: Record<number, string>, alsoGone?: () => void
  ): Promise<boolean> {
    problem.value = null
    try {
      await axios.delete(`${endpoint}/${id}`)
      list.value = list.value.filter(item => item.id !== id)
      alsoGone?.()
      return true
    } catch (err) {
      problem.value = problemOf(err, keys)
      return false
    }
  }

  return {
    machines, switches, cables, loading, problem,
    load, addMachines, updateMachine, deleteMachine,
    addSwitch, updateSwitch, deleteSwitch,
    addCable, updateCable, plugCable, deleteCable, moveNode
  }
}

/** A refusal in the author's words: the browser's limits, the action's own for its status, else by status. */
function problemOf(err: unknown, keys: Record<number, string>): NetworkProblem {
  return browserLabRefusal(err) ?? { key: P + byStatus(err, keys) }
}

function byStatus(err: unknown, keys: Record<number, string>): string {
  const status = statusOf(err)
  if (status && keys[status]) return keys[status]
  if (status === 400) return 'invalid'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'notFound'
  return 'saveFailed'
}
