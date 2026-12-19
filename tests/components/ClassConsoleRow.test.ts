/**
 * One row of Mes classes (board 455, Main; decisions 3, 4, 17): the name opens
 * En direct, or the results of an archived class; its groups are named under
 * it; presence, idle learners and labs are sentences; the menu reaches the
 * other pages. Every learner figure is stated over the apprenants (#480).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import type { TeacherGroupSummary } from '../../src/services/domain/scenario/teacherService'

import ClassConsoleRow from '../../src/components/Groups/ClassConsoleRow.vue'

const summary = (fields: Partial<TeacherGroupSummary> = {}) => ({
  group_id: 'm2', name: 'docker-m2', display_name: 'Docker M2', organization_id: 'org-a', caller_role: 'manager', is_active: true, is_expired: false,
  member_count: 13, learner_count: 12, live_session_count: 9, idle_member_count: 2, idle_threshold_minutes: 10,
  course_days: ['2026-12-14', '2026-12-19'], assignments: [], ...fields,
}) as TeacherGroupSummary

function mountRow(row: object) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount({ components: { ClassConsoleRow }, props: ['row'], template: '<table><tbody><ClassConsoleRow :row="row" /></tbody></table>' }, {
    props: { row: { label: 'Docker M2', groups: [], groupOnly: false, summary: summary(), ...row } },
    global: {
      plugins: [i18n],
      stubs: {
        RouterLink: { props: ['to'], template: '<a :data-to="JSON.stringify(to)"><slot /></a>' },
        DropdownMenu: { template: '<div class="menu-stub"><slot name="trigger" :open="false" /><slot /></div>' },
      },
    },
  })
}
const linkTo = (w: ReturnType<typeof mountRow>, text: string) => JSON.parse(w.findAll('a').find(a => a.text() === text)!.attributes('data-to')!)

describe('a row of Mes classes', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-17T10:00:00Z')) })
  afterEach(() => { vi.useRealTimers() })

  it('opens En direct from the name, and the results once archived', () => {
    expect(linkTo(mountRow({}), 'Docker M2')).toEqual({ name: 'ClassLive', params: { id: 'm2' } })
    const archived = mountRow({ summary: summary({ archived_at: '2026-12-01T00:00:00Z' }) })
    expect(linkTo(archived, 'Docker M2')).toEqual({ name: 'ClassResults', params: { id: 'm2' } })
  })

  it('says how many of the learners are connected, and who no longer moves on', () => {
    const text = mountRow({}).text()

    expect(text).toContain('9 connectés sur 12')
    expect(text).toContain("2 apprenants n'avancent plus depuis 10 min")
    expect(text).toContain('du 14/12/2026 au 19/12/2026')
    expect(text).toContain('En cours')
  })

  it('names the groups under the class, and says when the caller runs a group alone', () => {
    const groups = [summary({ group_id: 'b3a', display_name: 'Groupe A' }), summary({ group_id: 'b3b', display_name: 'Groupe B' })]
    expect(linkTo(mountRow({ groups }), 'Groupe B')).toEqual({ name: 'ClassLive', params: { id: 'b3b' } })
    expect(mountRow({ groupOnly: true, label: 'Réseaux B1 › Groupe TP2' }).text()).toContain('Vous animez ce groupe, pas toute la classe.')
  })

  it("states each lab's progress over the learners, with its deadline", () => {
    const assignments = [
      { assignment_id: 'a1', scenario_id: 's1', scenario_title: 'Construire une image Docker', started_count: 9, completed_count: 8, class_completion_rate: 66, avg_grade: null },
      { assignment_id: 'a2', scenario_id: 's2', scenario_title: 'Docker Compose', started_count: 2, completed_count: 0, class_completion_rate: 0, avg_grade: null, deadline: '2026-12-18T22:00:00Z' },
    ]
    const text = mountRow({ summary: summary({ assignments: assignments as never }) }).text()

    expect(text).toContain('8 sur 12 ont terminé')
    expect(text).toContain("Personne n'a encore terminé")
    expect(text).toContain('À rendre le 18/12/2026')
  })

  it('offers a lab to a class that has none', () => {
    const w = mountRow({ summary: summary({ assignments: [] }) })

    expect(w.text()).toContain("Cette classe n'a pas encore de lab.")
    expect(linkTo(w, 'Donner un lab')).toEqual({ name: 'ClassScenarios', params: { id: 'm2' } })
  })

  it('reaches the other pages from its menu, without the manager badge', () => {
    const w = mountRow({})
    const items = w.findAll('[role="menuitem"]').map(i => i.text())

    expect(items).toEqual(['Suivre en direct', 'Apprenants', 'Préparer', 'Bilan', 'Réglages'])
    expect(w.text()).not.toContain('Gestionnaire')
  })
})
