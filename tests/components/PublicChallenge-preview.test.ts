/**
 * An administrator opens a challenge that is not out yet (ocf-core shows it
 * to them alone): the page says it is a preview, and when it opens, and lets
 * them play it as visitors will. The visit counts nowhere.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { useCurrentUserStore } from '../../src/stores/currentUser'

const query = vi.hoisted(() => ({} as Record<string, string>))
const challenge = vi.hoisted(() => ({ value: {} as Record<string, unknown> }))
const start = vi.hoisted(() => vi.fn(async () => ({ session_id: 's1', token: 't1', expires_at: '2099-01-01T00:00:00Z' })))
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
      get: vi.fn(async () => challenge.value),
      availability: vi.fn(async () => ({ state: 'open', free: 5, cap: 10, retry_after: 0 })),
      start
    }
  }
})
// A run started here never reaches ocf-core.
vi.mock('axios', async (importOriginal) => {
  const real = await importOriginal<typeof import('axios')>()
  return { default: { ...real.default, get: vi.fn(() => new Promise(() => {})), post: vi.fn(() => new Promise(() => {})) } }
})
const warmUp = vi.fn()
vi.mock('../../src/services/domain/terminal/localMachine', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  warmUpLocalMachine: () => warmUp()
}))
const recordView = vi.hoisted(() => vi.fn())
vi.mock('../../src/services/domain/challenges/challengeEvents', () => ({ recordChallengeView: recordView, sendChallengeEvent: vi.fn() }))

import PublicChallenge from '../../src/components/Pages/PublicChallenge.vue'

const DESKTOP_CHROME = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
const wasm = WebAssembly as unknown as Record<string, unknown>
const BASE = { number: 4, title_fr: 'Le disque est plein', title_en: 'The disk is full', hook_fr: 'Trouvez le fichier.', hook_en: 'Find the file.', estimated_minutes: 10, og_image_url: '', publish_at: '2026-11-30T08:00:00Z', step_count: 3 }
const TWO_LEVELS = { ...BASE, levels: [{ level: 'discovery', step_count: 3, estimated_minutes: 10 }, { level: 'expert', step_count: 4, estimated_minutes: 20 }] }

async function openPage() {
  const i18n = createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(PublicChallenge, {
    global: {
      plugins: [i18n],
      stubs: {
        'router-link': { template: '<a><slot /></a>' },
        PublicChallengeShell: { template: '<div><slot name="heading" /><div data-testid="notice"><slot name="notice" /></div><slot /></div>' },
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
  Object.defineProperty(navigator, 'userAgent', { value: DESKTOP_CHROME, configurable: true })
  for (const name of ['promising', 'Suspending']) Object.defineProperty(wasm, name, { value: () => {}, configurable: true })
  localStorage.clear()
  for (const key of Object.keys(query)) delete query[key]
  challenge.value = TWO_LEVELS
  start.mockClear()
  recordView.mockClear()
  setActivePinia(createPinia())
  useCurrentUserStore().userRoles = ['administrator']
})

afterEach(() => {
  for (const name of ['promising', 'Suspending']) delete wasm[name]
})

const IN_A_WEEK = new Date(Date.now() + 7 * 24 * 3600_000).toISOString()

describe('PublicChallenge preview', () => {
  it('says the challenge is not out yet, and when it opens', async () => {
    challenge.value = { ...TWO_LEVELS, publish_at: IN_A_WEEK }
    const band = (await openPage()).get('[data-testid="challenge-preview-band"]')
    expect(band.text()).toContain('Aperçu\u00a0: ce défi n\'est pas encore sorti')
    expect(band.text()).toContain(String(new Date(IN_A_WEEK).getDate()))
  })

  it('lets the administrator start it, and counts no visit', async () => {
    challenge.value = { ...TWO_LEVELS, publish_at: IN_A_WEEK }
    const w = await openPage()
    expect(w.get('[data-testid="challenge-start"]').attributes('disabled')).toBeUndefined()
    expect(recordView).not.toHaveBeenCalled()
  })

  it('says nothing of the kind once the challenge is out', async () => {
    const w = await openPage()
    expect(w.find('[data-testid="challenge-preview-band"]').exists()).toBe(false)
    expect(recordView).toHaveBeenCalled()
  })

  it('takes a visitor whose clock runs late for a visitor: no band, the visit counts', async () => {
    useCurrentUserStore().userRoles = []
    challenge.value = { ...TWO_LEVELS, publish_at: IN_A_WEEK }
    const w = await openPage()
    expect(w.find('[data-testid="challenge-preview-band"]').exists()).toBe(false)
    expect(recordView).toHaveBeenCalled()
  })
})
