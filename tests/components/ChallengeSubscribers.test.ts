/**
 * The challenges' mailing list, for administrators: every address, whether
 * it confirmed, and the last challenge it was told about.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import axios from 'axios'
import { createTestI18n } from '../helpers/entityModalHelper'
import ChallengeSubscribers from '../../src/components/Pages/Admin/ChallengeSubscribers.vue'

vi.mock('axios')

const SUBSCRIBERS = [
  { id: 's-1', email: 'ana@example.org', lang: 'fr', confirmed_at: '2026-11-03T10:00:00Z', last_sent_number: 5, created_at: '2026-11-03T09:58:00Z' },
  { id: 's-2', email: 'ben@example.org', lang: 'en', confirmed_at: null, last_sent_number: 0, created_at: '2026-12-07T18:00:00Z' },
  { id: 's-3', email: 'cleo@example.org', lang: 'fr', confirmed_at: '2026-11-20T08:00:00Z', last_sent_number: 5, created_at: '2026-11-20T07:59:00Z' }
]

beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(axios.get).mockReset().mockResolvedValue({ data: { data: SUBSCRIBERS, totalPages: 1 } })
})

async function mountPage() {
  const w = mount(ChallengeSubscribers, { global: { plugins: [createTestI18n()] } })
  await flushPromises()
  return w
}

describe('ChallengeSubscribers', () => {
  it('counts the confirmed addresses and those still waiting, over the whole list', async () => {
    const w = await mountPage()
    expect(String(vi.mocked(axios.get).mock.calls[0][0])).toMatch(/^\/challenge-subscribers\?/)
    expect(w.get('[data-testid="challenge-subscribers-counts"]').text()).toBe('2 confirmed addresses, 1 waiting for confirmation')
  })

  it('shows each address with its language, its status and the last challenge it got', async () => {
    const w = await mountPage()
    const cells = (id: string) => w.get(`[data-testid="challenge-subscriber-${id}"]`).findAll('td').map(c => c.text())
    expect(cells('s-1')).toEqual(['ana@example.org', 'French', 'Confirmed on 03/11/2026', '03/11/2026', '#5'])
    expect(cells('s-2')).toEqual(['ben@example.org', 'English', 'Waiting for confirmation', '07/12/2026', '—'])
  })
})
