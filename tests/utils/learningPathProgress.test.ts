/**
 * Where a learner stands on a learning path, read from their runs as ocf-core
 * reads it: which labs they completed, and which ones a locked path keeps
 * closed until they complete the lab before.
 */
import { describe, it, expect } from 'vitest'
import { completedLabIds, pathProgress } from '../../src/utils/learningPathProgress'
import type { MyScenarioSession } from '../../src/services/domain/scenario'

const run = (scenario_id: string, status: string, is_preview = false) =>
  ({ id: `${scenario_id}-${status}`, scenario_id, scenario_title: scenario_id, status, is_preview, started_at: '' }) as MyScenarioSession

describe('completedLabIds', () => {
  it('counts a lab completed by a completed run that is not a preview', () => {
    const ids = completedLabIds([run('a', 'completed'), run('b', 'active'), run('c', 'completed', true), run('d', 'abandoned')])
    expect([...ids]).toEqual(['a'])
  })
})

describe('pathProgress', () => {
  it('counts the labs completed on the path', () => {
    const progress = pathProgress({ scenario_ids: ['a', 'b', 'c', 'd'] }, new Set(['a', 'c', 'elsewhere']))
    expect(progress.done).toBe(2)
    expect(progress.total).toBe(4)
    expect(progress.labs.map(lab => lab.completed)).toEqual([true, false, true, false])
  })

  it('reads null, as ocf-core sends it, as no lab', () => {
    expect(pathProgress({ scenario_ids: null }, new Set())).toEqual({ labs: [], done: 0, total: 0 })
  })
})
