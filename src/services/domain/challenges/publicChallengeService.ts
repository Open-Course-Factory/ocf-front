/**
 * ocf-core's public challenges (/public/..., no account): the weekly labs a
 * visitor plays in their browser at /challenges/N.
 */
import axios from 'axios'
import { COMPANY } from '../../../config/company'
import type { DeviceClass } from '../terminal/localMachineFit'

/** Where every trainer call to action leads: what trainers can build, which goes far beyond a challenge. */
export const TRAINER_CTA_URL = `${COMPANY.website}/produit`

/** The training organisations' card on that page, which leads them to a talk. */
export const ORGANISATION_CTA_URL = `${COMPANY.website}/produit#organismes`

/**
 * The Trainer plan's prices in cents, VAT included, as the website's pricing
 * page (/tarifs) gives them: change both together.
 */
export const TRAINER_OFFER = { monthly: 1990, seatPerLearnerDay: 125 }

/**
 * The link a guest shares: the marketing site sends it on to the app. With
 * the run's signed result (result_share), its link preview shows that result.
 * From an English page it carries lang=en, so the preview and the page speak
 * English; French is ocf-core's default and needs no parameter.
 */
export function challengeShareUrl(number: number, resultShare?: string, locale?: string): string {
  const query = [
    resultShare ? `r=${encodeURIComponent(resultShare)}` : '',
    locale === 'en' ? 'lang=en' : ''
  ].filter(Boolean).join('&')
  const url = `${COMPANY.website}/challenges/${number}`
  return query ? `${url}?${query}` : url
}

/** A time kept for a subscriber: one finished run of a challenge. */
export interface SubscriberResult {
  number: number
  title_fr: string
  title_en: string
  duration_seconds: number
  hints_used: number
  plausible: boolean
  completed_at: string
  level?: ChallengeLevel
}

/** A poster's colours: its ground, the motif drawn on it, its title. */
export interface PosterPalette { bg: string; motif: string; fg: string }

// The design boards' poster colours. A challenge always gets the same one.
const POSTER_PALETTES: PosterPalette[] = [
  { bg: '#e11d48', motif: '#fb7185', fg: '#ffffff' },
  { bg: '#7c3aed', motif: '#a78bfa', fg: '#ffffff' },
  { bg: '#2563eb', motif: '#60a5fa', fg: '#ffffff' },
  { bg: '#047857', motif: '#10b981', fg: '#ffffff' },
  { bg: '#fde68a', motif: '#f59e0b', fg: '#0f172a' },
  { bg: '#0f766e', motif: '#14b8a6', fg: '#ffffff' },
  { bg: '#9d174d', motif: '#ec4899', fg: '#ffffff' },
  { bg: '#1e40af', motif: '#3b82f6', fg: '#ffffff' }
]

/** The poster colours of a challenge, chosen by its number. */
export function posterPalette(number: number): PosterPalette {
  const n = POSTER_PALETTES.length
  return POSTER_PALETTES[((Math.trunc(number) % n) + n) % n]
}

/** Out: its publish date has come. ocf-core shows any other one to administrators alone (publish_at <= now there too). */
export function isPublished(challenge: Pick<PublicChallenge, 'publish_at'>, now = Date.now()): boolean {
  return Date.parse(challenge.publish_at) <= now
}

/** The challenge of the week: published within the last seven days. */
export function isThisWeeksChallenge(challenge: Pick<PublicChallenge, 'publish_at'>, now = Date.now()): boolean {
  const published = Date.parse(challenge.publish_at)
  return Number.isFinite(published) && published <= now && now - published < 7 * 24 * 3600 * 1000
}

/** A challenge's title or hook in the page's language, French when English is missing. */
export function challengeText<F extends 'title' | 'hook'>(
  challenge: Pick<PublicChallenge, `${F}_fr` | `${F}_en`>, field: F, locale: string
): string {
  const en = challenge[`${field}_en`]
  return locale.startsWith('en') && en ? en : challenge[`${field}_fr`]
}

/** A challenge's two labs: the guided one, and the one that says less and asks one step more. */
export type ChallengeLevel = 'discovery' | 'expert'

export interface ChallengeLevelInfo {
  level: ChallengeLevel
  step_count: number
  estimated_minutes: number
  /** The machines a run of the level starts in the browser, and their memory together: absent from an older ocf-core. */
  machine_count?: number
  memory_mib?: number
}

/** The levels a challenge offers: discovery always, expert when it has one. */
export function challengeLevels(challenge: Pick<PublicChallenge, 'levels' | 'step_count' | 'estimated_minutes'>): ChallengeLevelInfo[] {
  return challenge.levels?.length
    ? challenge.levels
    : [{ level: 'discovery', step_count: challenge.step_count, estimated_minutes: challenge.estimated_minutes }]
}

/** The level asked for when the challenge offers it, discovery otherwise. */
export function challengeLevel(challenge: Pick<PublicChallenge, 'levels' | 'step_count' | 'estimated_minutes'>, asked?: unknown): ChallengeLevelInfo {
  const levels = challengeLevels(challenge)
  return levels.find(l => l.level === asked) ?? levels[0]
}

export interface PublicChallenge {
  number: number
  title_fr: string
  title_en: string
  hook_fr: string
  hook_en: string
  estimated_minutes: number
  og_image_url: string
  publish_at: string
  /** Discovery's: the levels carry each level's own. */
  step_count: number
  levels?: ChallengeLevelInfo[]
  /** The result a shared link carries, once ocf-core checked its signature. */
  shared_result?: { seconds: number; hints: number; level?: ChallengeLevel }
}

export interface PublicChallengeList {
  challenges: PublicChallenge[]
  next_publish_at: string | null
}

export interface ChallengeAvailability {
  state: 'open' | 'busy' | 'full' | 'closed'
  free: number
  cap: number
  retry_after: number
}

export interface GuestStart {
  session_id: string
  token: string
  expires_at: string
}

/**
 * Where a challenge's theme picture is served (ocf-core, from its repository):
 * the billboard shows it when it loads, and keeps Labinux's own look when not.
 */
export function challengeBackgroundUrl(number: number): string {
  return `${axios.defaults.baseURL ?? ''}/public/challenges/${number}/background.png`
}

export const publicChallengeService = {
  async list(): Promise<PublicChallengeList> {
    return (await axios.get('/public/challenges')).data
  },

  /** sharedResult: a shared link's ?r=, which ocf-core checks and returns as shared_result. */
  async get(number: number, sharedResult?: string): Promise<PublicChallenge> {
    return (await axios.get(`/public/challenges/${number}`, { params: sharedResult ? { r: sharedResult } : undefined })).data
  },

  async availability(): Promise<ChallengeAvailability> {
    return (await axios.get('/public/availability')).data
  },
  /**
   * Signs an address up for the weekly challenge (202, pending its
   * confirmation). With a finished run's guest token, its time is kept too:
   * the token goes in the body, since public routes refuse a guest bearer.
   */
  async subscribe(email: string, lang: string, runToken?: string): Promise<void> {
    await axios.post('/public/challenge-subscribers', { email, lang, ...(runToken ? { run_token: runToken } : {}) })
  },
  /** Confirms an address from its e-mail; says whether a run's time was kept. */
  async confirmSubscription(token: string): Promise<{ email: string; result_kept: { number: number } | null }> {
    return (await axios.post('/public/challenge-subscribers/confirm', { token })).data
  },
  async unsubscribe(token: string): Promise<void> {
    await axios.post('/public/challenge-subscribers/unsubscribe', { token })
  },
  /** The times kept for the address the e-mail's link was sent to. */
  async subscriberResults(token: string): Promise<SubscriberResult[]> {
    // A POST: the token stays out of URLs, where ocf-core strips ?token= anyway.
    return (await axios.post('/public/challenge-subscribers/results', { token })).data.results ?? []
  },

  /**
   * Starts a guest run of one level; the device feeds the challenge
   * measurement only. locale: the page's language, which ocf-core gives the
   * run when the challenge offers it.
   */
  async start(number: number, device: DeviceClass, locale: string, level: ChallengeLevel = 'discovery'): Promise<GuestStart> {
    return (await axios.post(`/public/challenges/${number}/start`, { device, locale, level })).data
  }
}
