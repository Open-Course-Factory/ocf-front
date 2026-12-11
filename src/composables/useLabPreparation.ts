/**
 * What the preparation screen shows of a run, ticking every second: the
 * run's info is read every other second at best. Null while ocf-core sends
 * no preparation: the run is built, or only moves on to a later step.
 */
import { computed, onScopeDispose, ref, watch, type Ref } from 'vue'
import { pageBoot } from '../services/domain/terminal/labinuxPageBoot'
import { preparationParts, type LabPreparation, type LabPreparationPart, type PreparedRun } from '../utils/labPreparation'
import type { ScenarioSessionInfo } from '../services/domain/scenario/scenarioSessionService'

const partKey = (part: LabPreparationPart) => (part.kind === 'machine' ? `machine ${part.name}` : part.kind)

export function useLabPreparation(run: Ref<ScenarioSessionInfo | null>): Ref<LabPreparation | null> {
  const now = ref(Date.now())
  const startedAt = ref(Infinity)
  // When each line entered its state.
  const since = new Map<string, { state: string, at: number }>()

  const prepared = computed(() => (run.value?.preparation ? run.value as PreparedRun : null))
  const parts = computed(() => (prepared.value ? preparationParts(prepared.value, pageBoot) : []))

  watch(prepared, read => {
    if (!read) return
    now.value = Date.now()
    // ocf-core rounds down: the earliest start seen is the closest, and the clock never goes back.
    startedAt.value = Math.min(startedAt.value, now.value - read.preparation.elapsed_seconds * 1000)
  }, { immediate: true, flush: 'sync' })

  watch(parts, lines => {
    for (const part of lines) {
      const known = since.get(partKey(part))
      if (known?.state === part.state) continue
      // The state found first began before this page looked: the launch is the best it knows.
      since.set(partKey(part), { state: part.state, at: known ? Date.now() : startedAt.value })
    }
  }, { immediate: true, flush: 'sync' })

  let clock: ReturnType<typeof setInterval> | undefined
  const stopClock = () => clearInterval(clock)
  watch(() => prepared.value?.status === 'provisioning', ticking => {
    stopClock()
    if (ticking) clock = setInterval(() => { now.value = Date.now() }, 1000)
  }, { immediate: true })
  onScopeDispose(stopClock)

  const secondsSince = (at: number) => Math.max(0, Math.floor((now.value - at) / 1000))
  return computed(() => prepared.value && {
    labTitle: prepared.value.scenario_text?.title ?? '',
    elapsedSeconds: secondsSince(startedAt.value),
    estimateSeconds: prepared.value.preparation.usual_seconds ?? null,
    parts: parts.value.map(part => ({ ...part, elapsedSeconds: secondsSince(since.get(partKey(part))?.at ?? now.value) }))
  })
}
