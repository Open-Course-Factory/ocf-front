/**
 * How far each learner of a class got on each of its learning paths, the
 * learners furthest behind first.
 */
import { describe, it, expect } from 'vitest'
import { pathCompletion } from '../../src/utils/pathCompletion'
import type { LearnerLiveProgress } from '../../src/services/domain/scenario/teacherService'

const entry = (scenario: string, status: string, path?: [string, number]) => ({
  assignment_id: `a-${scenario}`, scenario_id: scenario, scenario_title: scenario, status,
  ...(path && { learning_path_id: `p-${path[0]}`, learning_path_title: path[0], path_position: path[1], path_lab_count: 3 })
})
const learner = (name: string, assignments: object[]) => ({ user_id: name, user_name: name, connected: false, assignments }) as unknown as LearnerLiveProgress

describe('pathCompletion', () => {
  it('counts each learner\'s labs completed on each path, out of the path\'s labs, the fewest first', () => {
    const paths = pathCompletion([
      learner('Lou', [entry('a', 'completed', ['Linux', 1]), entry('b', 'completed', ['Linux', 2]), entry('solo', 'completed')]),
      learner('Alex', [entry('a', 'in_progress', ['Linux', 1]), entry('b', 'not_started', ['Linux', 2])]),
      learner('Sam', [entry('a', 'completed', ['Linux', 1]), entry('b', 'not_started', ['Linux', 2])])
    ])

    expect(paths).toEqual([{ id: 'p-Linux', title: 'Linux', labCount: 3, learners: [
      { id: 'Alex', name: 'Alex', done: 0, next: 'a' }, { id: 'Sam', name: 'Sam', done: 1, next: 'b' }, { id: 'Lou', name: 'Lou', done: 2, next: '' }
    ] }])
  })

  it('takes the next lab in the path\'s order, whatever order the labs come in', () => {
    const [path] = pathCompletion([learner('Lou', [entry('c', 'not_started', ['Linux', 3]), entry('b', 'not_started', ['Linux', 2]), entry('a', 'completed', ['Linux', 1])])])
    expect(path.learners[0].next).toBe('b')
  })

  it('leaves out a lab its path no longer holds', () => {
    const [path] = pathCompletion([learner('Lou', [entry('a', 'completed', ['Linux', 1]), entry('gone', 'completed', ['Linux', 0])])])
    expect(path.learners[0].done).toBe(1)
  })

  it('has nothing to show for a class without paths or learners', () => {
    expect(pathCompletion([])).toEqual([])
    expect(pathCompletion([learner('Lou', [entry('solo', 'completed')])])).toEqual([])
  })
})
