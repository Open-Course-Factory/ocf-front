/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Where a learner stands on a learning path. ocf-core stores no progress: it
 * reads it from the runs, and so does this. Which labs a path keeps closed is
 * ocf-core's alone (path_lock on each lab offered, as the launch reads it).
 */
import type { MyScenarioSession } from '../services/domain/scenario'

export interface PathLab {
  id: string
  completed: boolean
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

/** The labs of a path in order, and how many the learner completed. */
export function pathProgress(path: { scenario_ids: string[] | null }, completed: Set<string>): PathProgress {
  const labs = (path.scenario_ids ?? []).map(id => ({ id, completed: completed.has(id) }))
  return { labs, done: labs.filter(lab => lab.completed).length, total: labs.length }
}
