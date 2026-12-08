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

describe('challengeSchedule — when the e-mail leaves', () => {
  const next = challenge(6, '2026-12-15T09:00:00+01:00')

  it('sends a coming challenge\'s e-mail as it opens when the job ticks every minute', () => {
    expect(challengeSchedule([next], [], options).upcoming[0].mail).toEqual({ kind: 'atOpening' })
  })

  it('sends it within the job\'s interval after the opening otherwise', () => {
    const mail = challengeSchedule([next], [], { ...options, intervalMinutes: 60 }).upcoming[0].mail
    expect(mail).toEqual({ kind: 'window', from: Date.parse(next.publish_at), to: Date.parse(next.publish_at) + 3600_000 })
  })

  it('sends none for a challenge a higher-numbered one replaces before the job runs', () => {
    const twin = challenge(7, '2026-12-15T09:00:00+01:00')
    const [first, second] = challengeSchedule([next, twin], [], options).upcoming
    expect(first.mail).toEqual({ kind: 'none' })
    expect(second.mail).toEqual({ kind: 'atOpening' })
  })

  it('sends none while the e-mail links are off', () => {
    expect(challengeSchedule([next], [], { ...options, linksEnabled: false }).upcoming[0].mail).toEqual({ kind: 'blocked' })
  })
})

describe('challengeSchedule — the e-mails already sent', () => {
  const mailing = { id: 'm-5', number: 5, started_at: '2026-12-08T09:00:30+01:00', last_sent_at: '2026-12-08T09:02:00+01:00', recipients: 40, failed: 1 }

  it('gives the sending of a challenge that has one', () => {
    const schedule = challengeSchedule([challenge(5, '2026-12-08T09:00:00+01:00')], [mailing], options)
    expect(schedule.current?.mail).toEqual({ kind: 'sent', mailing })
  })

  it('says the e-mail is leaving during the hour after the opening', () => {
    const schedule = challengeSchedule([challenge(5, '2026-12-08T11:30:00+01:00')], [], options)
    expect(schedule.current?.mail).toEqual({ kind: 'sending' })
  })

  it('says no e-mail left once that hour is over, or for a past challenge without one', () => {
    const schedule = challengeSchedule([challenge(4, '2026-12-01T09:00:00+01:00'), challenge(5, '2026-12-08T09:00:00+01:00')], [], options)
    expect(schedule.current?.mail).toEqual({ kind: 'notSent' })
    expect(schedule.past[0].mail).toEqual({ kind: 'notSent' })
  })
})
