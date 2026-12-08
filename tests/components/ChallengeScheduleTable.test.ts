/**
 * One section of the challenges' schedule: each challenge, when it opens,
 * when its e-mail leaves, what it still lacks, and the ways to its lab, its
 * page and its e-mail.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import axios from 'axios'
import { computed, ref } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'
import type { ScheduleRow } from '../../src/services/domain/challenges/challengeSchedule'

vi.mock('axios')

const push = vi.fn()
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRouter: () => ({ push, resolve: (to: any) => ({ href: `/challenges/${to.params.number}` }) }),
}))
const conceptionEnabled = ref(true)
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: (key: string) => computed(() => key === 'scenario_conception' && conceptionEnabled.value) }),
}))

import ChallengeScheduleTable from '../../src/components/Challenges/ChallengeScheduleTable.vue'

const NOW = Date.parse('2026-12-08T12:00:00+01:00')

function row(more: Partial<ScheduleRow> = {}, challenge: Record<string, unknown> = {}): ScheduleRow {
  return {
    challenge: {
      id: 'c-6', number: 6, scenario_id: 'sc-9', publish_at: '2026-12-15T09:00:00+01:00',
      title_fr: 'Les journaux', title_en: 'The logs', hook_fr: 'h', hook_en: 'h', ...challenge
    },
    mail: { kind: 'atOpening' },
    warnings: [],
    ...more
  }
}

const mountTable = (rows: ScheduleRow[], section: 'upcoming' | 'current' | 'past' = 'upcoming') =>
  mount(ChallengeScheduleTable, { props: { rows, section, now: NOW }, global: { plugins: [createTestI18n()] } })

/** The row's less frequent actions sit behind its ⋯ menu. */
async function openMore(w: ReturnType<typeof mountTable>) {
  await w.get('[data-testid="challenge-more"] button').trigger('click')
}

const cell = (w: ReturnType<typeof mountTable>, name: string) => w.get(`[data-testid="challenge-schedule-${name}"]`).text()

beforeEach(() => {
  push.mockClear()
  conceptionEnabled.value = true
})

describe('ChallengeScheduleTable — what each row says', () => {
  it('says a coming challenge opens by itself, and in how long', () => {
    const w = mountTable([row()])
    expect(cell(w, 'opens')).toContain('Opens automatically on Tuesday 15 Dec at 09:00')
    expect(cell(w, 'opens')).toContain('in 7 days')
  })

  it('says when the e-mail leaves, or why none does', () => {
    expect(cell(mountTable([row()]), 'mail')).toBe('Leaves as it opens')
    expect(cell(mountTable([row({ mail: { kind: 'none' } })]), 'mail')).toBe('No e-mail: another challenge opens at the same time')
    const sent = { id: 'm', number: 6, started_at: '2026-12-08T09:00:20+01:00', last_sent_at: '2026-12-08T09:04:00+01:00', recipients: 40, failed: 2 }
    expect(cell(mountTable([row({ mail: { kind: 'sent', mailing: sent } })], 'current'), 'mail')).toBe('Sent on 8 Dec at 09:00: 40 recipients, 2 addresses failed')
  })

  it('says a coming challenge is ready, or what it lacks', () => {
    expect(cell(mountTable([row()]), 'readiness')).toBe('Ready')
    const lacking = row({ warnings: [{ kind: 'noExpertLevel' }, { kind: 'notAWeekLater', days: 6 }] })
    expect(cell(mountTable([lacking]), 'readiness')).toBe('No Expert level Opens 6 days after the previous challenge')
  })

  it('shows no readiness for a challenge already out', () => {
    expect(mountTable([row()], 'past').find('[data-testid="challenge-schedule-readiness"]').exists()).toBe(false)
  })
})

describe('ChallengeScheduleTable — row actions', () => {
  it('shows only the edit button and the page link, the rest behind the ⋯ menu', () => {
    const w = mountTable([row()])
    expect(w.findAll('.ocf-challenge-schedule-actions > .btn').map((b) => b.attributes('data-testid')))
      .toEqual(['challenge-edit', 'challenge-public-page'])
    expect(w.find('[data-testid="challenge-delete"]').exists()).toBe(false)
  })

  it('opens the challenge\'s lab, and its expert lab when it has one, in the editor', async () => {
    const w = mountTable([row({}, { expert_scenario_id: 'sc-10' })])
    await openMore(w)
    await w.get('[data-testid="challenge-edit-scenario"]').trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'ScenarioEditor', query: { scenarioId: 'sc-9' } })
    await openMore(w)
    await w.get('[data-testid="challenge-edit-expert-scenario"]').trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'ScenarioEditor', query: { scenarioId: 'sc-10' } })
    const single = mountTable([row()])
    await openMore(single)
    expect(single.find('[data-testid="challenge-edit-expert-scenario"]').exists()).toBe(false)
  })

  it('offers no editor while the lab editor feature is off', async () => {
    conceptionEnabled.value = false
    const w = mountTable([row()])
    await openMore(w)
    expect(w.find('[data-testid="challenge-edit-scenario"]').exists()).toBe(false)
  })

  it('opens the preview of a coming challenge in this tab, where the session is', () => {
    const coming = mountTable([row()]).get('[data-testid="challenge-public-page"]')
    expect(coming.attributes('href')).toBe('/challenges/6')
    expect(coming.attributes('target')).toBeUndefined()
    expect(coming.text()).toBe('Preview the challenge')
  })

  it('opens the public page of a challenge out in a new tab', () => {
    const out = mountTable([row()], 'past').get('[data-testid="challenge-public-page"]')
    expect(out.attributes('target')).toBe('_blank')
    expect(out.text()).toBe('Public page')
  })

  it('opens the e-mail preview from the menu, and keeps it open once the menu closes', async () => {
    vi.mocked(axios.get).mockResolvedValue({ data: { subject: 'Challenge #6', html: '<p>Hello</p>' } })
    const w = mountTable([row()])
    await openMore(w)
    await w.get('[data-testid="challenge-mail-preview"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="challenge-delete"]').exists()).toBe(false)
    expect(w.get('[data-testid="challenge-mail-preview-frame"]').attributes('srcdoc')).toBe('<p>Hello</p>')
  })

  it('asks the page to edit or delete the challenge', async () => {
    const w = mountTable([row()])
    await w.get('[data-testid="challenge-edit"]').trigger('click')
    await openMore(w)
    await w.get('[data-testid="challenge-delete"]').trigger('click')
    expect(w.emitted('edit')?.[0][0]).toMatchObject({ id: 'c-6' })
    expect(w.emitted('remove')?.[0][0]).toMatchObject({ id: 'c-6' })
  })
})
