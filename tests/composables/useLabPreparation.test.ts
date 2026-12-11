/**
 * The preparation as it ticks: ocf-core is read every 2 s, the clocks run
 * every second in between, and a line is timed from when its state changed.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { effectScope, shallowRef } from 'vue'
import { useLabPreparation, useLaunchPreparation, type AskedLaunch } from '../../src/composables/useLabPreparation'
import type { ScenarioSessionInfo } from '../../src/services/domain/scenario/scenarioSessionService'

const read = (elapsed: number, state?: string, over: object = {}) => ({
  id: 'r', status: 'provisioning', hostname: 'debian', scenario_text: { title: 'Mon lab' },
  preparation: { elapsed_seconds: elapsed, usual_seconds: 40, machines: [{ terminal_session_id: 't', state }] },
  ...over
}) as unknown as ScenarioSessionInfo

describe('useLabPreparation', () => {
  const run = shallowRef<ScenarioSessionInfo | null>(null)
  let scope: ReturnType<typeof effectScope>
  let preparation: ReturnType<typeof useLabPreparation>
  beforeEach(() => {
    vi.useFakeTimers()
    run.value = null
    scope = effectScope()
    preparation = scope.run(() => useLabPreparation(run))!
  })
  afterEach(() => {
    scope.stop()
    vi.useRealTimers()
  })

  it('is nothing while ocf-core sends no preparation', () => {
    expect(preparation.value).toBeNull()
    run.value = { id: 'r', status: 'provisioning', provisioning_phase: 'step_setup' } as ScenarioSessionInfo
    expect(preparation.value).toBeNull()
  })

  it('carries the lab\'s title and usual time, and no time for a lab without history', () => {
    run.value = read(5)
    expect(preparation.value).toMatchObject({ labTitle: 'Mon lab', estimateSeconds: 40, elapsedSeconds: 5 })
    run.value = read(5, undefined, { preparation: { elapsed_seconds: 5, machines: [] } })
    expect(preparation.value!.estimateSeconds).toBeNull()
  })

  it('ticks between two reads, and never goes back when a read is rounded down', async () => {
    run.value = read(5)
    await vi.advanceTimersByTimeAsync(2000)
    expect(preparation.value!.elapsedSeconds).toBe(7)
    run.value = read(6)
    expect(preparation.value!.elapsedSeconds).toBe(7)
  })

  it('times a line from its state\'s change, or from the launch for the state found first', async () => {
    run.value = read(3)
    await vi.advanceTimersByTimeAsync(1000)
    expect(preparation.value!.parts[0]).toMatchObject({ state: 'starting', elapsedSeconds: 4 })
    run.value = read(4, 'setup')
    expect(preparation.value!.parts[0]).toMatchObject({ state: 'setup', elapsedSeconds: 0 })
    await vi.advanceTimersByTimeAsync(2000)
    run.value = read(6, 'setup')
    expect(preparation.value!.parts[0]).toMatchObject({ state: 'setup', elapsedSeconds: 2 })
  })

  it('stops its clock once the launch failed, and when the page goes', async () => {
    run.value = read(5)
    await vi.advanceTimersByTimeAsync(0)
    expect(vi.getTimerCount()).toBe(1)
    run.value = read(6, 'failed', { status: 'setup_failed' })
    await vi.advanceTimersByTimeAsync(0)
    expect(vi.getTimerCount()).toBe(0)
    run.value = read(1)
    await vi.advanceTimersByTimeAsync(0)
    scope.stop()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reads a run in its first second, whose elapsed time ocf-core leaves out', () => {
    run.value = read(0, undefined, { preparation: { machines: [{ terminal_session_id: 't' }] } })
    expect(preparation.value!.elapsedSeconds).toBe(0)
  })

  it('goes on from the launcher\'s clock, and times a setup found on arrival from there', async () => {
    const clicked = Date.now() - 25_000
    const arrived = scope.run(() => useLabPreparation(run, clicked))!
    run.value = read(22)
    expect(arrived.value!.elapsedSeconds).toBe(25)
    expect(arrived.value!.parts[0]).toMatchObject({ state: 'starting', elapsedSeconds: 25 })

    const later = scope.run(() => useLabPreparation(shallowRef(read(22, 'setup')), clicked))!
    expect(later.value!.parts[0]).toMatchObject({ state: 'setup', elapsedSeconds: 0 })
  })
})

describe('useLaunchPreparation', () => {
  it('counts from the click while the launch is asked', async () => {
    vi.useFakeTimers()
    const scope = effectScope()
    const asked = shallowRef<AskedLaunch | null>(null)
    const preparation = scope.run(() => useLaunchPreparation(asked))!
    expect(preparation.value).toBeNull()
    asked.value = { labTitle: 'Mon lab', estimateSeconds: 40, parts: [{ kind: 'machine', name: 'poste', state: 'starting' }], startedAt: Date.now() }
    await vi.advanceTimersByTimeAsync(3000)
    expect(preparation.value).toEqual({ labTitle: 'Mon lab', estimateSeconds: 40, elapsedSeconds: 3, parts: [{ kind: 'machine', name: 'poste', state: 'starting', elapsedSeconds: 3 }] })
    asked.value = null
    await vi.advanceTimersByTimeAsync(0)
    expect(preparation.value).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    scope.stop()
    vi.useRealTimers()
  })
})
