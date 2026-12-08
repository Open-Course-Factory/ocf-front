/**
 * What a public challenge's page counts: the visit, a refusal, a shared link,
 * and the device a run starts on.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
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
        ChallengePlayer: true,
        ChallengeResult: true,
        InstanceBrand: true
      }
    }
  })
  await flushPromises()
  return w
}

beforeEach(() => {
  // The page asks the signed-in user's roles, for an administrator's preview.
  setActivePinia(createPinia())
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
    expect(w.find('[data-testid="challenge-refused"]').exists()).toBe(true)
    await w.get('[data-testid="challenge-refused-copy"]').trigger('click')
    expect(await events()).toEqual([
      { event: 'view', detail: 'linkedin', device: 'phone' },
      { event: 'refused', detail: 'device', device: 'phone' },
      { event: 'share', detail: 'copy', device: 'phone' }
    ])
  })

  it('counts the mail a phone sends to friends', async () => {
    onIphone()
    const w = await openPage()
    await w.get('.ocf-challenge-refused-mail').trigger('click')
    expect((await events()).at(-1)).toEqual({ event: 'share', detail: 'email', device: 'phone' })
  })

  it('opens on the result a shared link carries, once ocf-core checked it, with the time to beat', async () => {
    query.r = 'signed'
    const shared = await openPage()
    const result = shared.get('[data-testid="challenge-shared-result"]')
    expect(result.text()).toContain('Défi #4 réussi · Le disque est plein')
    expect(result.get('h1').text()).toBe('Réussi en 1 min 07')
    expect(result.text()).toContain('3 étapes sur 3')
    expect(result.text()).toContain('3 indices utilisés')
    expect(result.text()).toContain('Temps vérifié par nos serveurs')
    expect(result.get('figure').text()).toContain("J'ai réussi le défi en 1 min 07")
    expect(shared.get('[data-testid="challenge-start"]').text()).toBe('Battre ce temps')
    delete query.r
    const plain = await openPage()
    expect(plain.find('[data-testid="challenge-shared-result"]').exists()).toBe(false)
    expect(plain.get('[data-testid="challenge-start"]').text()).not.toBe('Battre ce temps')
  })

  it('tells ocf-core the device a run starts on, and the language the page is in', async () => {
    start.mockRejectedValue({ response: { status: 500 } })
    const w = await openPage()
    await w.get('[data-testid="challenge-start"]').trigger('click')
    await flushPromises()
    expect(start).toHaveBeenCalledWith(4, 'desktop', 'fr', 'discovery')
  })
})
