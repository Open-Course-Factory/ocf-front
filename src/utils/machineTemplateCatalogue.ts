import type { CategoryRef, MachineTemplateCategory } from '../types/machineTemplate'
import { templatesForLab } from './machineTemplateRules'

/** The templates of one category; id and name are '' for those without one. */
export interface CategoryGroup<T> {
  id: string
  name: string
  name_en?: string | null
  templates: T[]
}

/** The name a category shows: the English one in English when it has one, the French one otherwise. */
export function categoryLabel(category: { name: string, name_en?: string | null }, locale: string): string {
  return (locale === 'en' && category.name_en) || category.name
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
    if (!groups.has(id)) groups.set(id, { id, name: template.category?.name ?? '', name_en: template.category?.name_en, templates: [] })
    groups.get(id)!.templates.push(template)
  }
  const order = new Map(categories.map(c => [c.id, c.display_order]))
  const rank = (group: CategoryGroup<T>) => (!group.id ? 2 : order.has(group.id) ? 0 : 1)
  return [...groups.values()].sort((a, b) =>
    rank(a) - rank(b) ||
    (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0) ||
    a.name.localeCompare(b.name))
}

interface CatalogueTemplate {
  id?: string
  name: string
  title?: string
  description?: string
  category?: CategoryRef | null
  organization_id?: string | null
  is_public?: boolean
  lab_owned?: boolean
  frozen_at?: string | null
  machine_display?: string
}

export interface CatalogueFilter {
  organizationId: string | null | undefined
  /** The category to keep: '' keeps the uncategorised; absent or null keeps them all. */
  categoryId?: string | null
  search?: string
  /** Whether the platform shows desktops (local_machine_desktop). */
  desktopOn: boolean
}

/**
 * The templates a member can start from the catalogue, narrowed by the chosen
 * category and the search. Which ones an organization may use is the rule a
 * lab's template picker follows (templatesForLab): the same, with no current one.
 */
export function catalogueTemplates<T extends CatalogueTemplate>(templates: T[], filter: CatalogueFilter): T[] {
  const search = filter.search?.trim().toLowerCase() ?? ''
  return templatesForLab(templates, filter.organizationId, '', filter.desktopOn)
    .filter(t => filter.categoryId == null || (t.category?.id ?? '') === filter.categoryId)
    .filter(t => !search || [t.title, t.name, t.description].some(text => text?.toLowerCase().includes(search)))
}
