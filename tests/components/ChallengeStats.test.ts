/**
 * The administrators' view of the public challenges' measurement: the funnel
 * by device, where visits come from, why visitors were turned away, the
 * shares and the trainer link.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import axios from 'axios'
import ChallengeStats from '../../src/components/Pages/Admin/ChallengeStats.vue'

vi.mock('axios')

function stats(challenges: unknown[]) {
  vi.mocked(axios.get).mockResolvedValue({ data: { challenges } })
}

async function mountPage() {
  const i18n = createI18n({ legacy: false, locale: 'en', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(ChallengeStats, { global: { plugins: [i18n], stubs: { 'router-link': true } } })
  await flushPromises()
  return w
}

function row(w: Awaited<ReturnType<typeof mountPage>>, testid: string): string[] {
  return w.get(`[data-testid="${testid}"]`).findAll('td, th').map(c => c.text())
}

beforeEach(() => { vi.mocked(axios.get).mockReset() })

describe('ChallengeStats', () => {
  it('reads the stats from ocf-core', async () => {
    stats([])
    await mountPage()
    expect(axios.get).toHaveBeenCalledWith('/challenge-stats')
  })

  it('says so when nothing has been measured yet', async () => {
    stats([])
    const w = await mountPage()
    expect(w.text()).toContain('No challenge published yet')
  })

  it('shows every device, counts missing ones as zero, and the rates of each step', async () => {
    stats([{
      number: 3, title_fr: 'Le disque est plein', title_en: 'The disk is full', publish_at: '2026-11-30T08:00:00Z',
      by_device: [{ device: 'desktop', view: 40, refused: 0, start: 20, full: 1, ready: 10, finish: 4 }],
      views_by_source: [{ source: 'linkedin', count: 30 }],
      refusals: [],
      shares: [{ channel: 'copy', count: 2 }],
      trainer_cta: 5
    }])
    const w = await mountPage()
    expect(w.text()).toContain('#3 · The disk is full')
    expect(row(w, 'stats-3-desktop')).toEqual(['Computer', '40', '0', '20', '1', '10', '4', '25 %', '40 %'])
    expect(row(w, 'stats-3-phone')).toEqual(['Phone', '0', '0', '0', '0', '0', '0', '—', '—'])
    expect(row(w, 'stats-3-source-linkedin')).toEqual(['LinkedIn', '30'])
    expect(row(w, 'stats-3-source-direct')).toEqual(['Direct', '0'])
    expect(row(w, 'stats-3-refusal-memory')).toEqual(['Memory', '0'])
    expect(row(w, 'stats-3-share-copy')).toEqual(['Copied link', '2'])
    expect(w.get('[data-testid="stats-3-cta"]').text()).toContain('5')
  })

  it('breaks the starts, the ready runs and the finishes down by level', async () => {
    stats([{
      number: 5, title_fr: 'Deux niveaux', title_en: 'Two levels', publish_at: '2026-12-07T08:00:00Z',
      by_device: [], views_by_source: [], refusals: [], shares: [], trainer_cta: 0,
      by_level: [{ level: 'expert', start: 4, ready: 2 }, { level: 'discovery', start: 10, ready: 8, finish: 6 }]
    }])
    const w = await mountPage()
    expect(row(w, 'stats-5-level-discovery')).toEqual(['Discovery', '10', '8', '6', '75 %'])
    expect(row(w, 'stats-5-level-expert')).toEqual(['Expert', '4', '2', '0', '0 %'])
  })

  it('leaves the level table out for counts from before the levels', async () => {
    stats([{ number: 2, title_fr: 'Ancien', title_en: 'Old', publish_at: '2026-11-23T08:00:00Z', by_device: [], views_by_source: [], refusals: [], shares: [], trainer_cta: 0 }])
    const w = await mountPage()
    expect(w.find('[data-testid="stats-2-levels"]').exists()).toBe(false)
  })

  it('shows an error when the stats cannot be read', async () => {
    vi.mocked(axios.get).mockImplementation(async () => { throw Object.assign(new Error('Request failed with status code 500'), { isAxiosError: true, response: { status: 500, data: {} } }) })
    const w = await mountPage()
    expect(w.text()).toContain('Could not read the challenge statistics')
  })
})
