/** What the "En direct" page says of a learner, in French: the list, the screens and the panel all use it. */
import { describe, it, expect } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { useLearnerWords, spokenMinutes } from '../../src/composables/useLearnerWords'
import type { LearnerState, LiveRow } from '../../src/composables/useClassLive'
import type { LearnerAssignmentProgress } from '../../src/services/domain/scenario/teacherService'

function words() {
  let found!: ReturnType<typeof useLearnerWords>
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} } })
  mount(defineComponent({ setup() { found = useLearnerWords(); return () => h('i') } }), { global: { plugins: [i18n] } })
  return found
}

const NOW = Date.parse('2026-12-17T10:00:00Z')
const row = (state: LearnerState, lab: Partial<LearnerAssignmentProgress> | null, rest: Partial<LiveRow> = {}): LiveRow => ({
  userId: 'u', name: 'Léa', state, unopened: [],
  lab: lab && {
    assignment_id: 'a', scenario_id: 's', scenario_title: 'Lab', status: 'in_progress', current_step: 3, current_step_number: 4,
    total_steps: 12, hints_used: 0, waiting_at_gate: false, failed_attempts: 0, present: true, needs_help: false, ...lab
  },
  ...rest
})

describe('useLearnerWords', () => {
  it.each<[string, LiveRow]>([
    ['14 min sur l\'étape, 5 essais ratés', row('help', { failed_attempts: 5, current_step_elapsed_seconds: 840 })],
    ['Rien depuis 11 min', row('help', { failed_attempts: 1 }, { lastActivityAt: '2026-12-17T09:49:00Z' })],
    ['La machine n\'a pas pu démarrer', row('help', { session_status: 'setup_failed' })],
    ['Attend l\'ouverture de l\'étape 5', row('waiting', {})],
    ['Vient d\'arriver sur l\'étape', row('working', { current_step_elapsed_seconds: 20 })],
    ['3 min sur l\'étape', row('working', { current_step_elapsed_seconds: 190 })],
    ['La machine se prépare', row('working', { session_status: 'provisioning' })],
    ['A fini en 48 min, note 81 %', row('done', { status: 'completed', grade: 81.2, started_at: '2026-12-17T09:00:00Z', completed_at: '2026-12-17T09:48:30Z' })],
    ['N\'est sur aucun lab de la classe', row('away', null)],
    ['Sur le lab «\u00a0Docker\u00a0»', row('elsewhere', null, { elsewhereOn: 'Docker' })],
    ['Sur une machine, sans lab', row('elsewhere', null)],
    ['A quitté le lab à l\'étape 4', row('away', { session_status: 'active' })],
    ['A abandonné le lab à l\'étape 4', row('away', { session_status: 'abandoned' })]
  ])('says "%s"', (expected, learner) => {
    expect(words().reason(learner, NOW)).toBe(expected)
  })

  it('places the learner in the lab', () => {
    const { stepWord, percent } = words()

    expect([stepWord(row('working', {})), percent(row('working', {}))]).toEqual(['Étape 4/12', 25])
    expect([stepWord(row('done', { status: 'completed' })), percent(row('done', { status: 'completed' }))]).toEqual(['Terminé', 100])
    expect([stepWord(row('away', null)), percent(row('away', null))]).toEqual(['Absent', 0])
    expect(percent(row('working', { total_steps: 0 }))).toBe(0)
  })

  it('speaks of hours past sixty minutes', () => {
    expect(spokenMinutes(3900)).toBe('1 h 05')
  })
})
