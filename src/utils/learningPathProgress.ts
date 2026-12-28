/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Where a learner stands on a learning path. ocf-core stores no progress: it
 * reads it from the runs, and so does this.
 */
import type { MyScenarioSession } from '../services/domain/scenario'

export interface PathLab {
  id: string
  completed: boolean
  /** The lab to complete first, null when nothing keeps this one closed. */
  lockedBehind: string | null
}

export interface PathProgress {
  labs: PathLab[]
  done: number
  total: number
}

/** The labs the learner completed: models.CompletedRuns in ocf-core, a completed run that is not a preview. */
export function completedLabIds(runs: MyScenarioSession[]): Set<string> {
  return new Set(runs.filter(run => run.status === 'completed' && !run.is_preview).map(run => run.scenario_id))
}

/**
 * The labs of a path in order. A locked path the learner follows keeps a lab
 * closed while the lab just before it is not completed: scenarioHooks.PathLockOf
 * in ocf-core, which refuses the launch by the same rule.
 */
export function pathProgress(path: { scenario_ids: string[] | null, locked_order: boolean }, completed: Set<string>, followed: boolean): PathProgress {
  const locks = followed && path.locked_order
  const ids = path.scenario_ids ?? []
  const labs = ids.map((id, rank) => {
    const previous = ids[rank - 1]
    return { id, completed: completed.has(id), lockedBehind: locks && previous && !completed.has(previous) ? previous : null }
  })
  return { labs, done: labs.filter(lab => lab.completed).length, total: labs.length }
}
