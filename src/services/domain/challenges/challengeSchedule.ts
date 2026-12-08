/**
 * The challenges' schedule for the admin hub: what is coming, the challenge of
 * the week, the past ones. Every rule the page shows lives here, not in templates.
 */

/** A challenge as the admin list (GET /challenges) returns it. */
export interface ScheduledChallenge {
  id: string
  number: number
  publish_at: string
  title_fr: string
  title_en: string
  hook_fr: string
  hook_en: string
  scenario_id?: string
  expert_scenario_id?: string | null
}

export interface ScheduleRow {
  challenge: ScheduledChallenge
}

export interface ChallengeSchedule {
  /** Not out yet, soonest first. */
  upcoming: ScheduleRow[]
  /** The challenge of the week: the newest one out. */
  current: ScheduleRow | null
  /** The others already out, newest first. */
  past: ScheduleRow[]
}

export interface ScheduleOptions {
  now: number
}

const opensAt = (c: ScheduledChallenge) => Date.parse(c.publish_at)

export function challengeSchedule(challenges: ScheduledChallenge[], _mailings: unknown[], options: ScheduleOptions): ChallengeSchedule {
  const byOpening = [...challenges].sort((a, b) => opensAt(a) - opensAt(b))
  const upcoming = byOpening.filter(c => opensAt(c) > options.now)
  const out = byOpening.filter(c => opensAt(c) <= options.now)
  // ocf-core's newest published challenge is the highest number out (newestPublishedChallenge).
  const newest = out.reduce<ScheduledChallenge | null>((best, c) => (!best || c.number > best.number ? c : best), null)
  return {
    upcoming: upcoming.map(challenge => ({ challenge })),
    current: newest ? { challenge: newest } : null,
    past: out.filter(c => c !== newest).reverse().map(challenge => ({ challenge }))
  }
}
