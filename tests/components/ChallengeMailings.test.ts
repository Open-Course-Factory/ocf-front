/**
 * The weekly e-mails sent, for administrators: per challenge, when the
 * sending started and last ran, to how many addresses, how many failed.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import axios from 'axios'
import { createTestI18n } from '../helpers/entityModalHelper'
import ChallengeMailings from '../../src/components/Pages/Admin/ChallengeMailings.vue'

vi.mock('axios')

const MAILINGS = [
  { id: 'm-4', number: 4, started_at: '2026-12-01T09:00:20+01:00', last_sent_at: '2026-12-01T09:03:00+01:00', recipients: 38, failed: 0 },
  { id: 'm-5', number: 5, started_at: '2026-12-08T09:00:20+01:00', last_sent_at: '2026-12-08T09:04:00+01:00', recipients: 40, failed: 2 },
  { id: 'm-3', number: 3, started_at: '2026-11-24T09:00:20+01:00', last_sent_at: '2026-11-24T09:01:00+01:00', recipients: 30, failed: 0 }
]
const CHALLENGES = [
  { id: 'c-4', number: 4, title_fr: 'Les journaux', title_en: 'The logs', publish_at: '2026-12-01T09:00:00+01:00' },
  { id: 'c-5', number: 5, title_fr: 'Les droits', title_en: 'Permissions', publish_at: '2026-12-08T09:00:00+01:00' }
]

beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(axios.get).mockReset().mockImplementation(async (url: string) =>
    ({ data: { data: url.startsWith('/challenge-mailings') ? MAILINGS : CHALLENGES, totalPages: 1 } }))
})

async function mountPage() {
  const w = mount(ChallengeMailings, { global: { plugins: [createTestI18n()] } })
  await flushPromises()
  return w
}

describe('ChallengeMailings', () => {
  it('lists each sending, newest challenge first, with its challenge\'s title and its counts', async () => {
    const w = await mountPage()
    const rows = w.findAll('[data-testid^="challenge-mailing-"]')
    expect(rows.map(r => r.attributes('data-testid'))).toEqual(['challenge-mailing-5', 'challenge-mailing-4', 'challenge-mailing-3'])
    const cells = rows[0].findAll('td').map(c => c.text())
    expect(cells.slice(0, 1).concat(cells.slice(3, 5))).toEqual(['#5 · Permissions', '40', '2'])
    expect(cells[1]).toContain('8 Dec')
  })

  it('offers the e-mail\'s preview, unless its challenge was deleted', async () => {
    const w = await mountPage()
    const preview = (n: number) => w.get(`[data-testid="challenge-mailing-${n}"] [data-testid="challenge-mail-preview"]`)
    expect(preview(5).attributes('disabled')).toBeUndefined()
    expect(preview(3).attributes('disabled')).toBeDefined()
    expect(w.get('[data-testid="challenge-mailing-3"]').text()).toContain('#3 · Deleted challenge')
  })
})
