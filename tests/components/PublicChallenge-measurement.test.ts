/**
 * What a public challenge's page counts: the visit, a refusal, a shared link,
 * and the device a run starts on.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import axios from 'axios'

const { start, query } = vi.hoisted(() => ({ start: vi.fn(), query: {} as Record<string, string> }))
vi.mock('vue-router', async (importOriginal) => ({
  ...await importOriginal<typeof import('vue-router')>(),
  useRoute: () => ({ params: { number: '4' }, query }),
  useRouter: () => ({ replace: vi.fn() })
}))
vi.mock('../../src/services/domain/challenges/publicChallengeService', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../src/services/domain/challenges/publicChallengeService')>()
  return {
    ...real,
    publicChallengeService: {
      get: vi.fn(async (_n: number, r?: string) => ({ number: 4, title_fr: 'Le disque est plein', title_en: '', hook_fr: 'Trouvez le fichier.', hook_en: '', estimated_minutes: 10, og_image_url: '', publish_at: '2026-11-30T08:00:00Z', step_count: 3,
        ...(r === 'signed' ? { shared_result: { seconds: 67, hints: 3 } } : {}) })),
      availability: vi.fn(async () => ({ state: 'open', free: 5, cap: 10, retry_after: 0 })),
      start
    }
  }
})

import PublicChallenge from '../../src/components/Pages/PublicChallenge.vue'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1'
const DESKTOP_CHROME = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
const beacon = vi.fn((_url: string, _body: Blob) => true)
const wasm = WebAssembly as unknown as Record<string, unknown>

function onDevice(ua: string) {
  Object.defineProperty(navigator, 'userAgent', { value: ua, configurable: true })
}

// No iOS browser has JSPI, so an iPhone is refused the machine.
function onIphone() {
  onDevice(IPHONE)
  for (const name of ['promising', 'Suspending']) delete wasm[name]
}

async function events(): Promise<Record<string, string>[]> {
  return Promise.all(beacon.mock.calls.map(async ([, body]) => JSON.parse(await body.text())))
}

async function openPage() {
  const i18n = createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(PublicChallenge, {
    global: {
      plugins: [i18n],
      stubs: {
        'router-link': { template: '<a><slot /></a>' },
        PublicChallengeShell: { template: '<div><slot /></div>' },
        ChallengeBillboard: { template: '<div><slot name="meta" /><slot name="actions" /></div>' },
        DefiPlayer: true,
        DefiResult: true
      }
    }
  })
  await flushPromises()
  return w
}

beforeEach(() => {
  axios.defaults.baseURL = 'https://api.example.test/api/v1'
  Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true })
  Object.defineProperty(document, 'referrer', { value: 'https://www.linkedin.com/feed/', configurable: true })
  for (const name of ['promising', 'Suspending']) Object.defineProperty(wasm, name, { value: () => {}, configurable: true })
  sessionStorage.clear()
  beacon.mockClear()
  start.mockReset()
  onDevice(DESKTOP_CHROME)
})

afterEach(() => {
  delete (navigator as unknown as Record<string, unknown>).sendBeacon
  for (const name of ['promising', 'Suspending']) delete wasm[name]
})

describe('PublicChallenge measurement', () => {
  it('counts the visit with the site it came from', async () => {
    await openPage()
    expect(await events()).toEqual([{ event: 'view', detail: 'linkedin', device: 'desktop' }])
  })

  it('counts a phone\'s refusal, and the link it copies to come back on a computer', async () => {
    onIphone()
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn(async () => {}) }, configurable: true })
    const w = await openPage()
    expect(w.find('[data-testid="defi-refused"]').exists()).toBe(true)
    await w.get('[data-testid="defi-refused-copy"]').trigger('click')
    expect(await events()).toEqual([
      { event: 'view', detail: 'linkedin', device: 'phone' },
      { event: 'refused', detail: 'device', device: 'phone' },
      { event: 'share', detail: 'copy', device: 'phone' }
    ])
  })

  it('counts the mail a phone sends to friends', async () => {
    onIphone()
    const w = await openPage()
    await w.get('.ocf-defi-refused-mail').trigger('click')
    expect((await events()).at(-1)).toEqual({ event: 'share', detail: 'email', device: 'phone' })
  })

  it('shows the time to beat a shared result carries, once ocf-core checked it', async () => {
    query.r = 'signed'
    const shared = await openPage()
    expect(shared.get('[data-testid="defi-shared-result"]').text()).toBe('Un joueur a relevé ce défi en 1 min 07, avec 3 indices. À vous\u00a0!')
    delete query.r
    expect((await openPage()).find('[data-testid="defi-shared-result"]').exists()).toBe(false)
  })

  it('tells ocf-core the device a run starts on', async () => {
    start.mockRejectedValue({ response: { status: 500 } })
    const w = await openPage()
    await w.get('[data-testid="defi-start"]').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledWith(4, 'desktop')
  })
})
