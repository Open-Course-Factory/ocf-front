import type { CategoryRef, MachineTemplateCategory } from '../types/machineTemplate'

/** The templates of one category; id and name are '' for those without one. */
export interface CategoryGroup<T> {
  id: string
  name: string
  templates: T[]
}

/**
 * Groups templates by category, in the categories' display order. A category
 * the list does not hold (deleted, or the list could not be read) comes after
 * the known ones by name, and the uncategorised last; each group keeps the
 * order it was given.
 */
export function groupByCategory<T extends { category?: CategoryRef | null }>(
  templates: T[],
  categories: Pick<MachineTemplateCategory, 'id' | 'display_order'>[]
): CategoryGroup<T>[] {
  const groups = new Map<string, CategoryGroup<T>>()
  for (const template of templates) {
    const id = template.category?.id ?? ''
    if (!groups.has(id)) groups.set(id, { id, name: template.category?.name ?? '', templates: [] })
    groups.get(id)!.templates.push(template)
  }
  const order = new Map(categories.map(c => [c.id, c.display_order]))
  const rank = (group: CategoryGroup<T>) => (!group.id ? 2 : order.has(group.id) ? 0 : 1)
  return [...groups.values()].sort((a, b) =>
    rank(a) - rank(b) ||
    (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0) ||
    a.name.localeCompare(b.name))
}
