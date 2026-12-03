/**
 * What a public challenge's page counts, and where its visitors come from.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import axios from 'axios'
import { viewSource, sendChallengeEvent, recordChallengeView } from '../../src/services/domain/challenges/challengeEvents'

const beacon = vi.fn((_url: string, _body: Blob) => true)

async function sent(): Promise<{ url: string; body: Record<string, string> }[]> {
  return Promise.all(beacon.mock.calls.map(async ([url, body]) => ({ url, body: JSON.parse(await body.text()) })))
}

beforeEach(() => {
  axios.defaults.baseURL = 'https://api.example.test/api/v1'
  Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true })
  sessionStorage.clear()
  beacon.mockClear()
})

afterEach(() => {
  delete (navigator as unknown as Record<string, unknown>).sendBeacon
})

describe('viewSource', () => {
  it('names the network a visitor came from', () => {
    const cases: [string, string][] = [
      ['https://www.linkedin.com/feed/', 'linkedin'],
      ['https://lnkd.in/abc', 'linkedin'],
      ['https://x.com/someone', 'x'],
      ['https://t.co/abc', 'x'],
      ['https://twitter.com/someone', 'x'],
      ['https://l.facebook.com/l.php', 'facebook'],
      ['https://fb.me/abc', 'facebook'],
      ['https://bsky.app/profile/someone', 'bluesky'],
      ['https://l.instagram.com/', 'instagram'],
      ['https://labinux.com/challenges/3', 'labinux'],
      ['https://www.labinux.com/', 'labinux'],
      ['', 'direct'],
      ['https://www.google.com/', 'other'],
      ['https://notlabinux.com/', 'other'],
      ['not a url', 'other']
    ]
    for (const [referrer, source] of cases) expect(viewSource('', referrer), referrer).toBe(source)
  })

  it('counts a link from the weekly mail as the mail, whatever the referrer', () => {
    expect(viewSource('?src=mail', 'https://www.linkedin.com/')).toBe('email')
  })
})

describe('sendChallengeEvent', () => {
  it('posts the event, its detail and the device to the challenge', async () => {
    sendChallengeEvent(4, 'share', 'bluesky')
    expect(await sent()).toEqual([{
      url: 'https://api.example.test/api/v1/public/challenges/4/events',
      body: { event: 'share', detail: 'bluesky', device: 'desktop' }
    }])
  })

  it('never throws when the browser cannot send it', () => {
    beacon.mockImplementationOnce(() => { throw new Error('blocked') })
    expect(() => sendChallengeEvent(4, 'trainer_cta')).not.toThrow()
  })
})

describe('recordChallengeView', () => {
  it('counts a challenge once per tab, and each challenge apart', async () => {
    recordChallengeView(4)
    recordChallengeView(4)
    recordChallengeView(5)
    expect((await sent()).map(e => e.url)).toEqual([
      'https://api.example.test/api/v1/public/challenges/4/events',
      'https://api.example.test/api/v1/public/challenges/5/events'
    ])
  })
})
