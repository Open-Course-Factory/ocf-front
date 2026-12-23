/**
 * A challenge with two levels lets the visitor pick one before starting:
 * discovery unless they choose expert, or a shared result or the site's link
 * asks for expert.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'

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
      list: vi.fn(async () => ({ challenges: [], next_publish_at: null })),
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
vi.mock('../../src/services/domain/challenges/challengeEvents', () => ({ recordChallengeView: vi.fn(), sendChallengeEvent: vi.fn() }))

import PublicChallenge from '../../src/components/Pages/PublicChallenge.vue'
import { sendChallengeEvent } from '../../src/services/domain/challenges/challengeEvents'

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
        PublicChallengeShell: { template: '<div><slot name="heading" /><slot /></div>' },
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
  Object.defineProperty(navigator, 'userAgent', { value: DESKTOP_CHROME, configurable: true })
  for (const name of ['promising', 'Suspending']) Object.defineProperty(wasm, name, { value: () => {}, configurable: true })
  localStorage.clear()
  sessionStorage.clear()
  for (const key of Object.keys(query)) delete query[key]
  challenge.value = TWO_LEVELS
  start.mockClear()
})

afterEach(() => {
  for (const name of ['promising', 'Suspending']) delete wasm[name]
  delete (navigator as unknown as Record<string, unknown>).deviceMemory
})

// A computer Chrome says has 4 GiB, and a level whose machines take 6 GiB of it.
function onA4GiBComputer() {
  Object.defineProperty(navigator, 'deviceMemory', { value: 4, configurable: true })
}
const BIG = 6144

describe('PublicChallenge levels', () => {
  it('offers both levels with their steps and minutes, discovery chosen', async () => {
    const w = await openPage()
    const choices = w.findAll('[data-testid="challenge-level"]')
    expect(choices).toHaveLength(2)
    expect(choices[0].text()).toContain('Découverte')
    expect(choices[0].text()).toContain('3 étapes · environ 10 min')
    expect(choices[1].text()).toContain('Expert')
    expect(choices[1].text()).toContain('4 étapes · environ 20 min')
    expect((choices[0].get('input').element as HTMLInputElement).checked).toBe(true)
  })

  it('offers the expert level once discovery is solved, and starts it', async () => {
    const w = await openPage()
    await w.get('[data-testid="challenge-start"]').trigger('click')
    await flushPromises()
    w.findComponent({ name: 'ChallengePlayer' }).vm.$emit('completed', { duration_seconds: 200, plausible: true })
    await flushPromises()
    const result = w.findComponent({ name: 'ChallengeResult' })
    expect(result.props('expertNext')).toBe(true)
    start.mockClear()
    result.vm.$emit('tryExpert')
    await flushPromises()
    expect(start).toHaveBeenCalledWith(4, 'desktop', 'fr', 'expert')
    expect(w.get('[data-testid="challenge-level-badge"]').text()).toBe('Expert')
  })

  it('opens on the result again after a reload, and forgets it once the visitor leaves', async () => {
    const first = await openPage()
    await first.findAll('[data-testid="challenge-level"] input')[1].setValue(true)
    await first.get('[data-testid="challenge-start"]').trigger('click')
    await flushPromises()
    first.findComponent({ name: 'ChallengePlayer' }).vm.$emit('completed', { duration_seconds: 200, plausible: true })
    await flushPromises()

    // A reload: a new page, the old one never unmounted.
    const reloaded = await openPage()
    const result = reloaded.findComponent({ name: 'ChallengeResult' })
    expect(result.exists()).toBe(true)
    expect(result.props('info')).toEqual({ duration_seconds: 200, plausible: true })
    expect(result.props('level')).toBe('expert')
    expect(result.props('runToken')).toBe('t1')

    reloaded.unmount()
    first.unmount()
    expect((await openPage()).findComponent({ name: 'ChallengeResult' }).exists()).toBe(false)
  })

  it('starts the level the visitor picked', async () => {
    const w = await openPage()
    await w.findAll('[data-testid="challenge-level"] input')[1].setValue(true)
    await w.get('[data-testid="challenge-start"]').trigger('click')
    expect(start).toHaveBeenCalledWith(4, 'desktop', 'fr', 'expert')
    await flushPromises()
    expect(w.get('[data-testid="challenge-level-badge"]').text()).toBe('Expert')
  })

  it('opens a shared expert result on expert, so beating the time starts expert', async () => {
    challenge.value = { ...TWO_LEVELS, shared_result: { seconds: 300, hints: 0, level: 'expert' } }
    const w = await openPage()
    expect((w.findAll('[data-testid="challenge-level"] input')[1].element as HTMLInputElement).checked).toBe(true)
    const go = w.get('[data-testid="challenge-start"]')
    expect(go.text()).toBe('Battre ce temps')
    await go.trigger('click')
    expect(start).toHaveBeenCalledWith(4, 'desktop', 'fr', 'expert')
  })

  it('keeps a shared result on its own level when the visitor picks another', async () => {
    challenge.value = { ...TWO_LEVELS, shared_result: { seconds: 300, hints: 0, level: 'expert' } }
    const w = await openPage()
    await w.findAll('[data-testid="challenge-level"] input')[0].setValue(true)
    expect(w.get('[data-testid="challenge-shared-result"] [data-testid="challenge-level-badge"]').text()).toBe('Expert')
    expect(w.get('[data-testid="challenge-shared-result"]').text()).toContain('4 étapes sur 4')
    // That time was set on the other lab: nothing to beat on this one.
    expect(w.get('[data-testid="challenge-start"]').text()).toBe('Relever le défi')
  })

  it('loads the machine while the visitor reads the intro', async () => {
    await openPage()
    expect(warmUp).toHaveBeenCalled()
  })

  it('asks for the level when a start link does not name one', async () => {
    query.start = '1'
    const w = await openPage()
    expect(start).not.toHaveBeenCalled()
    expect(w.find('[data-testid="challenge-level"]').exists()).toBe(true)
  })

  it('starts expert at once from the site\'s expert link', async () => {
    query.start = '1'
    query.level = 'expert'
    await openPage()
    expect(start).toHaveBeenCalledWith(4, 'desktop', 'fr', 'expert')
  })

  it('starts discovery from an expert link when the challenge has one level', async () => {
    challenge.value = BASE
    query.start = '1'
    query.level = 'expert'
    const w = await openPage()
    expect(w.find('[data-testid="challenge-level"]').exists()).toBe(false)
    expect(start).toHaveBeenCalledWith(4, 'desktop', 'fr', 'discovery')
    // One level: the running header looks as it always did.
    expect(w.find('[data-testid="challenge-level-badge"]').exists()).toBe(false)
  })

  it('refuses a computer too small for the level before any start', async () => {
    onA4GiBComputer()
    challenge.value = { ...TWO_LEVELS, levels: [{ level: 'discovery', step_count: 3, estimated_minutes: 10, machine_count: 3, memory_mib: BIG }, TWO_LEVELS.levels[1]] }
    query.start = '1'
    query.level = 'discovery'
    const w = await openPage()
    expect(w.get('[data-testid="challenge-refused"]').text()).toContain('mémoire')
    expect(start).not.toHaveBeenCalled()
  })

  it('starts a level this computer has the memory for', async () => {
    onA4GiBComputer()
    challenge.value = { ...TWO_LEVELS, levels: [{ ...TWO_LEVELS.levels[0], machine_count: 1, memory_mib: 1024 }, TWO_LEVELS.levels[1]] }
    const w = await openPage()
    expect(w.find('[data-testid="challenge-refused"]').exists()).toBe(false)
    await w.get('[data-testid="challenge-start"]').trigger('click')
    expect(start).toHaveBeenCalledWith(4, 'desktop', 'fr', 'discovery')
  })

  it('refuses the level picked when it is too big, and lets the visitor pick the other back', async () => {
    onA4GiBComputer()
    challenge.value = { ...TWO_LEVELS, levels: [{ ...TWO_LEVELS.levels[0], memory_mib: 1024 }, { ...TWO_LEVELS.levels[1], machine_count: 3, memory_mib: BIG }] }
    const w = await openPage()
    await w.findAll('[data-testid="challenge-level"] input')[1].setValue(true)
    expect(w.get('[data-testid="challenge-refused"]').text()).toContain('mémoire')
    await w.findAll('[data-testid="challenge-refused"] [data-testid="challenge-level"] input')[0].setValue(true)
    expect(w.find('[data-testid="challenge-refused"]').exists()).toBe(false)
    await w.get('[data-testid="challenge-start"]').trigger('click')
    expect(start).toHaveBeenCalledWith(4, 'desktop', 'fr', 'discovery')
  })

  it('says a level too big in its own words, and counts the refusal once', async () => {
    onA4GiBComputer()
    challenge.value = { ...TWO_LEVELS, levels: [{ ...TWO_LEVELS.levels[0], memory_mib: 1024 }, { ...TWO_LEVELS.levels[1], machine_count: 3, memory_mib: BIG }] }
    vi.mocked(sendChallengeEvent).mockClear()
    const w = await openPage()
    const pick = (page: string, level: number) => w.findAll(`${page} [data-testid="challenge-level"] input`)[level].setValue(true)
    await pick('', 1)
    const refused = w.get('[data-testid="challenge-refused"]').text()
    expect(w.get('.ocf-challenge-refused-accent').text()).toBe('20 minutes.')
    expect(refused).toContain('Choisissez l\'autre niveau')
    await pick('[data-testid="challenge-refused"]', 0)
    await pick('', 1)
    expect(vi.mocked(sendChallengeEvent).mock.calls.filter(([, event]) => event === 'refused')).toHaveLength(1)
  })

  it('leaves the memory to the run when ocf-core does not say how much a level takes', async () => {
    onA4GiBComputer()
    const w = await openPage()
    expect(w.find('[data-testid="challenge-refused"]').exists()).toBe(false)
    await w.get('[data-testid="challenge-start"]').trigger('click')
    expect(start).toHaveBeenCalled()
  })
})
