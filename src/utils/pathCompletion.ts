/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * How far each learner of a class got on each of its learning paths, from the
 * class's live progress (GET /teacher/groups/:id/live-progress), whose
 * "completed" is ocf-core's own reading of the runs. Furthest behind first:
 * whom the trainer helps first. The next lab is completion only, in the
 * path's order: whether a lock holds it is ocf-core's to say.
 */
import { isOnPath } from '../composables/useAssignmentPaths'
import type { LearnerAssignmentProgress, LearnerLiveProgress } from '../services/domain/scenario/teacherService'

export interface PathCompletion {
  id: string
  title: string
  /** The labs on the path: "X sur N". */
  labCount: number
  /** next: the first lab of the path, in order, the learner has not completed; '' once all are. */
  learners: { id: string, name: string, done: number, next: string }[]
}

export function pathCompletion(learners: LearnerLiveProgress[]): PathCompletion[] {
  const paths = new Map<string, PathCompletion>()
  for (const learner of learners) {
    const byPath = new Map<string, LearnerAssignmentProgress[]>()
    // A lab the path no longer holds is not one of its N.
    for (const lab of learner.assignments.filter(isOnPath)) {
      byPath.set(lab.learning_path_id!, [...(byPath.get(lab.learning_path_id!) ?? []), lab])
    }
    for (const [id, labs] of byPath) {
      const path = paths.get(id) ?? { id, title: labs[0].learning_path_title ?? '', labCount: labs[0].path_lab_count ?? 0, learners: [] }
      paths.set(id, path)
      const inOrder = [...labs].sort((a, b) => a.path_position! - b.path_position!)
      path.learners.push({
        id: learner.user_id,
        name: learner.user_name || learner.user_email || learner.user_id,
        done: labs.filter(lab => lab.status === 'completed').length,
        next: inOrder.find(lab => lab.status !== 'completed')?.scenario_title ?? ''
      })
    }
  }
  const sorted = [...paths.values()].sort((a, b) => a.title.localeCompare(b.title))
  for (const path of sorted) path.learners.sort((a, b) => a.done - b.done || a.name.localeCompare(b.name))
  return sorted
}
