/**
 * The challenges' admin page is their schedule: the coming ones, this
 * week's, the past ones, with a warning when no e-mail can leave at all.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import axios from 'axios'
import { createTestI18n } from '../helpers/entityModalHelper'

vi.mock('axios')
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push: vi.fn(), resolve: (to: any) => ({ href: `/challenges/${to.params.number}` }) }),
}))

import AdminChallenges from '../../src/components/Pages/Admin/Challenges.vue'

const DAY = 24 * 3600_000
const at = (days: number) => new Date(Date.now() + days * DAY).toISOString()
const challenge = (number: number, days: number) => ({
  id: `c-${number}`, number, scenario_id: `sc-${number}`, publish_at: at(days),
  title_fr: `Défi ${number}`, title_en: `Challenge ${number}`, hook_fr: 'h', hook_en: 'h'
})

const LABS = [
  { id: 'sc-4', title: 'Lab du défi 4', kind: 'course' },
  { id: 'sc-7', title: 'Le lab du prochain défi', kind: 'challenge' },
  { id: 'sc-8', title: 'Un lab de cours', kind: 'course' }
]
let challenges: unknown[] = []
let status = { links_enabled: true, interval_minutes: 1 }

beforeEach(() => {
  setActivePinia(createPinia())
  challenges = [challenge(4, -8), challenge(5, -1), challenge(6, 6)]
  status = { links_enabled: true, interval_minutes: 1 }
  vi.mocked(axios.get).mockReset().mockImplementation(async (url: string) => {
    if (url === '/challenges/mailing-status') return { data: status }
    if (url.startsWith('/challenge-mailings')) return { data: { data: [], totalPages: 1 } }
    if (url.startsWith('/scenarios')) return { data: { data: LABS, totalPages: 1 } }
    if (url.startsWith('/challenges')) return { data: { data: challenges, totalPages: 1 } }
    return { data: { data: [], totalPages: 1 } }
  })
})

// The generated form is EntityModal's own concern: here, only whether it opens and on what.
const EntityModalStub = defineComponent({
  props: { visible: Boolean, entity: Object },
  setup: (props) => () => props.visible ? h('div', { 'data-testid': 'challenge-form' }, props.entity ? `edit ${props.entity.id}` : 'new') : null
})

async function mountPage() {
  const w = mount(AdminChallenges, { global: { plugins: [createTestI18n()], stubs: { EntityModal: EntityModalStub } } })
  await flushPromises()
  return w
}

const numbersIn = (w: Awaited<ReturnType<typeof mountPage>>, section: string) =>
  w.get(`[data-testid="challenge-schedule-${section}"]`).findAll('[data-testid^="challenge-schedule-row-"]').map(r => r.attributes('data-testid'))

describe('Admin challenges — the schedule', () => {
  it('shows the coming challenges, this week\'s and the past ones apart', async () => {
    const w = await mountPage()
    expect(numbersIn(w, 'upcoming')).toEqual(['challenge-schedule-row-6'])
    expect(numbersIn(w, 'current')).toEqual(['challenge-schedule-row-5'])
    expect(numbersIn(w, 'past')).toEqual(['challenge-schedule-row-4'])
  })

  it('warns that no e-mail leaves while the link key is missing', async () => {
    expect((await mountPage()).find('[data-testid="challenge-links-disabled"]').exists()).toBe(false)
    status = { links_enabled: false, interval_minutes: 1 }
    expect((await mountPage()).get('[data-testid="challenge-links-disabled"]').text()).toContain('CHALLENGE_LINK_KEY')
  })

  it('opens the form empty to add a challenge, and filled to edit one', async () => {
    const w = await mountPage()
    await w.get('[data-testid="challenge-add"]').trigger('click')
    expect(w.get('[data-testid="challenge-form"]').text()).toBe('new')
    await w.get('[data-testid="challenge-schedule-row-6"] [data-testid="challenge-edit"]').trigger('click')
    expect(w.get('[data-testid="challenge-form"]').text()).toBe('edit c-6')
  })

  it('says so when no challenge is scheduled yet', async () => {
    challenges = []
    const w = await mountPage()
    expect(w.find('[data-testid="challenge-schedule-empty"]').exists()).toBe(true)
  })

  it('offers the challenge labs in the real form, with the labs the challenges already play', async () => {
    const w = mount(AdminChallenges, { global: { plugins: [createTestI18n()] }, attachTo: document.body })
    await flushPromises()
    await w.get('[data-testid="challenge-add"]').trigger('click')
    const offered = w.get('select#scenario_id').findAll('option').map(o => o.text())
    expect(offered).toContain('Le lab du prochain défi')
    expect(offered).toContain('Lab du défi 4')
    expect(offered).not.toContain('Un lab de cours')
    w.unmount()
  })
})
