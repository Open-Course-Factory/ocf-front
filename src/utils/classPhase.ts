import type { ClassGroup } from '../types/group'

type Dated = Pick<ClassGroup, 'course_days'> & Partial<Pick<ClassGroup, 'archived_at'>>

export type ClassPhase = 'upcoming' | 'running' | 'ended' | 'archived'

/** The first and last course days of a class (YYYY-MM-DD), or null when it has none. */
export function classPeriod(group: Pick<ClassGroup, 'course_days'>): { first: string, last: string } | null {
  const days = [...(group.course_days ?? [])].sort()
  return days.length ? { first: days[0], last: days[days.length - 1] } : null
}

/**
 * Where a class stands on `today` (YYYY-MM-DD). archived_at is the one flag for
 * "archived" (ocf-core#491); the course days are the only dates a class has, so
 * a class without them is running.
 */
export function classPhase(group: Dated, today: string): ClassPhase {
  if (group.archived_at) return 'archived'
  const period = classPeriod(group)
  if (!period) return 'running'
  if (today < period.first) return 'upcoming'
  return today > period.last ? 'ended' : 'running'
}
