/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.

 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.

 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */

import type { FieldConfig } from './fieldBuilder'

/**
 * A single column definition for EntityTable.
 *
 * - `sortValue` extracts the comparable value for sorting (defaults to the
 *   case-insensitive string of `row[key]`).
 * - `format` renders the display value in the default cell.
 */
export interface TableColumn<Row = Record<string, any>> {
  key: string
  label: string
  sortable?: boolean
  sortValue?: (row: Row) => string | number
  format?: (value: any, row: Row) => string
  /** A number read in a column: right-aligned, tabular figures. */
  numeric?: boolean
}

/**
 * Derives table columns from an entity store's `fieldList`, keeping only the
 * displayed fields in their declared order. A field's `displayValue` formatter
 * becomes the column's `format`.
 */
export function columnsFromFieldList<Row = Record<string, any>>(
  fieldList: Map<string, FieldConfig>
): TableColumn<Row>[] {
  const columns: TableColumn<Row>[] = []

  for (const [key, config] of fieldList) {
    if (config.display !== true) continue

    columns.push({
      key,
      label: config.label,
      format: config.displayValue as TableColumn<Row>['format'],
      numeric: config.numeric
    })
  }

  return columns
}

/** How the generic list (Entity.vue) lays out the fields of one store. */
export interface EntityListLayout<Row = Record<string, any>> {
  /** The first cell's title: a name when the store has one. */
  titleKey: string | undefined
  /** The line under the title. */
  secondLineKey: string | undefined
  /** At most three data columns after the first cell. */
  columns: TableColumn<Row>[]
  /** Every other displayed field, folded under the title. */
  detailKeys: string[]
}

/** The fields a row's title is read from, in order (the search reads them too). */
export const TITLE_KEYS = ['display_name', 'title', 'name'] as const
const MAX_COLUMNS = 3
/** Long text or a list of children reads badly squeezed into a column. */
const NOT_A_COLUMN_TYPES = ['textarea', 'advanced-textarea', 'subentity']

/**
 * The fields a store marks with `listColumn()` / `secondLine()` win. Without
 * marks, the title is the store's name field (else its first displayed field),
 * the second line its description, and the columns its first three short
 * displayed fields after those.
 */
export function entityListLayout<Row = Record<string, any>>(
  fieldList: Map<string, FieldConfig>
): EntityListLayout<Row> {
  const displayed = columnsFromFieldList<Row>(fieldList)
  const titleKey: string | undefined = TITLE_KEYS.find((key) => fieldList.get(key)?.display) ?? displayed[0]?.key
  const markedSecondLine = displayed.find((c) => fieldList.get(c.key)!.secondLine)?.key
  const secondLineKey = markedSecondLine ?? (fieldList.get('description')?.display ? 'description' : undefined)

  const rest = displayed.filter((c) => c.key !== titleKey && c.key !== secondLineKey)
  const marked = rest.filter((c) => fieldList.get(c.key)!.listColumn)
  const columns = marked.length > 0
    ? marked
    : rest.filter((c) => !NOT_A_COLUMN_TYPES.includes(fieldList.get(c.key)!.type)).slice(0, MAX_COLUMNS)

  return {
    titleKey,
    secondLineKey,
    columns,
    detailKeys: rest.filter((c) => !columns.includes(c)).map((c) => c.key)
  }
}
