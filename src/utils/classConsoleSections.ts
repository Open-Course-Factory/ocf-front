import { classDisplayName, isInactiveClass, type TeacherGroupSummary } from '../services/domain/scenario/teacherService'

export interface ClassConsoleRow {
  summary: TeacherGroupSummary
  /** "Linux B3", or "Réseaux B1 › Groupe TP2" for a group run without its class. */
  label: string
  /** The class's groups the caller runs, listed under its name. */
  groups: TeacherGroupSummary[]
  groupOnly: boolean
}

export interface ClassConsoleSection {
  organizationId: string
  name: string
  rows: ClassConsoleRow[]
}

/**
 * Mes classes (board 455, Main; decisions 2, 3, 5): every organisation the
 * caller teaches in, one section each. A group whose class the caller runs sits
 * under that class's name; one run alone gets its own row, named after both.
 * Live classes first, the ones to step into now, then by name.
 */
export function classConsoleSections(
  summaries: TeacherGroupSummary[],
  organizations: { id: string, name: string }[],
  showArchived: boolean,
  locale?: string,
): ClassConsoleSection[] {
  const listed = new Set(summaries.map(s => s.group_id))
  const groupsOf = (classId: string) => summaries
    .filter(s => s.parent_group_id === classId)
    .sort((a, b) => classDisplayName(a).localeCompare(classDisplayName(b), locale))

  const rows: (ClassConsoleRow & { organizationId: string })[] = summaries
    .filter(s => showArchived || !isInactiveClass(s))
    .filter(s => !s.parent_group_id || !listed.has(s.parent_group_id))
    .map(s => {
      const groupOnly = !!s.parent_group_id
      return {
        summary: s,
        label: groupOnly && s.parent_display_name ? `${s.parent_display_name} › ${classDisplayName(s)}` : classDisplayName(s),
        groups: groupOnly ? [] : groupsOf(s.group_id),
        groupOnly,
        organizationId: s.organization_id ?? '',
      }
    })
    .sort((a, b) => Number(b.summary.live_session_count > 0) - Number(a.summary.live_session_count > 0)
      || a.label.localeCompare(b.label, locale))

  return organizations
    .map(org => ({ organizationId: org.id, name: org.name, rows: rows.filter(r => r.organizationId === org.id) }))
    .filter(section => section.rows.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, locale))
}
