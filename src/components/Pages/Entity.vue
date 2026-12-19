<!-- 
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
-->

<!--
  The generic list of one entity store (board 449): a title and a count, the
  toolbar, then one table whose first cell is the row's title (EntityCard) and
  whose columns the store picks (entityListLayout), with the pager in the box.
-->
<template>
  <PageFrame class="labinux-entity-list" data-testid="entity-page">
    <PageHeader :title="pageTitle" :intro="countLine">
      <div class="labinux-entity-list-actions">
        <slot name="toolbar-extra"></slot>

        <DropdownMenu class="labinux-menu is-wide">
          <template #trigger="{ open }">
            <button
              type="button"
              class="labinux-btn is-quiet"
              aria-haspopup="menu"
              :aria-expanded="open"
              :aria-label="phrase('tools')"
              data-testid="entity-tools"
            >
              <Download :size="18" aria-hidden="true" />
              <span class="labinux-entity-list-label">{{ phrase('tools') }}</span>
            </button>
          </template>
          <button
            type="button"
            role="menuitem"
            class="labinux-menu-item"
            :disabled="isExporting || totalItems === 0"
            data-testid="entity-export"
            @click="exportEntities"
          >
            {{ isExporting ? t('exporting') : phrase('exportJson') }}
          </button>
          <!-- Import is a bulk create, so it follows the same rule. -->
          <button
            v-if="canCreate"
            type="button"
            role="menuitem"
            class="labinux-menu-item"
            :disabled="isImporting"
            data-testid="entity-import"
            @click="triggerImportFileInput"
          >
            {{ isImporting ? t('importing') : phrase('importFile') }}
          </button>
        </DropdownMenu>
        <input
          ref="importFileInput"
          type="file"
          accept=".json"
          hidden
          data-testid="entity-import-file"
          @change="handleImportFile"
        />

        <button
          v-if="canCreate"
          type="button"
          class="labinux-btn is-primary"
          data-testid="entity-add"
          @click="openModal(null)"
        >
          <Plus :size="18" aria-hidden="true" />{{ phrase('add') }}
        </button>
      </div>
    </PageHeader>

    <div class="labinux-entity-list-tools">
      <input
        v-model="searchQuery"
        type="search"
        class="labinux-input"
        :aria-label="phrase('search')"
        :placeholder="phrase('search')"
        data-testid="entity-search"
      />
      <select
        v-for="filter in parentFilters"
        :id="`filter-${filter.key}`"
        :key="filter.key"
        v-model="activeFilters[filter.key]"
        class="labinux-input"
        :aria-label="filter.label"
        :data-testid="`entity-filter-${filter.key}`"
        @change="applyFilters"
      >
        <option value="">{{ t('entityList.anyParent', { label: filter.label }) }}</option>
        <option v-for="option in filter.options" :key="option.value" :value="option.value">
          {{ option.text }}
        </option>
      </select>
      <!-- Archived rows are hidden by the backend unless asked for. -->
      <label v-if="isArchivable" class="labinux-check">
        <input v-model="showArchived" type="checkbox" data-testid="entity-show-archived" />
        {{ phrase('showArchived') }}
      </label>
    </div>

    <!-- The search runs over the loaded page, so the count has to say so: read
         as a total it would claim the collection holds only these rows. -->
    <p v-if="isSearching" class="labinux-entity-list-note" data-testid="entity-search-note">{{ searchNote }}</p>

    <EntityTable
      :columns="tableColumns"
      :rows="visibleEntities"
      lead
      :folds="layout.detailKeys.length > 0"
      :label="pageTitle"
      :loading="isWaitingForRows"
      :error="loadFailure ? t(`entityLoad.${loadFailure}Title`) : ''"
      :row-class="rowClass"
      data-testid="entity-list"
    >
      <template #[`cell-${TITLE_COLUMN}`]="{ row }">
        <slot name="card" :entity="row" :entity-store="props.entityStore">
          <EntityCard :entity="row" :entity-store="props.entityStore" />
        </slot>
      </template>

      <template v-for="column in layout.columns" :key="column.key" #[`cell-${column.key}`]="{ row }">
        <slot :name="`cell-${column.key}`" :row="row">
          <span :class="{ 'labinux-entity-list-unset': display(row, column.key) === null }">
            {{ display(row, column.key) ?? '—' }}
          </span>
        </slot>
      </template>

      <template #row-actions="{ row }">
        <slot name="actions" :entity="row"></slot>
        <button
          v-if="canEdit"
          type="button"
          class="labinux-btn is-small"
          :class="{ 'is-desktop-only': hasRowMenu }"
          data-testid="entity-edit"
          @click="openModal(row)"
        >
          {{ t('entityList.edit') }}
        </button>
        <DropdownMenu v-if="hasRowMenu" class="labinux-menu">
          <template #trigger="{ open }">
            <button
              type="button"
              class="labinux-icon-btn"
              aria-haspopup="menu"
              :aria-expanded="open"
              :aria-label="t('entityList.more', { name: title(row) })"
              data-testid="entity-row-menu"
            >
              <MoreVertical :size="20" aria-hidden="true" />
            </button>
          </template>
          <button
            v-if="canEdit"
            type="button"
            role="menuitem"
            class="labinux-menu-item is-phone-only"
            @click="openModal(row)"
          >
            {{ t('entityList.edit') }}
          </button>
          <!-- A page's own secondary actions for the row (give them class labinux-menu-item). -->
          <slot name="row-menu" :entity="row"></slot>
          <button
            v-if="isArchivable"
            type="button"
            role="menuitem"
            class="labinux-menu-item"
            data-testid="entity-archive-toggle"
            :disabled="archivingId === row.id"
            @click="toggleArchived(row)"
          >
            {{ row.archived_at ? t('archiving.restore') : t('archiving.archive') }}
          </button>
          <button
            v-if="canDelete"
            type="button"
            role="menuitem"
            class="labinux-menu-item is-danger"
            data-testid="entity-delete"
            :disabled="isLastProtected"
            @click="pendingDelete = row"
          >
            {{ t('entityList.delete') }}
          </button>
        </DropdownMenu>
      </template>

      <template #error>
        <p>{{ t(`entityLoad.${loadFailure}Description`) }}</p>
        <button
          v-if="loadFailure === 'failed'"
          type="button"
          class="labinux-btn"
          data-testid="entity-load-retry"
          @click="loadEntities"
        >
          {{ t('entityLoad.retry') }}
        </button>
      </template>

      <template #empty>
        <!-- Nothing on this page matches the search (the page itself is not empty). -->
        <template v-if="isSearching && displayedEntities.length > 0">
          <p data-testid="entity-no-match">{{ phrase('noMatch', { query: searchQuery.trim() }) }}</p>
          <button type="button" class="labinux-btn" @click="clearSearch">{{ t('entityList.clearSearch') }}</button>
        </template>
        <p v-else-if="hasActiveFilters">{{ t('pagination.noResults') }}</p>
        <template v-else>
          <p data-testid="entity-empty">{{ t(`emptyStates.${emptyStateKey}.title`) }}</p>
          <button v-if="canCreate" type="button" class="labinux-btn is-primary" @click="openModal(null)">
            <Plus :size="18" aria-hidden="true" />{{ phrase('add') }}
          </button>
        </template>
      </template>

      <template v-if="shouldShowPagination" #footer>
        <div class="labinux-table-footer" data-testid="entity-pagination">
          <span class="labinux-table-range">{{ phrase('range', { from: firstShown, to: lastShown, total: totalItems }) }}</span>
          <div class="labinux-table-pager">
            <button
              type="button"
              class="labinux-btn is-small"
              :aria-label="t('entityList.previousPage')"
              :disabled="!hasPreviousPage || isLoadingEntities"
              data-testid="entity-page-previous"
              @click="goToPreviousPage"
            >
              <ChevronLeft class="labinux-entity-list-phone" :size="18" aria-hidden="true" />
              <span class="labinux-entity-list-label">{{ t('entityList.previous') }}</span>
            </button>
            <span class="labinux-entity-list-label" data-testid="entity-page-indicator">
              {{ t('entityList.pageOf', { page: currentPageIndex + 1, pages: totalPages }) }}
            </span>
            <button
              type="button"
              class="labinux-btn is-small"
              :aria-label="t('entityList.nextPage')"
              :disabled="!hasNextPage || isLoadingEntities"
              data-testid="entity-page-next"
              @click="goToNextPage"
            >
              <span class="labinux-entity-list-label">{{ t('entityList.next') }}</span>
              <ChevronRight class="labinux-entity-list-phone" :size="18" aria-hidden="true" />
            </button>
          </div>
          <label class="labinux-table-size labinux-entity-list-label">
            {{ t('entityList.perPage') }}
            <select
              v-model.number="pageSize"
              :disabled="isLoadingEntities"
              data-testid="entity-page-size"
              @change="changePageSize"
            >
              <option v-for="size in PAGE_SIZES" :key="size" :value="size">{{ size }}</option>
            </select>
          </label>
        </div>
      </template>
    </EntityTable>

    <slot name="modal" :show-modal="showModal" :entity-to-edit="entityToEdit"
          :on-submit="addEntity" :on-modify="updateEntity" :on-close="() => showModal = false">
      <EntityModal
        :visible="showModal"
        :entity="entityToEdit"
        :entity-store="props.entityStore"
        :entity-name="props.entityName"
        :title="entityToEdit ? phrase('editTitle', { name: title(entityToEdit) }) : phrase('addTitle')"
        :save-text="entityToEdit ? t('entityList.save') : phrase('saveNew')"
        @submit="addEntity"
        @modify="updateEntity"
        @close="showModal = false"
      />
    </slot>

    <BaseModal
      :visible="!!pendingDelete"
      role="alertdialog"
      size="small"
      :title="pendingDelete ? t('entityList.deleteTitle', { name: title(pendingDelete) }) : ''"
      show-default-footer
      :confirm-text="t('entityList.delete')"
      confirm-variant="danger"
      confirm-test-id="entity-delete-confirm"
      :cancel-text="t('entityList.cancel')"
      @close="pendingDelete = null"
      @confirm="confirmDelete"
    >
      <p class="labinux-entity-list-confirm">{{ deleteMessage }}</p>
    </BaseModal>
  </PageFrame>
</template>

<script setup lang="ts">
import { ref, onBeforeMount, computed, reactive, watch, nextTick, unref, useSlots } from 'vue';
import { ChevronLeft, ChevronRight, Download, MoreVertical, Plus } from 'lucide-vue-next';
import EntityModal from '../Modals/EntityModal.vue';
import BaseModal from '../Modals/BaseModal.vue';
import EntityCard from '../Cards/EntityCard.vue';
import EntityTable from '../Generic/EntityTable.vue';
import PageFrame from '../Common/PageFrame.vue';
import PageHeader from '../Common/PageHeader.vue';
import DropdownMenu from '../Common/DropdownMenu.vue';
import { useTranslations } from '../../composables/useTranslations';
import { Store } from 'pinia';
import { getTranslationKey } from '../../utils';
import { useRoute, useRouter } from 'vue-router';
import { useBaseStore } from '../../stores/baseStore';
import { useNotification } from '../../composables/useNotification';
import { extractErrorMessage } from '../../utils/formatters';
import { useAdminViewMode } from '../../composables/useAdminViewMode';
import { useCurrentUserStore } from '../../stores/currentUser';
import { useEntitySearch } from '../../composables/useEntitySearch';
import { useEntityValue } from '../../composables/useEntityValue';
import { entityListLayout, type TableColumn } from '../../utils/tableColumns';

// French typography: a non-breaking space before : ? ! ;
const NB = '\u00a0';

/*
 * Generic phrases. A store may word any of them for its own entity under
 * `<translationKey>.list.<name>` (see `phrase`): French nouns carry a gender,
 * so "Ajouter un plan" cannot be composed from "Ajouter" and "plan".
 */
const { t, te } = useTranslations({
  en: {
    entityList: {
      tools: 'Export or import',
      exportJson: 'Export the list (JSON)',
      importFile: 'Import from a file',
      add: 'Add',
      count: 'No item | {count} item | {count} items',
      search: 'Search this page',
      anyParent: '{label}: all',
      showArchived: 'Show archived items',
      searchNote: 'The search covers the items of this page.',
      searchNotePaged: 'The search covers the {count} items of this page, not all {total}.',
      noMatch: 'Nothing on this page matches "{query}".',
      clearSearch: 'Clear the search',
      range: 'Items {from} to {to} of {total}',
      previous: 'Previous',
      next: 'Next',
      previousPage: 'Previous page',
      nextPage: 'Next page',
      pageOf: 'Page {page} of {pages}',
      perPage: 'Per page',
      edit: 'Edit',
      more: 'More actions for {name}',
      delete: 'Delete',
      cancel: 'Cancel',
      save: 'Save',
      saveNew: 'Add',
      addTitle: 'Add an item',
      editTitle: 'Edit "{name}"',
      deleteTitle: 'Delete "{name}"?',
      deleteFinal: 'Deleting is final.',
      deleteChildren: 'Its {count} attached items go with it.',
      deleteArchiveInstead: 'To keep a record without showing it, archive the item instead.'
    },
    entityLoad: {
      forbiddenTitle: 'You do not have access to this page',
      forbiddenDescription: 'Your account is not allowed to see this list. If you need it, ask your administrator.',
      failedTitle: 'This list could not be loaded',
      failedDescription: 'Check your connection, then try again.',
      retry: 'Try again'
    }
  },
  fr: {
    entityList: {
      tools: 'Exporter ou importer',
      exportJson: 'Exporter la liste (JSON)',
      importFile: 'Importer depuis un fichier',
      add: 'Ajouter',
      count: 'Aucun élément | {count} élément | {count} éléments',
      search: 'Rechercher dans cette page',
      anyParent: `{label}${NB}: tout afficher`,
      showArchived: 'Afficher les éléments archivés',
      searchNote: 'La recherche porte sur les éléments de cette page.',
      searchNotePaged: 'La recherche porte sur les {count} éléments de cette page, pas sur les {total}.',
      noMatch: `Aucun élément de cette page ne correspond${NB}: "{query}".`,
      clearSearch: 'Effacer la recherche',
      range: 'Éléments {from} à {to} sur {total}',
      previous: 'Précédent',
      next: 'Suivant',
      previousPage: 'Page précédente',
      nextPage: 'Page suivante',
      pageOf: 'Page {page} sur {pages}',
      perPage: 'Par page',
      edit: 'Modifier',
      more: 'Autres actions pour {name}',
      delete: 'Supprimer',
      cancel: 'Annuler',
      save: 'Enregistrer',
      saveNew: 'Ajouter',
      addTitle: 'Ajouter un élément',
      editTitle: 'Modifier "{name}"',
      deleteTitle: `Supprimer "{name}"${NB}?`,
      deleteFinal: 'La suppression est définitive.',
      deleteChildren: 'Ses {count} éléments rattachés sont supprimés avec lui.',
      deleteArchiveInstead: "Pour garder une trace sans l'afficher, archivez plutôt l'élément."
    },
    entityLoad: {
      forbiddenTitle: "Vous n'avez pas accès à cette page",
      forbiddenDescription: "Votre compte n'a pas le droit de voir cette liste. Si vous en avez besoin, demandez à votre administrateur.",
      failedTitle: "Impossible de charger cette liste",
      failedDescription: 'Vérifiez votre connexion, puis réessayez.',
      retry: 'Réessayer'
    }
  }
});
const route = useRoute();
const router = useRouter();
const { showError, showSuccess } = useNotification();

// Ensure baseStore is initialized to load pagination translations
useBaseStore();


const props = defineProps<{
  entityName: string;
  entityStore: Store & {
    includeParams?: { children?: string[]; parents?: string[] };
    [key: string]: any;
  };
}>();

const showModal = ref(false);
const entityToEdit = ref();

// Estado para les filtres
const activeFilters = reactive<Record<string, string>>({});

// Cursor-based pagination state
const currentCursor = ref<string | null>(null);
const nextCursor = ref<string | null>(null);
const PAGE_SIZES = [10, 20, 50, 100];
const pageSize = ref(20);
const totalItems = ref(0);
const isLoadingEntities = ref(false);
// Why the list could not be read: an empty list would say there is nothing.
const loadFailure = ref<'forbidden' | 'failed' | null>(null);
const hasNextPage = ref(false);
const hasPreviousPage = ref(false);
const pageHistory = ref<Array<{ cursor: string | null, count: number }>>([{ cursor: null, count: 0 }]);
const currentPageIndex = ref(0);
const isUpdatingURL = ref(false);
const isSequentialNavigating = ref(false);

// Export/Import state
const isExporting = ref(false);
const isImporting = ref(false);
const importFileInput = ref<HTMLInputElement | null>(null);

// Calcul des filtres disponibles basés sur les entités parentes
const parentFilters = computed(() => {
  const filters: Array<{key: string, label: string, options: Array<{value: string, text: string}>}> = [];

  if (!props.entityStore.fieldList) return filters;

  // Chercher dans les entités parentes
  if ((props.entityStore as any).parentEntitiesStores) {
    // Count how many fields reference each store — skip stores used by multiple fields
    // (e.g., 5 file FK fields all pointing to projectFilesStore = ambiguous, not useful as filter)
    const storeCounts = new Map<any, number>();
    (props.entityStore as any).parentEntitiesStores.forEach((store: any) => {
      storeCounts.set(store, (storeCounts.get(store) || 0) + 1);
    });

    (props.entityStore as any).parentEntitiesStores.forEach((parentStore: any, key: string) => {
      const field = props.entityStore.fieldList.get(key);
      if (field && field.display && parentStore && parentStore.entities && parentStore.entities.length > 0 && (storeCounts.get(parentStore) || 0) <= 1) {
        let filteredOptions = parentStore.selectDatas || [];

        // Filter options based on other active filters for related entities
        if (Object.keys(activeFilters).some(filterKey => activeFilters[filterKey] && filterKey !== key)) {
          filteredOptions = parentStore.selectDatas.filter((option: any) => {
            const entity = parentStore.entities.find((e: any) => e.id === option.value);
            if (!entity) return false;

            // Check if this entity is compatible with other active filters
            return Object.entries(activeFilters).every(([filterKey, filterValue]) => {
              if (!filterValue || filterKey === key) return true;

              // Skip filters for fields that don't exist on this parent entity
              // (e.g., don't filter scenarios by step_id — scenarios don't have that field)
              if (!(filterKey in entity)) {
                // Also check common variations before skipping
                const hasVariation = [
                  filterKey.replace(/s$/, ''),
                  filterKey + 's',
                  filterKey.replace(/Id$/, 'IDs'),
                  filterKey.replace(/ID$/, 'IDs'),
                ].some(v => v in entity);
                if (!hasVariation) return true;
              }

              // Check if the entity has a relationship field that matches the active filter
              // Direct match (e.g., section.courseId === selectedCourseId)
              if (entity[filterKey] === filterValue) return true;

              // Array field match (e.g., chapter.courseIDs.includes(selectedCourseId))
              if (Array.isArray(entity[filterKey]) && entity[filterKey].includes(filterValue)) return true;

              // Handle field name variations generically
              const variations = [
                filterKey.replace(/s$/, ''), // courseIds -> courseId
                filterKey + 's', // courseId -> courseIds
                filterKey.replace(/Id$/, 'IDs'), // courseId -> courseIDs
                filterKey.replace(/ID$/, 'IDs'), // courseID -> courseIDs
                filterKey.replace(/id$/, 'ids'), // courseid -> courseids
              ];

              for (const variation of variations) {
                // Direct value match
                if (entity[variation] === filterValue) return true;

                // Array/collection match (including Proxy arrays)
                if (entity[variation] && entity[variation].includes && entity[variation].includes(filterValue)) {
                  return true;
                }

                // Additional check for reactive arrays that might not have direct includes method
                if (entity[variation]) {
                  try {
                    const arrayContent = Array.from(entity[variation]);
                    if (arrayContent.includes(filterValue)) return true;
                  } catch (e) {
                    // Not iterable, skip
                  }
                }
              }

              return false;
            });
          });
        }

        filters.push({
          key: key,
          label: field.label || t(`${translationKey}.${key}`),
          options: filteredOptions
        });
      }
    });
  }

  return filters;
});

// Entités affichées (viennent directement du serveur, déjà filtrées)
// Additional client-side filtering for admin view mode
const displayedEntities = computed(() => {
  const entities = props.entityStore.entities || [];

  // Check if admin is viewing as standard user
  const { shouldFilterAsStandardUser } = useAdminViewMode();
  const currentUser = useCurrentUserStore();

  // If admin is viewing as standard user, filter entities to only show owned ones
  if (shouldFilterAsStandardUser.value && currentUser.userId) {
    // Filter based on owner_user_id field (for groups and other owned entities)
    return entities.filter((entity: any) => {
      // If entity has owner_user_id, only show entities owned by current user
      if ('owner_user_id' in entity) {
        return entity.owner_user_id === currentUser.userId;
      }
      // For entities without owner_user_id, show all (no filtering)
      return true;
    });
  }

  return entities;
});

// Free-text search over the loaded page. `displayedEntities` stays the page as
// the server returned it — pagination bookkeeping below counts rows per page and
// must not see the search — while `visibleEntities` is what the list renders.
const { searchQuery, isSearching, results: visibleEntities, clearSearch } = useEntitySearch(
  displayedEntities,
  computed(() => props.entityStore.fieldList as Map<string, any> | undefined)
);

// Vérifier s'il y a des filtres actifs
const hasActiveFilters = computed(() => {
  return Object.values(activeFilters).some(value => value !== '');
});

// Determine if pagination should be shown
const shouldShowPagination = computed(() => {
  return hasNextPage.value || hasPreviousPage.value || totalItems.value > pageSize.value;
});

// Calculate total pages
const totalPages = computed(() => {
  return Math.ceil(totalItems.value / pageSize.value);
});

// Determine if last object deletion should be prevented (configurable per store)
const shouldPreventLastObjectDeletion = computed(() => {
  return (props.entityStore as any).preventLastObjectDeletion?.value || false;
});

// Some entities are owned by code rather than by the person looking at them —
// platform settings are registered at startup, so creating one nothing reads
// does nothing, and deleting one is undone on the next boot after having
// silently changed behaviour in the meantime. Such a store withdraws the
// action. Absent means allowed, so every other page is untouched.
//
// Read through unref: Pinia unwraps a setup store's refs on the instance, so
// this is a plain boolean here, while a store passed in un-unwrapped still
// works. Absent means allowed.
const storeFlag = (name: string) => {
  const value = unref((props.entityStore as any)[name]);
  return value !== false;
};
const canCreate = computed(() => storeFlag('allowCreation') && loadFailure.value !== 'forbidden');
const canDelete = computed(() => storeFlag('allowDeletion'));

// Archiving (see baseStore.archivable). Absent means not archivable.
const isArchivable = computed(() => unref((props.entityStore as any).archivable) === true);
const showArchived = computed({
  get: () => unref((props.entityStore as any).includeArchived) === true,
  set: (value: boolean) => {
    (props.entityStore as any).includeArchived = value;
    resetPagination();
    loadEntities();
  }
});
const archivingId = ref<string | null>(null);

async function toggleArchived(entity: any) {
  const restoring = !!entity.archived_at;
  archivingId.value = entity.id;
  try {
    if (restoring) {
      await props.entityStore.unarchiveEntity(`/${props.entityName}`, entity.id);
      showSuccess(t('archiving.restoreSuccess'));
    } else {
      await props.entityStore.archiveEntity(`/${props.entityName}`, entity.id);
      showSuccess(t('archiving.archiveSuccess'));
    }
  } catch (err: any) {
    showError(err.response?.data?.error_message || t('archiving.archiveError'));
  } finally {
    archivingId.value = null;
  }
}

// Fonction pour appliquer les filtres
function applyFilters() {
  // Reset to first page when filters change
  resetPagination();
  // Update URL — this triggers the route watcher which calls loadEntities()
  // Do NOT call loadEntities() here to avoid a double-load race condition
  updateURL();
  // Load immediately (updateURL sets isUpdatingURL=true so the route watcher won't double-fire)
  loadEntities();
}

// Reset pagination to initial state
function resetPagination() {
  currentCursor.value = null;
  nextCursor.value = null;
  currentPageIndex.value = 0;
  pageHistory.value = [{ cursor: null, count: 0 }];
  hasNextPage.value = false;
  hasPreviousPage.value = false;
}

// Validate page from URL and redirect to valid page if needed
function validateRequestedPage() {
  const requestedPage = (window as any).__requestedPage;
  if (!requestedPage || requestedPage <= 1) {
    // Clear the stored requested page
    delete (window as any).__requestedPage;
    return;
  }

  // Use computed total pages
  const totalPagesCount = totalPages.value;

  if (requestedPage > totalPagesCount && totalPagesCount > 0) {
    // Requested page doesn't exist, redirect to last page

    // Clear the stored requested page
    delete (window as any).__requestedPage;

    // Update URL to valid last page
    const validQuery = { ...route.query };
    validQuery.page = totalPagesCount.toString();

    router.replace({
      path: route.path,
      query: validQuery
    });

    return;
  } else if (requestedPage <= totalPagesCount && requestedPage > 1) {
    // Valid page requested - we need to navigate to it

    // Clear the stored requested page
    delete (window as any).__requestedPage;

    // Navigate to the requested page sequentially
    navigateToPageSequentially(requestedPage);
  } else {
    // Clear the stored requested page
    delete (window as any).__requestedPage;
  }
}

// Navigate to a specific page by loading pages sequentially (for cursor pagination)
async function navigateToPageSequentially(targetPage: number) {
  if (targetPage <= 1) {
    return;
  }

  // Set navigation flag to hide intermediate states
  isSequentialNavigating.value = true;

  try {
    // Start from page 1
    resetPagination();

  // Load pages sequentially until we reach the target
  for (let page = 1; page <= targetPage; page++) {
    if (!hasNextPage.value && page > 1) {
      // We've reached the end before getting to target page
      break;
    }

    if (page > 1) {
      // Move to next page
      await goToNextPageForSequentialNavigation();
    } else {
      // Load first page
      await loadEntities();
    }

    // Safety check to prevent infinite loops
    if (page > 100) {
      console.error('Sequential navigation safety limit reached');
      break;
    }
  }

  } finally {
    // Clear navigation flag to show final result
    isSequentialNavigating.value = false;
  }
}

// Helper function for sequential navigation (doesn't update URL)
async function goToNextPageForSequentialNavigation() {
  if (hasNextPage.value) {
    // Save current page info in history
    if (currentPageIndex.value >= pageHistory.value.length - 1) {
      pageHistory.value.push({
        cursor: nextCursor.value,
        count: displayedEntities.value.length
      });
    }

    currentPageIndex.value++;
    currentCursor.value = nextCursor.value;
    hasPreviousPage.value = true;

    // Load entities without updating URL (for sequential navigation)
    await getEntitiesWithCursor(props.entityName, props.entityStore, currentCursor.value, pageSize.value, activeFilters);
  }
}

// URL synchronization functions
function updateURL() {
  // Prevent infinite loops
  isUpdatingURL.value = true;

  const query: Record<string, string> = {};

  // Add active filters to URL
  Object.entries(activeFilters).forEach(([key, value]) => {
    if (value && value !== '') {
      query[key] = value;
    }
  });

  // Add pagination info
  if (currentPageIndex.value > 0) {
    query.page = (currentPageIndex.value + 1).toString();
  }

  if (pageSize.value !== 20) {
    query.size = pageSize.value.toString();
  }

  // Use push for pagination to create history entries, replace for filters
  // This allows back button to navigate through pagination states
  const currentQuery = route.query;
  const isPageChange = query.page !== currentQuery.page;

  const routeUpdate = {
    path: route.path,
    query
  };

  const routePromise = isPageChange && query.page
    ? router.push(routeUpdate)
    : router.replace(routeUpdate);

  // Delay resetting the flag until the next tick so the route watcher
  // sees isUpdatingURL=true and skips, preventing a double-load race.
  routePromise.finally(() => {
    nextTick(() => {
      isUpdatingURL.value = false;
    });
  });
}

function loadFromURL() {
  // Load filters from URL
  Object.keys(activeFilters).forEach(key => {
    const urlValue = route.query[key] as string;
    if (urlValue) {
      activeFilters[key] = urlValue;
    }
  });

  // Load page size from URL
  const urlSize = route.query.size as string;
  if (urlSize) {
    pageSize.value = parseInt(urlSize);
  }

  // For cursor pagination, we can't jump to arbitrary pages
  // We need to load from page 1 and validate the requested page after getting total count
  const urlPage = route.query.page as string;
  if (urlPage) {
    const requestedPage = parseInt(urlPage);
    if (requestedPage > 1) {
      // Store the requested page for validation after data loads
      (window as any).__requestedPage = requestedPage;
    }
  }
}

// Watch for URL query changes to reload data
watch(() => route.query, (newQuery, oldQuery) => {
  // Skip if we're updating URL programmatically, or if it's the initial load
  if (isUpdatingURL.value || !oldQuery || JSON.stringify(newQuery) === JSON.stringify(oldQuery)) {
    return;
  }

  // Reset pagination state
  resetPagination();

  // Load state from new URL
  loadFromURL();

  // Reload entities with new parameters
  loadEntities();
}, { deep: true });

// A parent filter appears once its store has loaded: it starts on "all" ('').
watch(parentFilters, () => {
  parentFilters.value.forEach(filter => {
    if (!(filter.key in activeFilters)) {
      activeFilters[filter.key] = '';
    }
  });
}, { immediate: true });

onBeforeMount(() => {
  // Load state from URL first
  loadFromURL();
  loadEntities().then(openFromLink);

  // Charger les données des entités parentes (sans pagination)
  if ((props.entityStore as any).parentEntitiesStores) {
    (props.entityStore as any).parentEntitiesStores.forEach((store: Store, key: string) => {
      getEntitiesWithoutPagination(store.$id || key, store);
    });
  }

  // Charger les données des sous-entités (sans pagination)
  if (props.entityStore.subEntitiesStores) {
    props.entityStore.subEntitiesStores.forEach((store: Store, key: string) => {
      getEntitiesWithoutPagination(store.$id || key, store);
    });
  }
});

async function getEntitiesWithCursor(entityName: string, store: any, cursor: string | null = null, size: number = 20, filters: Record<string, string> = {}) {
  isLoadingEntities.value = true;
  loadFailure.value = null;
  try {
    let result: { data: any[], nextCursor: string | null, hasMore: boolean, total: number };

    // Filter out cascade-only filters (hidden, non-creatable fields used only for UI dropdown cascading)
    const apiFilters: Record<string, string> = {};
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== '') {
        const fieldConfig = props.entityStore.fieldList?.get(key);
        if (fieldConfig && !fieldConfig.display && !fieldConfig.toBeSet) return;
        apiFilters[key] = value;
      }
    });

    // All consumer stores extend useBaseStore, which provides cursor pagination.
    result = await store.loadEntitiesWithCursor(`/${entityName}`, cursor, size, apiFilters);

    // Update pagination state
    totalItems.value = result.total || 0;
    hasNextPage.value = result.hasMore || false;

    // Safety check: if we have a total that's larger than current page, we should have next page
    if (totalItems.value > (currentPageIndex.value + 1) * pageSize.value) {
      hasNextPage.value = true;

      // ❌ NEVER generate fake cursors - this breaks UUID-based backends
    }

    // Store next cursor separately (don't overwrite currentCursor)
    nextCursor.value = result.nextCursor;

    // Update previous page state based on current position
    hasPreviousPage.value = currentPageIndex.value > 0;

    // Validate requested page from URL after we have total count
    validateRequestedPage();

    // Update select data if available
    if (store.getSelectDatas) {
      store.selectDatas = store.getSelectDatas(store.entities);
    }

    return result;
  } catch (error: any) {
    console.error('Error while getting ' + entityName, error);
    loadFailure.value = error?.response?.status === 403 ? 'forbidden' : 'failed';
    store.entities = [];
    store.selectDatas = [];
    totalItems.value = 0;
    hasNextPage.value = false;
    hasPreviousPage.value = false;
  } finally {
    isLoadingEntities.value = false;
  }
}

// Get entities without pagination for parent/sub entities
async function getEntitiesWithoutPagination(entityName: string, store: any) {
  try {
    await store.loadEntities(`/${entityName}`, { params: { size: 100 } });
    if (store.getSelectDatas) {
      store.selectDatas = store.getSelectDatas(store.entities);
    }
  } catch (error: any) {
    store.entities = [];
    store.selectDatas = [];
    console.error('Error while getting ' + entityName, error);
  }
}

async function addEntity(data: Record<string, string>) {
  try {
    // Inject active parent filter values into creation data.
    // Note: this now precedes the store's beforeCreate hook (createEntity runs it).
    if (props.entityStore.parentEntitiesStores?.size > 0) {
      for (const [filterKey] of props.entityStore.parentEntitiesStores) {
        if (activeFilters[filterKey] && !data[filterKey]) {
          data[filterKey] = activeFilters[filterKey];
        }
      }
    }

    // createEntity runs beforeCreate/afterCreate hooks and appends the new entity.
    await props.entityStore.createEntity(`/${props.entityName}`, data);
    // The server's count is from the last load; the new row is on screen now.
    totalItems.value++;

    if (props.entityStore.getSelectDatas) {
      props.entityStore.selectDatas = props.entityStore.getSelectDatas(props.entityStore.entities);
    }

    showModal.value = false;
  } catch (error) {
    console.error('Error while adding ' + props.entityName, error);
  }
}

// Children a delete takes along, counted from the sub-entities the row carries.
function attachedCount(entity: any): number {
  let count = 0;
  props.entityStore.subEntitiesStores?.forEach((_store: Store, subKey: string) => {
    if (Array.isArray(entity[subKey])) count += entity[subKey].length;
  });
  return count;
}

const pendingDelete = ref<any>(null);

const deleteMessage = computed(() => {
  if (!pendingDelete.value) return '';
  const children = attachedCount(pendingDelete.value);
  return [
    t('entityList.deleteFinal'),
    children > 0 ? t('entityList.deleteChildren', { count: children }) : '',
    isArchivable.value ? t('entityList.deleteArchiveInstead') : ''
  ].filter(Boolean).join(' ');
});

async function confirmDelete() {
  const entity = pendingDelete.value;
  pendingDelete.value = null;
  try {
    // deleteEntity removes the entity locally and runs the afterDelete hook.
    await props.entityStore.deleteEntity(`/${props.entityName}`, entity.id);
    totalItems.value = Math.max(0, totalItems.value - 1);

    if (props.entityStore.getSelectDatas) {
      props.entityStore.selectDatas = props.entityStore.getSelectDatas(props.entityStore.entities);
    }
  } catch (error) {
    console.error('Error while deleting ' + props.entityName, error);
  }
}

async function updateEntity(data: Record<string, string>) {
  try {
    // Use baseStore's updateEntity method for proper reactivity
    await props.entityStore.updateEntity(
      `/${props.entityName}`,
      data['id'],
      data
    );

    // Reload to ensure pagination state is correct
    await loadEntities();

    showModal.value = false;
  } catch (error) {
    console.error('Error while updating ' + props.entityName, error);
  }
}

// Cursor-based pagination functions
async function loadEntities() {
  // Use currentCursor for the current page, not pageHistory
  return await getEntitiesWithCursor(props.entityName, props.entityStore, currentCursor.value, pageSize.value, activeFilters);
}

function goToNextPage() {

  if (hasNextPage.value) {
    // Save current page info in history BEFORE moving to next page
    if (currentPageIndex.value >= pageHistory.value.length - 1) {
      pageHistory.value.push({
        cursor: nextCursor.value,
        count: displayedEntities.value.length
      });
    }

    currentPageIndex.value++;
    // Update currentCursor to the next page cursor
    currentCursor.value = nextCursor.value;

    hasPreviousPage.value = true;
    // Update URL with new page
    updateURL();
    loadEntities();
  }
}

function goToPreviousPage() {
  if (hasPreviousPage.value && currentPageIndex.value > 0) {
    currentPageIndex.value--;

    // Get the cursor for the previous page
    const previousPageData = pageHistory.value[currentPageIndex.value];
    currentCursor.value = previousPageData?.cursor || null;

    // Update URL with new page
    updateURL();
    loadEntities();

    // Update previous page state
    hasPreviousPage.value = currentPageIndex.value > 0;
  }
}

function changePageSize() {

  resetPagination();
  props.entityStore.entities.splice(0);
  // Update URL with new page size
  updateURL();
  loadEntities();
}

function openModal(entity: any) {
  showModal.value = true;
  entityToEdit.value = entity;
}

// A link from another page (?edit=<id>, "Modifier le plan" on the plan health
// page) opens that entity's edit dialog.
// ponytail: looks on the first page only; an id further down opens nothing.
function openFromLink() {
  const id = route.query.edit;
  const entity = id && props.entityStore.entities.find((e: any) => e.id === id);
  if (entity) openModal(entity);
}

// === Export / Import functions ===

async function exportEntities() {
  isExporting.value = true;
  try {
    // Pass active UI filters through to the store's paginated fetch
    const filterParams: Record<string, string> = {};
    Object.entries(activeFilters).forEach(([key, value]) => {
      if (value && value !== '') {
        filterParams[key] = value;
      }
    });

    const allEntities = await props.entityStore.fetchAllEntities(`/${props.entityName}`, filterParams);

    // Build filename with current date
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10); // YYYY-MM-DD
    const filename = `${props.entityName}-export-${dateStr}.json`;

    // Trigger browser download
    const blob = new Blob([JSON.stringify(allEntities, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    showSuccess(t('exportSuccess'));
  } catch (error: any) {
    console.error('Export error:', error);
    showError(extractErrorMessage(error, t('exportError')));
  } finally {
    isExporting.value = false;
  }
}

function triggerImportFileInput() {
  importFileInput.value?.click();
}

async function handleImportFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  isImporting.value = true;
  try {
    const text = await file.text();
    let entities: any[];

    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        showError(t('importFormatError'));
        return;
      }
      entities = parsed;
    } catch {
      showError(t('importFormatError'));
      return;
    }

    if (entities.length === 0) {
      showError(t('importNoData'));
      return;
    }

    let successCount = 0;
    const total = entities.length;

    // Process imports sequentially to avoid overwhelming the server
    for (const entity of entities) {
      try {
        // Strip read-only server fields
        const { id, created_at, updated_at, deleted_at, ...cleanEntity } = entity;

        // Inject active parent filter values
        if (props.entityStore.parentEntitiesStores?.size > 0) {
          for (const [filterKey] of props.entityStore.parentEntitiesStores) {
            if (activeFilters[filterKey] && !cleanEntity[filterKey]) {
              cleanEntity[filterKey] = activeFilters[filterKey];
            }
          }
        }

        // Imports skip the create hooks — hook side effects (generation jobs,
        // subgroup creation) must not fire when replaying a bulk JSON dump.
        await props.entityStore.createEntity(`/${props.entityName}`, cleanEntity, { skipHooks: true });
        successCount++;
      } catch (err: any) {
        console.error('Import entity error:', err);
      }
    }

    if (successCount === total) {
      showSuccess(t('importSuccess', { success: successCount, total }));
    } else if (successCount > 0) {
      showSuccess(t('importSuccess', { success: successCount, total }));
    } else {
      showError(t('importError', { error: `0/${total}` }));
    }

    // Reload current page of entities
    await loadEntities();
  } catch (error: any) {
    console.error('Import error:', error);
    showError(t('importError', { error: error.message || 'Unknown error' }));
  } finally {
    isImporting.value = false;
    // Reset the file input so the same file can be re-selected
    if (input) input.value = '';
  }
}

const translationKey = computed(() => getTranslationKey(props.entityName));

// The empty-state sentences baseStore words per entity; the rest say "no items yet".
const EMPTY_STATE_KEYS: Record<string, string> = {
  classGroups: 'groups', sshKeys: 'sshKeys', themes: 'themes', invoices: 'invoices', paymentMethods: 'paymentMethods'
};
const emptyStateKey = computed(() => EMPTY_STATE_KEYS[translationKey.value] ?? 'default');

const { display, title } = useEntityValue(() => props.entityStore);
const layout = computed(() => entityListLayout(props.entityStore.fieldList ?? new Map()));

// The first column is the title cell (EntityCard); its key names no field. Its
// header is the store's word for the entity ("Plan"), else the title field's label.
const TITLE_COLUMN = '__title';
const titleColumnLabel = computed(() => {
  const own = `${translationKey.value}.list.titleColumn`;
  return te(own) ? t(own) : props.entityStore.fieldList?.get(layout.value.titleKey)?.label ?? '';
});
const tableColumns = computed<TableColumn[]>(() => [
  { key: TITLE_COLUMN, label: titleColumnLabel.value },
  ...layout.value.columns
]);

/** A store's own wording of a list phrase, else the generic one. */
function phrase(name: string, params: Record<string, unknown> = {}, plural?: number): string {
  const own = `${translationKey.value}.list.${name}`;
  const key = te(own) ? own : `entityList.${name}`;
  return plural === undefined ? t(key, params) : t(key, params, plural);
}

const pageTitle = computed(() => t(`${translationKey.value}.pageTitle`));
const countLine = computed(() => phrase('count', { count: totalItems.value }, totalItems.value));
const searchNote = computed(() => totalItems.value > displayedEntities.value.length
  ? phrase('searchNotePaged', { count: displayedEntities.value.length, total: totalItems.value })
  : phrase('searchNote'));

const firstShown = computed(() => currentPageIndex.value * pageSize.value + 1);
const lastShown = computed(() => currentPageIndex.value * pageSize.value + displayedEntities.value.length);

// Rows are on their way and none is on screen yet.
const isWaitingForRows = computed(() =>
  isSequentialNavigating.value || (isLoadingEntities.value && displayedEntities.value.length === 0));

const canEdit = computed(() => [...(props.entityStore.fieldList?.values() ?? [])].some((field: any) => field.toBeEdited === true));
const slots = useSlots();
const hasRowMenu = computed(() => isArchivable.value || canDelete.value || !!slots['row-menu']);
const isLastProtected = computed(() => shouldPreventLastObjectDeletion.value && props.entityStore.entities.length <= 1);

const rowClass = (row: any) => ({ 'is-archived': !!row.archived_at });
</script>

<style scoped>
.labinux-entity-list-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.labinux-entity-list-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.labinux-entity-list-tools input[type="search"] {
  flex: 1 1 260px;
  min-width: 0;
}

.labinux-entity-list-tools select {
  flex: 0 1 240px;
  width: auto;
}

.labinux-entity-list-tools .labinux-check {
  padding: 0 4px;
  color: var(--color-text-secondary);
  font-size: var(--font-size-control);
}

.labinux-entity-list-note {
  margin: -6px 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.labinux-entity-list-unset {
  color: var(--color-gray-500);
}

.labinux-entity-list-confirm {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-base);
}

.labinux-entity-list-phone {
  display: none;
}

/* On a phone the export menu and the pager shrink to their icons. */
@media (max-width: 640px) {
  .labinux-entity-list-label {
    display: none;
  }

  .labinux-entity-list-phone {
    display: block;
  }

  .labinux-entity-list-actions .labinux-btn.is-primary {
    flex: 1;
  }

  .labinux-table-pager .labinux-btn {
    width: 44px;
    min-height: 44px;
    padding: 0;
  }
}
</style>
