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

/**
 * The one reading of an entity's field as text, for every place the generic
 * list shows it (its columns, its folded details, the first cell): the store's
 * own formatter first, then a select's option label, a parent's name, and the
 * formats the field name implies (date, price in cents, size, duration, count).
 */

import { useI18n } from 'vue-i18n'
import { formatStorageSize, formatDuration, formatMinutes } from '../utils/formatters'
import { useFormatters } from './useFormatters'
import { entityListLayout } from '../utils/tableColumns'

interface EntityStoreLike {
  fieldList?: Map<string, any>
  parentEntitiesStores?: Map<string, any>
}

const isDateField = (key: string) => key.includes('_at') || key.includes('date')
const isCurrencyField = (key: string) =>
  key.includes('price') || key.includes('amount') || key.includes('cost') || key === 'total' || key === 'subtotal'
const isStorageField = (key: string) =>
  ['_gb', '_mb', '_bytes', 'storage', 'size'].some(part => key.includes(part))
const isDurationField = (key: string) =>
  ['duration', '_minutes', '_seconds', 'timeout'].some(part => key.includes(part))
const isCountField = (key: string) =>
  ['count', 'number', 'max_', 'limit', 'total_'].some(part => key.includes(part))

function childName(item: any): string {
  return item?.title || item?.name || item?.display_name || String(item?.id ?? item)
}

export function useEntityValue(store: () => EntityStoreLike | undefined) {
  const { t, locale } = useI18n()
  const { formatDateTime, formatPrice, formatNum } = useFormatters()

  function fieldOf(key: string) {
    const fieldList = store()?.fieldList
    return fieldList?.get(key) ?? fieldList?.get(`${key}Id`)
  }

  /** The text of the field, or null when it holds nothing to show. */
  function display(entity: Record<string, any>, key: string): string | null {
    const value = entity?.[key]
    if (value === null || value === undefined || value === '') return null
    const field = fieldOf(key)
    if (typeof field?.displayValue === 'function') return field.displayValue(value, entity)
    if (Array.isArray(value)) return value.length ? value.map(childName).join(', ') : null
    if (field?.type === 'select' && Array.isArray(field.options)) {
      const match = field.options.find((opt: any) => opt.value === value)
      if (match) return match.text
    }
    if (field?.type === 'multi-select') {
      const parent = store()?.parentEntitiesStores?.get(key)
      const match = parent?.selectDatas?.find((opt: any) => opt.value === value)
      if (match) return match.text
    }

    if (typeof value === 'boolean') return value ? t('common.yes') : t('common.no')
    if (typeof value === 'object') return childName(value)
    if (isDateField(key)) return formatDateTime(value)
    if (typeof value === 'number') {
      if (isCurrencyField(key)) return formatPrice(value, entity.currency || 'EUR')
      if (isStorageField(key)) return key.includes('_gb') ? `${value} GB` : formatStorageSize(value)
      // A whole-minute setting reads like a sentence ("8 h" in French); an elapsed time stays "1h 30m".
      if (isDurationField(key)) return key.includes('_minutes')
        ? formatMinutes(value, locale.value) || '0 min'
        : formatDuration(value)
      if (isCountField(key)) return formatNum(value)
    }
    return String(value)
  }

  /** The name a row goes by: its title field, else any name it carries, else its id. */
  function title(entity: Record<string, any>): string {
    const key = entityListLayout(store()?.fieldList ?? new Map()).titleKey
    return (key && display(entity, key)) || entity.display_name || entity.name || String(entity.id ?? '')
  }

  return { display, title }
}
