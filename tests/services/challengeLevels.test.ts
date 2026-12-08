/**
 * A challenge comes in one or two levels, discovery and expert, each its own
 * lab: the start asks ocf-core for the level the visitor chose.
 */
import { describe, it, expect, vi } from 'vitest'

const post = vi.hoisted(() => vi.fn(async () => ({ data: { session_id: 's', token: 't', expires_at: '' } })))
vi.mock('axios', () => ({ default: { post } }))

import { publicChallengeService, challengeLevel } from '../../src/services/domain/challenges/publicChallengeService'

describe('challenge levels', () => {
  it('starts the level the visitor chose', async () => {
    await publicChallengeService.start(4, 'desktop', 'fr', 'expert')
    expect(post).toHaveBeenCalledWith('/public/challenges/4/start', { device: 'desktop', locale: 'fr', level: 'expert' })
  })

  it('falls back to discovery when the challenge has no expert level', () => {
    const oneLevel = { step_count: 3, estimated_minutes: 10 }
    expect(challengeLevel(oneLevel, 'expert')).toEqual({ level: 'discovery', step_count: 3, estimated_minutes: 10 })
    const twoLevels = { ...oneLevel, levels: [{ level: 'discovery' as const, step_count: 3, estimated_minutes: 10 }, { level: 'expert' as const, step_count: 4, estimated_minutes: 20 }] }
    expect(challengeLevel(twoLevels, 'expert').step_count).toBe(4)
  })
})
