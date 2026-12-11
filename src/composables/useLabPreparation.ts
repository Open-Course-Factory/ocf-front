/**
 * What the preparation screen shows, ticking every second: of a launch being
 * asked (the launcher), then of its run (the run page), as one wait.
 */
import { computed, onScopeDispose, ref, watch, type Ref } from 'vue'
import { pageBoot } from '../services/domain/terminal/labinuxPageBoot'
import { preparationParts, type LabPreparation, type LabPreparationPart, type PreparedRun } from '../utils/labPreparation'
import type { ScenarioSessionInfo } from '../services/domain/scenario/scenarioSessionService'

interface Shown {
  labTitle: string
  estimateSeconds: number | null
  parts: LabPreparationPart[]
  /** The launch's click, or the closest start known. */
  startedAt: number
  /** The wait is over, or has failed: no clock to run. */
  over?: boolean
}

const partKey = (part: LabPreparationPart) => (part.kind === 'machine' ? `machine ${part.name}` : part.kind)

// When a line found on arrival entered its state, at the latest.
type FoundAt = (part: LabPreparationPart, startedAt: number) => number

function useClocks(shown: Ref<Shown | null>, foundAt: FoundAt): Ref<LabPreparation | null> {
  const now = ref(Date.now())
  // When each line entered its state.
  const since = new Map<string, { state: string, at: number }>()

  watch(shown, current => {
    if (!current) return since.clear()
    now.value = Date.now()
    for (const part of current.parts) {
      const known = since.get(partKey(part))
      if (known?.state === part.state) continue
      since.set(partKey(part), { state: part.state, at: known ? now.value : foundAt(part, current.startedAt) })
    }
  }, { immediate: true, flush: 'sync' })

  let clock: ReturnType<typeof setInterval> | undefined
  const stopClock = () => clearInterval(clock)
  watch(() => !!shown.value && !shown.value.over, ticking => {
    stopClock()
    if (ticking) clock = setInterval(() => { now.value = Date.now() }, 1000)
  }, { immediate: true })
  onScopeDispose(stopClock)

  const secondsSince = (at: number) => Math.max(0, Math.floor((now.value - at) / 1000))
  return computed(() => shown.value && {
    labTitle: shown.value.labTitle,
    estimateSeconds: shown.value.estimateSeconds,
    elapsedSeconds: secondsSince(shown.value.startedAt),
    parts: shown.value.parts.map(part => ({ ...part, elapsedSeconds: secondsSince(since.get(partKey(part))?.at ?? now.value) }))
  })
}

/** A launch being asked: nothing of it exists yet. */
export type AskedLaunch = Omit<Shown, 'over'>

export function useLaunchPreparation(asked: Ref<AskedLaunch | null>): Ref<LabPreparation | null> {
  return useClocks(asked, (_, startedAt) => startedAt)
}

// The states a launch is left in: a line found in another one changed since.
const LAUNCH_STATES = ['loading', 'waiting', 'starting']

/**
 * A run's preparation, null while ocf-core sends none: the run is built, or
 * only moves on to a later step. askedAt: when this browser asked its launch,
 * which the clock goes on from.
 */
export function useLabPreparation(run: Ref<ScenarioSessionInfo | null>, askedAt = Infinity): Ref<LabPreparation | null> {
  const prepared = computed(() => (run.value?.preparation ? run.value as PreparedRun : null))

  // ocf-core counts from the machines' creation, after the click, and rounds
  // down: the earliest start seen is the closest, and the clock never goes back.
  const startedAt = ref(askedAt)
  watch(prepared, read => {
    if (read) startedAt.value = Math.min(startedAt.value, Date.now() - (read.preparation.elapsed_seconds ?? 0) * 1000)
  }, { immediate: true, flush: 'sync' })

  const shown = computed(() => prepared.value && {
    labTitle: prepared.value.scenario_text?.title ?? '',
    estimateSeconds: prepared.value.preparation.usual_seconds ?? null,
    parts: preparationParts(prepared.value, pageBoot),
    startedAt: startedAt.value,
    over: prepared.value.status !== 'provisioning'
  })
  return useClocks(shown, (part, started) => (askedAt < Infinity && !LAUNCH_STATES.includes(part.state) ? Date.now() : started))
}
