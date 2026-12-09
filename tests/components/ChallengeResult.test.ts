/**
 * The line a guest reads and shares at the end of a public challenge.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ChallengeResult from '../../src/components/Challenges/ChallengeResult.vue'
import type { ScenarioSessionInfo } from '../../src/services/domain/scenario'

function mountResult(info: Partial<ScenarioSessionInfo>, locale: 'en' | 'fr' = 'fr', level?: 'discovery' | 'expert', expertNext = false) {
  const i18n = createI18n({ legacy: false, locale, fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ChallengeResult, {
    props: { number: 6, title: 'Le serveur ne démarre plus', stepCount: 3, info: info as ScenarioSessionInfo, level, expertNext },
    global: { plugins: [i18n], stubs: { 'router-link': { template: '<a><slot /></a>' }, InstanceBrand: true } }
  })
}

const line = (w: ReturnType<typeof mountResult>) => w.get('[data-testid="challenge-result-line"]').text()

// Shares and the trainer link send a beacon: keep them off the network.
const beacon = vi.fn((_url: string, _body: Blob) => true)
beforeEach(() => {
  beacon.mockClear()
  Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true })
})
afterEach(() => { delete (navigator as unknown as Record<string, unknown>).sendBeacon })

describe('ChallengeResult', () => {
  it('names the expert level in the line it shares, and shows the level', () => {
    const w = mountResult({ duration_seconds: 252, plausible: true, hints_used: 1 }, 'fr', 'expert')
    expect(line(w)).toBe("J'ai relevé le défi Linux #6 de Labinux au niveau Expert en 4 min 12, avec 1 indice. Vous faites mieux\u00a0?")
    expect(w.get('[data-testid="challenge-level-badge"]').text()).toBe('Expert')
    expect(w.get('.ocf-challenge-result-card-cta').text()).toBe('Défi #6 · niveau Expert · sans compte, dans votre navigateur')
  })

  it('shares a discovery result as before, the level shown on the page only', () => {
    const w = mountResult({ duration_seconds: 252, plausible: true, hints_used: 1 }, 'en', 'discovery')
    expect(line(w)).toBe("I solved Labinux's Linux challenge #6 in 4 min 12 s, with 1 hint. Can you beat that?")
    expect(w.get('[data-testid="challenge-level-badge"]').text()).toBe('Discovery')
  })

  it('offers the expert level after a discovery run, and asks the page to start it', async () => {
    const w = mountResult({ duration_seconds: 252, plausible: true }, 'fr', 'discovery', true)
    const button = w.get('[data-testid="challenge-result-expert"]')
    expect(button.text()).toBe('Tenter le niveau Expert')
    await button.trigger('click')
    expect(w.emitted('tryExpert')).toHaveLength(1)
  })

  it('opens on the debrief the lab ends with, before the links', () => {
    const w = mountResult({ duration_seconds: 252, plausible: true, scenario_text: { finish_text: '# Les mesures sont rétablies\n\nVoici ce qui s\'est passé.' } })
    const debrief = w.get('[data-testid="challenge-result-debrief"]')
    expect(debrief.text()).toContain('Les mesures sont rétablies')
    expect(debrief.text()).toContain("Voici ce qui s'est passé.")
  })

  it('shows no debrief block when the lab has none', () => {
    expect(mountResult({ duration_seconds: 252, plausible: true }).find('[data-testid="challenge-result-debrief"]').exists()).toBe(false)
  })

  it('offers no expert level when the page does not ask for it', () => {
    expect(mountResult({ duration_seconds: 252, plausible: true }, 'fr', 'expert').find('[data-testid="challenge-result-expert"]').exists()).toBe(false)
  })

  it('says the time, the steps and the hints', () => {
    expect(line(mountResult({ duration_seconds: 252, plausible: true, hints_used: 1 })))
      .toBe("J'ai relevé le défi Linux #6 de Labinux en 4 min 12, avec 1 indice. Vous faites mieux\u00a0?")
  })

  it('says what the hints added to the time', () => {
    const w = mountResult({ duration_seconds: 297, plausible: true, hints_used: 2, penalty_seconds: 45 })
    expect(line(w)).toContain('en 4 min 57, avec 2 indices (+45\u00a0s).')
    expect(w.get('.ocf-challenge-result-summary-stats').text()).toContain('2 indices utilisés (+45\u00a0s)')
  })

  it('tells a trainer what the offer costs, next to the link', () => {
    expect(mountResult({ duration_seconds: 60, plausible: true }).get('[data-testid="challenge-result-price"]').text())
      .toBe('L\'offre Formateur coûte 19,90\u00a0€ TTC par mois.')
    expect(mountResult({ duration_seconds: 60, plausible: true }, 'en').get('[data-testid="challenge-result-price"]').text())
      .toBe('The Trainer plan costs €19.90 a month, VAT included.')
  })

  it('counts hints in the plural, and none as none', () => {
    expect(line(mountResult({ duration_seconds: 60, plausible: true, hints_used: 2 }))).toContain(', avec 2 indices.')
    expect(line(mountResult({ duration_seconds: 60, plausible: true, hints_used: 0 }))).toContain(', sans indice.')
  })

  it('shows an implausible time as not validated, and keeps it out of what is shared', () => {
    const w = mountResult({ duration_seconds: 20, plausible: false, hints_used: 0 })
    // The visitor sees their time, marked.
    expect(w.get('.ocf-challenge-result-summary-time').text()).toBe('20 s')
    expect(w.text()).toContain('Temps non validé')
    // The line and the card to share carry no time.
    expect(line(w)).toBe("J'ai relevé le défi Linux #6 de Labinux, sans indice. Et vous\u00a0?")
  })

  it('leaves the hints out when ocf-core does not count them', () => {
    expect(line(mountResult({ duration_seconds: 252, plausible: true }))).toBe("J'ai relevé le défi Linux #6 de Labinux en 4 min 12. Vous faites mieux\u00a0?")
  })

  it('speaks English', () => {
    expect(line(mountResult({ duration_seconds: 252, plausible: true, hints_used: 1 }, 'en')))
      .toBe("I solved Labinux's Linux challenge #6 in 4 min 12 s, with 1 hint. Can you beat that?")
  })

  it('shares the signed result, so the link preview shows it', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const w = mountResult({ duration_seconds: 252, plausible: true, hints_used: 1, result_share: '252.1.sig_-A' })
    await w.get('[data-testid="challenge-share-linkedin"]').trigger('click')
    expect(decodeURIComponent(String(open.mock.calls[0][0]))).toMatch(/\/challenges\/6\?r=252\.1\.sig_-A$/)
    open.mockRestore()
  })

  it('shares the plain challenge link without a signed result', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    await mountResult({ duration_seconds: 20, plausible: false, hints_used: 0 }).get('[data-testid="challenge-share-facebook"]').trigger('click')
    expect(decodeURIComponent(String(open.mock.calls[0][0]))).toMatch(/\/challenges\/6$/)
    open.mockRestore()
  })

  it('opens a LinkedIn post that already holds the line and the link', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const w = mountResult({ duration_seconds: 252, plausible: true, hints_used: 1, result_share: '252.1.sig_-A' })
    await w.get('[data-testid="challenge-share-linkedin"]').trigger('click')
    const url = new URL(String(open.mock.calls[0][0]))
    expect(url.origin + url.pathname).toBe('https://www.linkedin.com/feed/')
    expect(url.searchParams.get('shareActive')).toBe('true')
    expect(url.searchParams.get('text')).toMatch(/^J'ai relevé le défi Linux #6 de Labinux en 4 min 12.* https:\/\/\S+\/challenges\/6\?r=252\.1\.sig_-A$/)
    open.mockRestore()
  })

  it('shares the challenge link with the line on Bluesky', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const w = mountResult({ duration_seconds: 252, plausible: true, hints_used: 1 })
    await w.get('[data-testid="challenge-share-bluesky"]').trigger('click')
    const url = decodeURIComponent(String(open.mock.calls[0][0]))
    expect(url).toMatch(/^https:\/\/bsky\.app\/intent\/compose\?text=/)
    expect(url).toContain('/challenges/6')
    expect(url).toContain('défi Linux #6 de Labinux en 4 min 12')
    open.mockRestore()
  })

  it('offers LinkedIn, Facebook, Bluesky and Instagram, and not X', () => {
    const w = mountResult({ duration_seconds: 252, plausible: true })
    for (const network of ['linkedin', 'facebook', 'bluesky', 'instagram']) {
      expect(w.find(`[data-testid="challenge-share-${network}"]`).exists()).toBe(true)
    }
    expect(w.find('[data-testid="challenge-share-x"]').exists()).toBe(false)
  })

  it('copies the line for Instagram, which takes no link, and opens it', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const w = mountResult({ duration_seconds: 252, plausible: true })
    await w.get('[data-testid="challenge-share-instagram"]').trigger('click')
    expect(writeText.mock.calls[0][0]).toContain('défi Linux #6 de Labinux en 4 min 12')
    expect(writeText.mock.calls[0][0]).toContain('/challenges/6')
    expect(String(open.mock.calls[0][0])).toMatch(/^https:\/\/www\.instagram\.com/)
    open.mockRestore()
  })

  it('counts each share by its channel, and the trainer link', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true })
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const w = mountResult({ duration_seconds: 252, plausible: true })
    for (const id of ['challenge-share-linkedin', 'challenge-share-facebook', 'challenge-share-bluesky', 'challenge-share-instagram', 'challenge-copy-link', 'challenge-result-trainers']) {
      await w.get(`[data-testid="${id}"]`).trigger('click')
    }
    await flushPromises()
    const events = await Promise.all(beacon.mock.calls.map(async ([url, body]) => ({ url, ...JSON.parse(await body.text()) })))
    expect(events.map(e => [e.event, e.detail])).toEqual([
      ['share', 'linkedin'], ['share', 'facebook'], ['share', 'bluesky'], ['share', 'instagram'], ['share', 'copy'], ['trainer_cta', '']
    ])
    expect(events[0].url).toMatch(/\/public\/challenges\/6\/events$/)
    open.mockRestore()
  })
})
