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
  /** Whether the theme picture is uploaded; unknown while ocf-core does not say. */
  has_card_background?: boolean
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

/** What is not ready in a coming challenge; none means it is. */
export type ReadinessWarning =
  | { kind: 'noCardPicture' }
  | { kind: 'noExpertLevel' }
  | { kind: 'noEnglish' }
  | { kind: 'otherSlot' }
  | { kind: 'notAWeekLater'; days: number }
  | { kind: 'weekWithoutChallenge' }
  | { kind: 'noMail' }

export interface ScheduleRow {
  challenge: ScheduledChallenge
  mail: MailPlan
  /** Coming challenges only. */
  warnings: ReadinessWarning[]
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

// ocf-core reads the nil id as "no expert level" (stores/challenges.ts sends it).
const NO_EXPERT_LAB = '00000000-0000-0000-0000-000000000000'
const DAY = 24 * 60 * MINUTE

/** Days between two dates on the local calendar: a week stays 7 across a change of daylight saving time. */
function calendarDays(from: Date, to: Date): number {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.round((day(to) - day(from)) / DAY)
}

const sameSlot = (a: Date, b: Date) =>
  a.getDay() === b.getDay() && a.getHours() === b.getHours() && a.getMinutes() === b.getMinutes()

/** How a coming challenge sits after the one before it: same day and hour, a week later. */
function cadenceWarnings(c: ScheduledChallenge, previous: ScheduledChallenge | undefined): ReadinessWarning[] {
  if (!previous) return []
  const opens = new Date(opensAt(c))
  const before = new Date(opensAt(previous))
  const warnings: ReadinessWarning[] = sameSlot(opens, before) ? [] : [{ kind: 'otherSlot' }]
  const days = calendarDays(before, opens)
  if (days >= 14) warnings.push({ kind: 'weekWithoutChallenge' })
  else if (days !== 7) warnings.push({ kind: 'notAWeekLater', days })
  return warnings
}

export const hasExpertLevel = (c: Pick<ScheduledChallenge, 'expert_scenario_id'>) => !!c.expert_scenario_id && c.expert_scenario_id !== NO_EXPERT_LAB

function readinessWarnings(c: ScheduledChallenge, byOpening: ScheduledChallenge[], mail: MailPlan): ReadinessWarning[] {
  // The one before opens strictly earlier: a twin opening together is the noMail warning's case.
  const previous = byOpening.filter(other => opensAt(other) < opensAt(c)).pop()
  const warnings: ReadinessWarning[] = []
  if (c.has_card_background === false) warnings.push({ kind: 'noCardPicture' })
  if (!hasExpertLevel(c)) warnings.push({ kind: 'noExpertLevel' })
  if (!c.title_en?.trim() || !c.hook_en?.trim()) warnings.push({ kind: 'noEnglish' })
  warnings.push(...cadenceWarnings(c, previous))
  if (mail.kind === 'none') warnings.push({ kind: 'noMail' })
  return warnings
}

// ocf-core writes a sending's row once an address is mailed, or given up on:
// a failing address is tried WeeklyMailMaxAttempts (3) times, WeeklyMailRetryDelay
// (10 min) apart, so the row can come 2 x 10 minutes after the opening, plus
// the job's tick. Until then, the newest challenge's e-mail reads as leaving.
const MAIL_RETRIES = 2
const MAIL_RETRY_DELAY_MINUTES = 10
const SENDING_WINDOW_MINUTES = MAIL_RETRIES * MAIL_RETRY_DELAY_MINUTES + 1

const pastMail = (mailing: ChallengeMailing | undefined): MailPlan =>
  mailing ? { kind: 'sent', mailing } : { kind: 'notSent' }

function currentMail(c: ScheduledChallenge, mailing: ChallengeMailing | undefined, options: ScheduleOptions): MailPlan {
  if (!mailing && options.linksEnabled && options.now < opensAt(c) + SENDING_WINDOW_MINUTES * MINUTE) return { kind: 'sending' }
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
    upcoming: upcoming.map(challenge => {
      const mail = upcomingMail(challenge, challenges, options)
      return { challenge, mail, warnings: readinessWarnings(challenge, byOpening, mail) }
    }),
    current: newest ? { challenge: newest, mail: currentMail(newest, mailingOf(newest), options), warnings: [] } : null,
    past: out.filter(c => c !== newest).reverse()
      .map(challenge => ({ challenge, mail: pastMail(mailingOf(challenge)), warnings: [] }))
  }
}
