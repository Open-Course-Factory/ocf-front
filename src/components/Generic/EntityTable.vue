<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */
-->

<template>
  <div class="labinux-entity-table">
    <div v-if="hasToolbar" class="labinux-entity-table-toolbar">
      <input
        v-if="searchable"
        v-model="table.query.value"
        type="search"
        class="labinux-input"
        :aria-label="searchPlaceholder || t('entityTable.searchPlaceholder')"
        :placeholder="searchPlaceholder || t('entityTable.searchPlaceholder')"
      />
      <slot name="toolbar-extra" />
      <span v-if="showCount" class="labinux-entity-table-count">
        {{ countLabel ? countLabel(table.visibleRows.value.length) : `${table.visibleRows.value.length} ${t('entityTable.results')}` }}
      </span>
    </div>

    <section class="labinux-table-box" :aria-label="label" :aria-busy="loading">
      <div v-if="loading" class="labinux-table-state">
        <p><Loader2 :size="20" class="ocf-spin" aria-hidden="true" /> {{ t('entityTable.loading') }}</p>
      </div>

      <div v-else-if="error" class="labinux-table-state" role="alert">
        <p class="labinux-entity-table-error">{{ error }}</p>
        <slot name="error" />
      </div>

      <div v-else-if="table.visibleRows.value.length === 0" class="labinux-table-state">
        <slot name="empty">
          <p>{{ emptyText || t('entityTable.empty') }}</p>
        </slot>
      </div>

      <div v-else class="labinux-table-scroll">
        <table class="labinux-table" :class="{ 'has-fold': folds }">
          <thead>
            <tr>
              <th
                v-for="(column, index) in columns"
                :key="column.key"
                scope="col"
                :class="{ 'is-lead': index === 0 && lead, 'is-number': column.numeric }"
                :data-sort="column.sortable ? column.key : undefined"
                :aria-sort="column.sortable ? ariaSort(column.key) : undefined"
                @click="column.sortable && table.toggleSort(column.key)"
              >
                <button v-if="column.sortable" type="button" class="labinux-entity-table-sort">
                  {{ column.label }}
                  <component :is="sortIcon(column.key)" :size="14" aria-hidden="true" />
                </button>
                <template v-else>{{ column.label }}</template>
              </th>
              <th v-if="hasRowActions" scope="col" class="is-actions">
                <span class="ocf-sr-only">{{ t('entityTable.actions') }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in table.pagedRows.value" :key="rowId(row)" :class="rowClass?.(row)">
              <td
                v-for="(column, index) in columns"
                :key="column.key"
                :class="{ 'is-data': index > 0 || !lead, 'is-number': column.numeric }"
              >
                <slot
                  :name="`cell-${column.key}`"
                  :row="row"
                  :value="cellValue(row, column)"
                  :column="column"
                >
                  {{ formatCell(row, column) }}
                </slot>
              </td>
              <td v-if="hasRowActions">
                <div class="labinux-table-actions">
                  <slot name="row-actions" :row="row" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <slot name="footer">
        <TablePager
          v-if="pageSize && !loading && !error && table.visibleRows.value.length > 0"
          v-model:page-size="table.pageSize.value"
          :range="pageRange"
          :page="table.page.value"
          :pages="table.pageCount.value"
          :sizes="PAGE_SIZES"
          :testid="pagerTestid"
          @previous="table.page.value--"
          @next="table.page.value++"
        />
      </slot>
    </section>
  </div>
</template>

<script setup lang="ts" generic="Row extends Record<string, any>">
import { computed, toRef, useSlots } from 'vue'
import { ChevronDown, ChevronUp, ChevronsUpDown, Loader2 } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { useClientTable, type SortState } from '../../composables/useClientTable'
import type { TableColumn } from '../../utils/tableColumns'
import TablePager from '../Common/TablePager.vue'

const props = withDefaults(
  defineProps<{
    columns: TableColumn<Row>[]
    rows: Row[]
    rowKey?: string
    loading?: boolean
    error?: string
    searchable?: boolean
    searchFilter?: (row: Row, query: string) => boolean
    searchPlaceholder?: string
    initialSort?: SortState
    showCount?: boolean
    emptyText?: string
    /** The accessible name of the table's box. */
    label?: string
    /** The first column holds each row's title (wider, and not a data cell on a phone). */
    lead?: boolean
    /** The title cells open a fold, so the first header lines up past its button. */
    folds?: boolean
    rowClass?: (row: Row) => string | Record<string, boolean> | undefined
    /** Rows per page; without it, every row shows and no footer is drawn. */
    pageSize?: number
    /** The footer's range, in the list's own words: "Comptes 1 à 50 sur 1 248". */
    rangeLabel?: (from: number, to: number, total: number) => string
    /** The count beside the search, in the list's own words: "1 248 comptes". */
    countLabel?: (count: number) => string
    pagerTestid?: string
  }>(),
  {
    rowKey: 'id',
    loading: false,
    error: '',
    searchable: false,
    showCount: false,
    lead: false,
    folds: false,
    pagerTestid: 'table'
  }
)

const { t } = useTranslations({
  en: {
    entityTable: {
      searchPlaceholder: 'Search',
      results: 'results',
      actions: 'Actions',
      loading: 'Loading…',
      empty: 'Nothing to show yet.'
    }
  },
  fr: {
    entityTable: {
      searchPlaceholder: 'Rechercher',
      results: 'résultats',
      actions: 'Actions',
      loading: 'Chargement…',
      empty: "Rien à afficher pour l'instant."
    }
  }
})

const slots = useSlots()

const PAGE_SIZES = [20, 50, 100]

const table = useClientTable(toRef(props, 'rows'), {
  columns: props.columns,
  initialSort: props.initialSort,
  searchFilter: props.searchFilter,
  pageSize: props.pageSize
})

const pageRange = computed(() => {
  const total = table.visibleRows.value.length
  const from = (table.page.value - 1) * table.pageSize.value + 1
  const to = Math.min(total, table.page.value * table.pageSize.value)
  return props.rangeLabel ? props.rangeLabel(from, to, total) : `${from}–${to} / ${total}`
})

const hasRowActions = computed(() => !!slots['row-actions'])
const hasToolbar = computed(
  () => props.searchable || props.showCount || !!slots['toolbar-extra']
)

function sortDirection(key: string) {
  const current = table.sortState.value
  return current?.key === key ? current.dir : undefined
}

function ariaSort(key: string) {
  const dir = sortDirection(key)
  return dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'
}

function sortIcon(key: string) {
  const dir = sortDirection(key)
  return dir === 'asc' ? ChevronUp : dir === 'desc' ? ChevronDown : ChevronsUpDown
}

function rowId(row: Row): string {
  return String(row[props.rowKey])
}

function cellValue(row: Row, column: TableColumn<Row>): any {
  return row[column.key]
}

function formatCell(row: Row, column: TableColumn<Row>): any {
  const value = cellValue(row, column)
  return column.format ? column.format(value, row) : value
}
</script>

<style scoped>
.labinux-entity-table {
  display: flex;
  flex-direction: column;
  gap: 18px;
  /* A wide table scrolls inside its box instead of widening the page. */
  min-width: 0;
}

.labinux-entity-table-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.labinux-entity-table-toolbar .labinux-input {
  flex: 1 1 260px;
  min-width: 0;
}

.labinux-entity-table-count {
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
  white-space: nowrap;
}

.labinux-entity-table-error {
  color: var(--color-danger-text);
}

.labinux-table-state p {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: var(--spacing-sm);
}

.labinux-entity-table-sort {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.labinux-entity-table-sort:hover,
.labinux-entity-table-sort:focus-visible {
  color: var(--color-primary);
}
</style>
