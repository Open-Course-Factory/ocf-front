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
  const path = { scenario_ids: ['a', 'b', 'c', 'd'], locked_order: true }

  it('counts the labs completed on the path', () => {
    const progress = pathProgress(path, new Set(['a', 'c', 'elsewhere']), false)
    expect(progress.done).toBe(2)
    expect(progress.total).toBe(4)
    expect(progress.labs.map(lab => lab.completed)).toEqual([true, false, true, false])
  })

  it('locks nothing on a path the learner does not follow', () => {
    const progress = pathProgress(path, new Set(), false)
    expect(progress.labs.every(lab => lab.lockedBehind === null)).toBe(true)
  })

  it('locks nothing on a followed path whose order is free', () => {
    const progress = pathProgress({ ...path, locked_order: false }, new Set(), true)
    expect(progress.labs.every(lab => lab.lockedBehind === null)).toBe(true)
  })

  it('keeps a lab of a followed locked path closed until the lab just before it is completed', () => {
    const progress = pathProgress(path, new Set(['a', 'c']), true)
    expect(progress.labs.map(lab => lab.lockedBehind)).toEqual([null, null, 'b', null])
  })
})

describe('pathProgress on a path without labs', () => {
  it('reads null, as ocf-core sends it, as no lab', () => {
    expect(pathProgress({ scenario_ids: null, locked_order: true }, new Set(), true)).toEqual({ labs: [], done: 0, total: 0 })
  })
})
