/**
 * The challenges' schedule, as the admin page shows it: what is coming, the
 * challenge of the week, the past ones, when each one's e-mail leaves and
 * what is not ready yet. Dates are judged on Paris's calendar.
 */
process.env.TZ = 'Europe/Paris'

import { describe, it, expect } from 'vitest'
import { challengeSchedule, type ScheduledChallenge } from '../../src/services/domain/challenges/challengeSchedule'

const NOW = new Date('2026-12-08T12:00:00+01:00').getTime()

function challenge(number: number, publishAt: string, more: Partial<ScheduledChallenge> = {}): ScheduledChallenge {
  return {
    id: `c-${number}`, number, publish_at: new Date(publishAt).toISOString(),
    title_fr: `Défi ${number}`, title_en: `Challenge ${number}`, hook_fr: 'Accroche', hook_en: 'Hook',
    expert_scenario_id: `sc-${number}`, ...more
  }
}

const options = { now: NOW, intervalMinutes: 1, linksEnabled: true }

describe('challengeSchedule — sections', () => {
  it('puts the coming challenges soonest first, the newest published one apart, and the past ones newest first', () => {
    const schedule = challengeSchedule([
      challenge(1, '2026-11-24T09:00:00+01:00'),
      challenge(4, '2026-12-22T09:00:00+01:00'),
      challenge(2, '2026-12-01T09:00:00+01:00'),
      challenge(3, '2026-12-15T09:00:00+01:00'),
      challenge(5, '2026-12-08T09:00:00+01:00')
    ], [], options)

    expect(schedule.upcoming.map(r => r.challenge.number)).toEqual([3, 4])
    expect(schedule.current?.challenge.number).toBe(5)
    expect(schedule.past.map(r => r.challenge.number)).toEqual([2, 1])
  })

  it('has no challenge of the week before the first one is out', () => {
    const schedule = challengeSchedule([challenge(1, '2026-12-15T09:00:00+01:00')], [], options)
    expect(schedule.current).toBeNull()
    expect(schedule.past).toEqual([])
  })
})
