/**
 * One lab's network, read and written through ocf-core's scenario-machines,
 * -switches and -cables routes, with each refusal named for the author.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'

const get = vi.fn()
const post = vi.fn()
const patch = vi.fn()
const del = vi.fn()
vi.mock('axios', () => ({
  default: {
    get: (...a: unknown[]) => get(...a),
    post: (...a: unknown[]) => post(...a),
    patch: (...a: unknown[]) => patch(...a),
    delete: (...a: unknown[]) => del(...a)
  }
}))

import { useLabNetwork } from '../../src/composables/useLabNetwork'

const machine = { id: 'm0', scenario_id: 'lab-1', name: 'router', machine_template_id: 't1', order: 0, x: 0, y: 0 }

function conflict(code = 'conflict') {
  return { response: { status: 409, data: { error: { code, message: 'refused' } } } }
}

describe('useLabNetwork', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads the lab\'s machines, switches and cables', async () => {
    get.mockImplementation((url: string) => Promise.resolve({ data: { data: url.startsWith('/scenario-machines') ? [machine] : [] } }))
    const network = useLabNetwork('lab-1')

    await network.load()

    expect(get.mock.calls.map(([url]) => url).sort()).toEqual([
      '/scenario-cables?scenario_id=lab-1&size=200',
      '/scenario-machines?scenario_id=lab-1&size=200',
      '/scenario-switches?scenario_id=lab-1&size=200'
    ])
    expect(network.machines.value).toEqual([machine])
  })

  // As ocf-core answers for a lab read from a file.
  it('reads a cable without tagged VLANs as an untagged one', async () => {
    const cable = { id: 'c1', scenario_id: 'lab-1', machine_id: 'm0', port: 'eth0', switch_id: 's1', vlan: 0, tagged_vlans: null }
    get.mockImplementation((url: string) => Promise.resolve({ data: { data: url.startsWith('/scenario-cables') ? [cable] : [] } }))
    const network = useLabNetwork('lab-1')
    await network.load()
    expect(network.cables.value).toEqual([{ ...cable, tagged_vlans: [] }])
  })

  it('adds machines one after the other, after the last one, and stops at the first refusal', async () => {
    const network = useLabNetwork('lab-1')
    network.machines.value = [machine]
    post.mockResolvedValueOnce({ data: { ...machine, id: 'm1', name: 'web-1', order: 1, x: 260, y: 40 } })
      .mockRejectedValueOnce({ response: { status: 403, data: { error: { code: 'forbidden', message: 'A lab may not have 3 machines on your plan' } } } })

    const added = await network.addMachines('t2', ['web-1', 'web-2', 'web-3'])

    expect(added).toBe(1)
    expect(post).toHaveBeenCalledTimes(2)
    expect(post.mock.calls[0]).toEqual(['/scenario-machines', expect.objectContaining({ scenario_id: 'lab-1', name: 'web-1', machine_template_id: 't2', order: 1 })])
    expect(post.mock.calls[1][1]).toMatchObject({ name: 'web-2', order: 2 })
    // Each on the next free cell of the drawing's grid.
    expect(post.mock.calls[0][1]).toMatchObject({ x: 260, y: 40 })
    expect(post.mock.calls[1][1]).toMatchObject({ x: 480, y: 40 })
    expect(network.machines.value.map(m => m.name)).toEqual(['router', 'web-1'])
    expect(network.problem.value).toEqual({ key: 'labNetwork.problem.planCap' })
  })

  it('names the steps as the reason a machine cannot go', async () => {
    const network = useLabNetwork('lab-1')
    network.machines.value = [machine, { ...machine, id: 'm1', order: 1 }]
    del.mockRejectedValueOnce(conflict())

    await network.deleteMachine('m1')

    expect(network.machines.value).toHaveLength(2)
    expect(network.problem.value).toEqual({ key: 'labNetwork.problem.machineHasSteps' })
  })

  it('names a cabled port as the reason a template cannot change', async () => {
    const network = useLabNetwork('lab-1')
    network.machines.value = [machine]
    patch.mockRejectedValueOnce(conflict())

    await network.updateMachine('m0', { machine_template_id: 't9' }, 'template')

    expect(network.machines.value[0].machine_template_id).toBe('t1')
    expect(network.problem.value).toEqual({ key: 'labNetwork.problem.templateDropsCabledPort' })
  })

  it('cables a port to a switch, and refuses a port that has a cable', async () => {
    const network = useLabNetwork('lab-1')
    post.mockResolvedValueOnce({ data: { id: 'c1', scenario_id: 'lab-1', machine_id: 'm0', port: 'eth0', switch_id: 's1', vlan: 0, tagged_vlans: [] } })
      .mockRejectedValueOnce(conflict())

    await network.addCable('m0', 'eth0', 's1')
    await network.addCable('m0', 'eth0', 's1')

    expect(post.mock.calls[0]).toEqual(['/scenario-cables', { scenario_id: 'lab-1', machine_id: 'm0', port: 'eth0', switch_id: 's1', vlan: 0, tagged_vlans: [] }])
    expect(network.cables.value).toHaveLength(1)
    expect(network.problem.value).toEqual({ key: 'labNetwork.problem.portTaken' })
  })

  it('moves a cable\'s end at once, and puts it back, saying why, when ocf-core refuses', async () => {
    const network = useLabNetwork('lab-1')
    const cable = { id: 'c1', scenario_id: 'lab-1', machine_id: 'm0', port: 'eth0', switch_id: 's1', vlan: 0, tagged_vlans: [] }
    network.cables.value = [cable]
    let refuse!: (err: unknown) => void
    patch.mockReturnValueOnce(new Promise((_, reject) => { refuse = reject }))

    const saved = network.plugCable('c1', { machine_id: 'm1', port: 'eth0', machine_side: 'left' })
    expect(patch).toHaveBeenCalledExactlyOnceWith('/scenario-cables/c1', { machine_id: 'm1', port: 'eth0', machine_side: 'left' })
    expect(network.cables.value[0]).toMatchObject({ machine_id: 'm1', machine_side: 'left' })
    refuse({ response: { status: 409 } })
    expect(await saved).toBe(false)
    expect(network.cables.value).toEqual([cable])
    expect(network.problem.value).toEqual({ key: 'labNetwork.problem.portTaken' })

    patch.mockRejectedValueOnce({ response: { status: 400 } })
    await network.plugCable('c1', { machine_id: 'm1', port: 'eth9', machine_side: 'left' })
    expect(network.problem.value).toEqual({ key: 'labNetwork.problem.noSuchPort' })
  })

  it('saves where a node was dropped', async () => {
    const network = useLabNetwork('lab-1')
    network.machines.value = [machine]
    patch.mockResolvedValueOnce({ status: 204 })

    await network.moveNode('machine', 'm0', { x: 120, y: 80 })

    expect(patch).toHaveBeenCalledWith('/scenario-machines/m0', { x: 120, y: 80 })
    expect(network.machines.value[0]).toMatchObject({ x: 120, y: 80 })
  })
  it('turns the default main machine into the first machine added, and adds the rest', async () => {
    const network = useLabNetwork('lab-1')
    network.machines.value = [{ ...machine, name: 'main' }]
    patch.mockResolvedValueOnce({ status: 204 })
    post.mockResolvedValueOnce({ data: { ...machine, id: 'm1', name: 'poste-2', order: 1, x: 260, y: 40 } })

    const added = await network.addMachines('t2', ['poste-1', 'poste-2'], { replaceMain: true })

    expect(added).toBe(2)
    expect(patch).toHaveBeenCalledWith('/scenario-machines/m0', { name: 'poste-1', machine_template_id: 't2' })
    expect(post).toHaveBeenCalledTimes(1)
    expect(post.mock.calls[0][1]).toMatchObject({ name: 'poste-2', order: 1 })
    expect(network.machines.value.map(m => m.name)).toEqual(['poste-1', 'poste-2'])
  })
})
