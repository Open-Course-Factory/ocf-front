/**
 * What a public challenge's page counts for ocf-core's measurement
 * (POST /public/challenges/:number/events): nothing personal, only the event,
 * its detail and the kind of device. The allowed values mirror ocf-core's
 * single definition of them: change both together.
 *
 * Fire and forget: a beacon that fails is lost, never shown, never waited for.
 */
import axios from 'axios'
import { deviceClass } from '../terminal/localMachineFit'

export const VIEW_SOURCES = ['linkedin', 'x', 'facebook', 'bluesky', 'instagram', 'labinux', 'email', 'direct', 'other'] as const
export type ViewSource = typeof VIEW_SOURCES[number]
export const SHARE_CHANNELS = ['linkedin', 'x', 'facebook', 'bluesky', 'instagram', 'copy', 'native', 'email'] as const
export type ShareChannel = typeof SHARE_CHANNELS[number]
export type ChallengeEvent = 'view' | 'refused' | 'share' | 'trainer_cta'

const SOURCE_DOMAINS: [ViewSource, string[]][] = [
  ['linkedin', ['linkedin.com', 'lnkd.in']],
  ['x', ['x.com', 't.co', 'twitter.com']],
  ['facebook', ['facebook.com', 'fb.com', 'fb.me']],
  ['bluesky', ['bsky.app']],
  ['instagram', ['instagram.com']],
  ['labinux', ['labinux.com']]
]

/** Where a visit comes from: the weekly mail's tag, else the referrer's site. */
export function viewSource(search: string, referrer: string): ViewSource {
  if (new URLSearchParams(search).get('src') === 'mail') return 'email'
  if (!referrer) return 'direct'
  let host: string
  try {
    host = new URL(referrer).hostname
  } catch {
    return 'other'
  }
  const onDomain = (domain: string) => host === domain || host.endsWith(`.${domain}`)
  return SOURCE_DOMAINS.find(([, domains]) => domains.some(onDomain))?.[0] ?? 'other'
}

/**
 * A beacon outlives the page, so a click that navigates away still counts.
 * Its body is typed text/plain, which needs no CORS preflight when the API
 * lives on another host; ocf-core reads it as JSON all the same.
 */
export function sendChallengeEvent(number: number, event: ChallengeEvent, detail = ''): void {
  try {
    const body = new Blob([JSON.stringify({ event, detail, device: deviceClass() })], { type: 'text/plain' })
    navigator.sendBeacon?.(`${axios.defaults.baseURL ?? ''}/public/challenges/${number}/events`, body)
  } catch {
    // Counting never gets in the way of the challenge.
  }
}

/** Counts a visit to a challenge once per tab, so a reload is not a new visit. */
export function recordChallengeView(number: number): void {
  const key = `ocf-challenge-viewed-${number}`
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    // No session storage (a locked-down browser): count the view anyway.
  }
  sendChallengeEvent(number, 'view', viewSource(location.search, document.referrer))
}
