/**
 * What a visitor sees on a public challenge's page: the language a shared
 * link asks for, and what a device that cannot run the lab still offers.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'

const query = vi.hoisted(() => ({} as Record<string, string>))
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
      get: vi.fn(async () => ({ number: 4, title_fr: 'Le disque est plein', title_en: 'The disk is full', hook_fr: 'Trouvez le fichier.', hook_en: 'Find the file.', estimated_minutes: 10, og_image_url: '', publish_at: '2026-11-30T08:00:00Z', step_count: 3 })),
      availability: vi.fn(async () => ({ state: 'open', free: 5, cap: 10, retry_after: 0 })),
      start: vi.fn()
    }
  }
})
vi.mock('../../src/services/domain/challenges/challengeEvents', () => ({ recordChallengeView: vi.fn(), sendChallengeEvent: vi.fn() }))

import PublicChallenge from '../../src/components/Pages/PublicChallenge.vue'

const DESKTOP_CHROME = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1'
const wasm = WebAssembly as unknown as Record<string, unknown>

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
        ChallengeResult: true
      }
    }
  })
  await flushPromises()
  return w
}

beforeEach(() => {
  // The page asks the signed-in user's roles, for an administrator's preview.
  setActivePinia(createPinia())
  Object.defineProperty(navigator, 'userAgent', { value: DESKTOP_CHROME, configurable: true })
  for (const name of ['promising', 'Suspending']) Object.defineProperty(wasm, name, { value: () => {}, configurable: true })
  localStorage.clear()
  for (const key of Object.keys(query)) delete query[key]
})

afterEach(() => {
  for (const name of ['promising', 'Suspending']) delete wasm[name]
})

describe('PublicChallenge visitor', () => {
  it('opens in English from a link shared by an English page', async () => {
    query.lang = 'en'
    const w = await openPage()
    expect(w.get('[data-testid="challenge-start"]').text()).toBe('Take the challenge')
  })

  it('offers a phone visitor each challenge by e-mail, to take it on a computer', async () => {
    // No iOS browser has JSPI: the iPhone is refused the machine, whatever
    // the rule for phones that have it.
    Object.defineProperty(navigator, 'userAgent', { value: IPHONE, configurable: true })
    for (const name of ['promising', 'Suspending']) delete wasm[name]
    const w = await openPage()
    const refused = w.get('[data-testid="challenge-refused"]')
    expect(refused.text()).toContain('Recevez chaque défi par e-mail, pour le faire sur un ordinateur.')
    expect(refused.find('[data-testid="subscribe-email"]').exists()).toBe(true)
    expect(refused.get('[data-testid="subscribe-submit"]').text()).toBe('Recevoir les défis')
  })

  it('keeps the language the visitor chose before', async () => {
    localStorage.setItem('ocf-user-locale', 'fr')
    query.lang = 'en'
    const w = await openPage()
    expect(w.get('[data-testid="challenge-start"]').text()).toBe('Relever le défi')
  })
})
