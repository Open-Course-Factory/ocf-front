import { describe, it, expect } from 'vitest'
import { catalogueTemplates, categoryLabel, groupByCategory } from '../../src/utils/machineTemplateCatalogue'

const web = { id: 'c-web', name: 'Web' }
const db = { id: 'c-db', name: 'Database' }
const categories = [
  { ...web, display_order: 1 },
  { ...db, display_order: 2 }
]
const tpl = (name: string, category: { id: string, name: string } | null = null) => ({ name, title: name, category })

describe('groupByCategory', () => {
  it('follows the categories\' display order, the uncategorised last', () => {
    const groups = groupByCategory([tpl('a', db), tpl('b'), tpl('c', web), tpl('d', db)], categories)
    expect(groups.map(g => g.name)).toEqual(['Web', 'Database', ''])
    expect(groups[1].templates.map(t => t.name)).toEqual(['a', 'd'])
    expect(groups[2].templates.map(t => t.name)).toEqual(['b'])
  })

  it('puts a category missing from the list after the known ones, under its own name', () => {
    const groups = groupByCategory([tpl('a', { id: 'c-gone', name: 'Retired' }), tpl('b', web), tpl('c')], categories)
    expect(groups.map(g => g.name)).toEqual(['Web', 'Retired', ''])
  })

  it('keeps the English name of each category', () => {
    const groups = groupByCategory([tpl('a', { ...web, name_en: 'Websites' } as typeof web)], categories)
    expect(groups[0].name_en).toBe('Websites')
  })

  it('gives no group for an empty list', () => {
    expect(groupByCategory([], categories)).toEqual([])
  })
})

describe('catalogueTemplates', () => {
  const templates = [
    { name: 'org-web', title: 'Web server', description: 'nginx ready', organization_id: 'org-1', category: web },
    { name: 'public-db', title: 'PostgreSQL', is_public: true, organization_id: null, category: db },
    { name: 'org-plain', title: 'Plain', organization_id: 'org-1', category: null },
    { name: 'other-org', title: 'Other', organization_id: 'org-2' },
    { name: 'lab-own', title: 'Lab machine', organization_id: 'org-1', lab_owned: true },
    { name: 'frozen', title: 'Old web', organization_id: 'org-1', frozen_at: '2026-12-01T00:00:00Z' }
  ]
  const names = (list: { name: string }[]) => list.map(t => t.name)

  it('offers the current organization\'s templates and the public ones, never a lab\'s own or a frozen one', () => {
    expect(names(catalogueTemplates(templates, { organizationId: 'org-1', desktopOn: true }))).toEqual(['org-web', 'public-db', 'org-plain'])
  })

  it('keeps only the chosen category, or the uncategorised', () => {
    expect(names(catalogueTemplates(templates, { organizationId: 'org-1', desktopOn: true, categoryId: 'c-db' }))).toEqual(['public-db'])
    expect(names(catalogueTemplates(templates, { organizationId: 'org-1', desktopOn: true, categoryId: '' }))).toEqual(['org-plain'])
  })

  it('finds a search in the title, the name or the description, whatever the case', () => {
    expect(names(catalogueTemplates(templates, { organizationId: 'org-1', desktopOn: true, search: 'NGINX' }))).toEqual(['org-web'])
    expect(names(catalogueTemplates(templates, { organizationId: 'org-1', desktopOn: true, search: 'public-' }))).toEqual(['public-db'])
  })

  it('offers only the public templates outside any organization', () => {
    expect(names(catalogueTemplates(templates, { organizationId: '', desktopOn: true }))).toEqual(['public-db'])
  })
})

describe('categoryLabel', () => {
  it('reads the English name in English, the French name otherwise', () => {
    const network = { name: 'Réseau', name_en: 'Networking' }
    expect(categoryLabel(network, 'en')).toBe('Networking')
    expect(categoryLabel(network, 'fr')).toBe('Réseau')
  })

  it('falls back to the French name when there is no English one', () => {
    expect(categoryLabel({ name: 'Réseau' }, 'en')).toBe('Réseau')
    expect(categoryLabel({ name: 'Réseau', name_en: null }, 'en')).toBe('Réseau')
    expect(categoryLabel({ name: 'Réseau', name_en: '' }, 'en')).toBe('Réseau')
  })
})
