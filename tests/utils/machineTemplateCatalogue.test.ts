import { describe, it, expect } from 'vitest'
import { groupByCategory } from '../../src/utils/machineTemplateCatalogue'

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

  it('gives no group for an empty list', () => {
    expect(groupByCategory([], categories)).toEqual([])
  })
})
