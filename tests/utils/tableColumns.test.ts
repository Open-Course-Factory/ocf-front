import { describe, it, expect } from 'vitest'
import { columnsFromFieldList, entityListLayout } from '../../src/utils/tableColumns'
import { buildFieldList, field } from '../../src/utils/fieldBuilder'

/**
 * Contract for `columnsFromFieldList(fieldList)`:
 *   - only fields with display===true become columns
 *   - insertion order of the fieldList Map is preserved
 *   - column.key = field name, column.label = field.label
 *   - column.format is derived from field.displayValue when present, else undefined
 */
describe('columnsFromFieldList', () => {
  it('maps only display===true fields, preserving field order', () => {
    const fieldList = buildFieldList([
      field('id').hidden(),
      field('name', 'Full name'),
      field('secret').hidden(),
      field('role', 'Role'),
    ])

    const columns = columnsFromFieldList(fieldList)

    expect(columns.map((c) => c.key)).toEqual(['name', 'role'])
  })

  it('carries the field label onto the column', () => {
    const fieldList = buildFieldList([field('email', 'Email address')])

    const [column] = columnsFromFieldList(fieldList)

    expect(column.key).toBe('email')
    expect(column.label).toBe('Email address')
  })

  it('derives column.format from field.displayValue when present', () => {
    const fieldList = buildFieldList([
      field('created', 'Created').withDisplayFormatter((v) => `D:${v}`),
    ])

    const [column] = columnsFromFieldList(fieldList)

    expect(column.format).toBeTypeOf('function')
    expect(column.format!('2024-01-01', {})).toBe('D:2024-01-01')
  })

  it('leaves column.format undefined when the field has no displayValue', () => {
    const fieldList = buildFieldList([field('name', 'Name')])

    const [column] = columnsFromFieldList(fieldList)

    expect(column.format).toBeUndefined()
  })
})

/**
 * Contract for `entityListLayout(fieldList)`, the generic list's reading of a
 * store: a title and a second line in the first cell, three data columns, and
 * every other displayed field folded under the title.
 */
describe('entityListLayout', () => {
  it('shows the fields a store marks as list columns, in their order', () => {
    const fieldList = buildFieldList([
      field('name', 'Name'),
      field('price', 'Price').listColumn(),
      field('role', 'Role'),
      field('in_catalog', 'In catalogue').listColumn(),
    ])

    const layout = entityListLayout(fieldList)

    expect(layout.columns.map((c) => c.key)).toEqual(['price', 'in_catalog'])
    expect(layout.detailKeys).toEqual(['role'])
  })

  it('falls back to the first three displayed fields after the title and the second line', () => {
    const fieldList = buildFieldList([
      field('id').hidden(),
      field('name', 'Name'),
      field('description', 'Description').textarea(),
      field('a', 'A'),
      field('notes', 'Notes').textarea(),
      field('b', 'B'),
      field('c', 'C'),
      field('d', 'D'),
    ])

    const layout = entityListLayout(fieldList)

    expect(layout.titleKey).toBe('name')
    expect(layout.secondLineKey).toBe('description')
    expect(layout.columns.map((c) => c.key)).toEqual(['a', 'b', 'c'])
    expect(layout.detailKeys).toEqual(['notes', 'd'])
  })

  it('takes the second line a store marks, and titles with the first displayed field when no name exists', () => {
    const fieldList = buildFieldList([
      field('invoice_number', 'Invoice'),
      field('label', 'Label').secondLine(),
      field('amount', 'Amount'),
    ])

    const layout = entityListLayout(fieldList)

    expect(layout.titleKey).toBe('invoice_number')
    expect(layout.secondLineKey).toBe('label')
    expect(layout.columns.map((c) => c.key)).toEqual(['amount'])
  })

  it('reads an empty field list as a list with no column', () => {
    expect(entityListLayout(new Map())).toEqual({ titleKey: undefined, secondLineKey: undefined, columns: [], detailKeys: [] })
  })
})
