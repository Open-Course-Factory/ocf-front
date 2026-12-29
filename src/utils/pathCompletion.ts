/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * How far each learner of a class got on each of its learning paths, from the
 * class's live progress (GET /teacher/groups/:id/live-progress), whose
 * "completed" is ocf-core's own reading of the runs. Furthest behind first:
 * whom the trainer helps first.
 */
import type { LearnerLiveProgress } from '../services/domain/scenario/teacherService'

export interface PathCompletion {
  id: string
  title: string
  /** The labs on the path: "X sur N". */
  labCount: number
  learners: { id: string, name: string, done: number }[]
}

export function pathCompletion(learners: LearnerLiveProgress[]): PathCompletion[] {
  const paths = new Map<string, PathCompletion>()
  for (const learner of learners) {
    for (const lab of learner.assignments) {
      // A lab the path no longer holds (place 0) is not one of its N.
      if (!lab.learning_path_id || !lab.path_position) continue
      const path = paths.get(lab.learning_path_id) ?? { id: lab.learning_path_id, title: lab.learning_path_title ?? '', labCount: lab.path_lab_count ?? 0, learners: [] }
      paths.set(path.id, path)
      let row = path.learners.find(entry => entry.id === learner.user_id)
      if (!row) {
        row = { id: learner.user_id, name: learner.user_name || learner.user_email || learner.user_id, done: 0 }
        path.learners.push(row)
      }
      if (lab.status === 'completed') row.done++
    }
  }
  const sorted = [...paths.values()].sort((a, b) => a.title.localeCompare(b.title))
  for (const path of sorted) path.learners.sort((a, b) => a.done - b.done || a.name.localeCompare(b.name))
  return sorted
}
