/**
 * Mes classes (board 455, Main; decisions 2, 3 and 5): one section per
 * organisation, one row per class, its groups under its name, and a row of its
 * own for a group run without its class, named "Class › Group". Live classes
 * come first, then by name; archived ones only when asked for.
 */
import { describe, it, expect } from 'vitest'
import { classConsoleSections } from '../../src/utils/classConsoleSections'
import type { TeacherGroupSummary } from '../../src/services/domain/scenario/teacherService'

const summary = (fields: Partial<TeacherGroupSummary>) => ({
  group_id: 'x', name: '', display_name: '', organization_id: 'org-a', caller_role: 'owner', is_active: true, is_expired: false,
  member_count: 0, live_session_count: 0, assignments: [], ...fields,
}) as TeacherGroupSummary
const ORGS = [{ id: 'org-a', name: 'Solution Exemple' }, { id: 'org-b', name: 'École Exemple' }]

describe('the sections of Mes classes', () => {
  const SUMMARIES = [
    summary({ group_id: 'b3', display_name: 'Linux B3' }),
    summary({ group_id: 'b3b', display_name: 'Groupe B', parent_group_id: 'b3', parent_display_name: 'Linux B3' }),
    summary({ group_id: 'b3a', display_name: 'Groupe A', parent_group_id: 'b3', parent_display_name: 'Linux B3' }),
    summary({ group_id: 'm2', display_name: 'Docker M2', live_session_count: 3 }),
    summary({ group_id: 'b2', display_name: 'Linux B2', archived_at: '2026-10-11T00:00:00Z' }),
    summary({ group_id: 'tp2', display_name: 'Groupe TP2', organization_id: 'org-b', parent_group_id: 'r1', parent_display_name: 'Réseaux B1' }),
  ]

  it('gives each organisation its section, named, in name order', () => {
    const sections = classConsoleSections(SUMMARIES, ORGS, false)

    expect(sections.map(s => s.name)).toEqual(['École Exemple', 'Solution Exemple'])
  })

  it("lists a class's groups under it, and a group run alone as Class › Group", () => {
    const [ecole, solution] = classConsoleSections(SUMMARIES, ORGS, false)

    expect(solution.rows.map(r => r.label)).toEqual(['Docker M2', 'Linux B3'])
    expect(solution.rows[1].groups.map(g => g.display_name)).toEqual(['Groupe A', 'Groupe B'])
    expect(ecole.rows.map(r => [r.label, r.groupOnly])).toEqual([['Réseaux B1 › Groupe TP2', true]])
  })

  it('shows the archived classes only when asked', () => {
    const labels = (showArchived: boolean) => classConsoleSections(SUMMARIES, ORGS, showArchived)[1].rows.map(r => r.label)

    expect(labels(false)).not.toContain('Linux B2')
    expect(labels(true)).toEqual(['Docker M2', 'Linux B2', 'Linux B3'])
  })

  it('leaves out an organisation with nothing to show', () => {
    expect(classConsoleSections([SUMMARIES[4]], ORGS, false)).toEqual([])
  })
})
