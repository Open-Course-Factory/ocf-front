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

/** One challenge's sending, as GET /challenge-mailings returns it: counts, no address. */
export interface ChallengeMailing {
  id: string
  number: number
  started_at: string
  last_sent_at: string
  recipients: number
  failed: number
}

/**
 * A coming challenge's e-mail: as it opens (the job ticks every minute),
 * within the job's interval after it opens, or none (a higher number replaces
 * it, or the links are off). A challenge out: sent, leaving, or never sent.
 */
export type MailPlan =
  | { kind: 'atOpening' }
  | { kind: 'window'; from: number; to: number }
  | { kind: 'none' }
  | { kind: 'blocked' }
  | { kind: 'sent'; mailing: ChallengeMailing }
  | { kind: 'sending' }
  | { kind: 'notSent' }

export interface ScheduleRow {
  challenge: ScheduledChallenge
  mail: MailPlan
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
  /** How often ocf-core's mail job runs (GET /challenges/mailing-status). */
  intervalMinutes: number
  /** False: ocf-core sends no challenge e-mail at all. */
  linksEnabled: boolean
}

const opensAt = (c: ScheduledChallenge) => Date.parse(c.publish_at)
const MINUTE = 60_000

/**
 * ocf-core mails only its newest published challenge, the highest number out
 * (newestPublishedChallenge in challengeSubscribers.go). A challenge gets no
 * e-mail when a higher-numbered one is out by the job's first run after it opens.
 */
function isReplacedBeforeItsMail(c: ScheduledChallenge, all: ScheduledChallenge[], intervalMinutes: number): boolean {
  const firstRun = opensAt(c) + intervalMinutes * MINUTE
  return all.some(other => other.number > c.number && opensAt(other) < firstRun)
}

function upcomingMail(c: ScheduledChallenge, all: ScheduledChallenge[], options: ScheduleOptions): MailPlan {
  if (!options.linksEnabled) return { kind: 'blocked' }
  if (isReplacedBeforeItsMail(c, all, options.intervalMinutes)) return { kind: 'none' }
  if (options.intervalMinutes <= 1) return { kind: 'atOpening' }
  return { kind: 'window', from: opensAt(c), to: opensAt(c) + options.intervalMinutes * MINUTE }
}

// ocf-core writes a sending's row after its first run, which can take a while
// on a long list: until then, the newest challenge's e-mail reads as leaving.
const SENDING_GRACE_MINUTES = 60

const pastMail = (mailing: ChallengeMailing | undefined): MailPlan =>
  mailing ? { kind: 'sent', mailing } : { kind: 'notSent' }

function currentMail(c: ScheduledChallenge, mailing: ChallengeMailing | undefined, options: ScheduleOptions): MailPlan {
  const grace = Math.max(options.intervalMinutes, SENDING_GRACE_MINUTES) * MINUTE
  if (!mailing && options.linksEnabled && options.now < opensAt(c) + grace) return { kind: 'sending' }
  return pastMail(mailing)
}

export function challengeSchedule(challenges: ScheduledChallenge[], mailings: ChallengeMailing[], options: ScheduleOptions): ChallengeSchedule {
  const byOpening = [...challenges].sort((a, b) => opensAt(a) - opensAt(b))
  const upcoming = byOpening.filter(c => opensAt(c) > options.now)
  const out = byOpening.filter(c => opensAt(c) <= options.now)
  // ocf-core's newest published challenge is the highest number out (newestPublishedChallenge).
  const mailingOf = (c: ScheduledChallenge) => mailings.find(m => m.number === c.number)
  const newest = out.reduce<ScheduledChallenge | null>((best, c) => (!best || c.number > best.number ? c : best), null)
  return {
    upcoming: upcoming.map(challenge => ({ challenge, mail: upcomingMail(challenge, challenges, options) })),
    current: newest ? { challenge: newest, mail: currentMail(newest, mailingOf(newest), options) } : null,
    past: out.filter(c => c !== newest).reverse()
      .map(challenge => ({ challenge, mail: pastMail(mailingOf(challenge)) }))
  }
}
