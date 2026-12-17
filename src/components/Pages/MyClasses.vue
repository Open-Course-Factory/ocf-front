<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * "Mes classes" — the teaching console (issue #309). The teacher's home: every
 * class they own or manage, live attendance, and what is assigned, from a
 * single GET /teacher/groups.
 */
-->

<template>
  <PageFrame class="my-classes-page">
    <div class="page-header">
      <div>
        <h2>{{ t('myClasses.title') }}</h2>
        <p class="page-subtitle">{{ t('myClasses.subtitle') }}</p>
      </div>
      <div class="header-actions">
        <button
          v-if="!isPersonalContext"
          type="button"
          class="btn btn-primary create-button"
          data-test="create-class"
          @click="showCreateModal = true"
        >
          <i class="fas fa-plus"></i>
          <span>{{ t('myClasses.createClass') }}</span>
        </button>
        <button
          type="button"
          class="refresh-button"
          data-test="refresh"
          :title="t('myClasses.refresh')"
          :disabled="store.isLoading"
          @click="store.loadGroups()"
        >
          <i class="fas fa-sync-alt" :class="{ 'fa-spin': store.isLoading }"></i>
          <span>{{ t('myClasses.refresh') }}</span>
        </button>
      </div>
    </div>

    <div v-if="store.error" class="load-error" data-test="load-error">
      <i class="fas fa-exclamation-triangle"></i>
      <span>{{ store.error }}</span>
      <button type="button" class="retry-button" data-test="retry" @click="store.loadGroups()">
        {{ t('myClasses.retry') }}
      </button>
    </div>

    <div v-if="showFilters" class="class-filters" data-test="class-filters">
      <label class="class-search">
        <i class="fas fa-search" aria-hidden="true"></i>
        <input
          v-model="searchQuery"
          type="search"
          class="class-search-input"
          data-test="class-search"
          :placeholder="t('myClasses.searchPlaceholder')"
          :aria-label="t('myClasses.searchPlaceholder')"
        />
      </label>
      <div class="filter-chips" role="group" :aria-label="t('myClasses.filterLabel')">
        <button
          type="button"
          class="filter-chip"
          :class="{ 'is-active': visibilityFilter === 'active' }"
          :aria-pressed="visibilityFilter === 'active'"
          data-test="filter-active"
          @click="visibilityFilter = 'active'"
        >
          {{ t('myClasses.filterActive') }}
        </button>
        <button
          type="button"
          class="filter-chip"
          :class="{ 'is-active': visibilityFilter === 'all' }"
          :aria-pressed="visibilityFilter === 'all'"
          data-test="filter-all"
          @click="visibilityFilter = 'all'"
        >
          {{ t('myClasses.filterAll') }}
        </button>
      </div>
    </div>

    <div class="class-list" data-test="class-list">
      <!-- The user's classes are in another organization: say which, and go
           there in one click, rather than an empty list or an invitation to
           create an organization they do not need. -->
      <ClassesElsewhereNotice v-if="organizationsStore.classesElsewhereOrganization" />

      <!-- A personal organization is not a teaching place at all, so this page
           is not a class list there — it is the way out.

           Which way out depends on the plan: a trainer whose plan does not cover
           teaching cannot be sent to a creation form the backend refuses (core
           #476), so the funnel becomes the upgrade instead. Same slot, same
           elements, only the words and the destination change — the two variants
           must not move anything on the page between them. -->
      <div v-else-if="isPersonalContext" class="empty-state" data-test="personal-org-state">
        <i :class="planBlocksTeaching ? 'fas fa-lock' : 'fas fa-building'"></i>
        <p class="personal-org-title">
          {{ planBlocksTeaching ? t('myClasses.upgradeTitle') : t('myClasses.personalOrgTitle') }}
        </p>
        <p data-test="personal-org-message">
          {{ planBlocksTeaching ? t('myClasses.upgradeBody') : t('myClasses.personalOrgBody') }}
        </p>
        <p v-if="store.managesAnyClass" class="personal-org-hint" data-test="classes-elsewhere-hint">
          {{ t('myClasses.classesElsewhere') }}
        </p>
        <router-link
          v-if="planBlocksTeaching"
          to="/subscription-plans"
          class="btn btn-primary"
          data-test="upgrade-plan-cta"
        >
          {{ t('myClasses.upgradeCta') }}
        </router-link>
        <router-link
          v-else
          to="/organizations?create=1"
          class="btn btn-primary"
          data-test="create-organization-cta"
        >
          {{ t('myClasses.createOrganizationCta') }}
        </router-link>
      </div>

      <template v-else-if="isFirstLoad">
        <div
          v-for="placeholder in SKELETON_ROWS"
          :key="placeholder"
          class="class-row class-row--skeleton"
          data-test="class-row-skeleton"
          aria-hidden="true"
        ></div>
      </template>

      <div v-else-if="showEmptyState" class="empty-state" data-test="empty-state">
        <i class="fas fa-chalkboard-teacher"></i>
        <p data-test="empty-message">{{ emptyMessage }}</p>
        <button type="button" class="btn btn-primary" data-test="empty-cta" @click="showCreateModal = true">
          {{ t('myClasses.emptyCta') }}
        </button>
      </div>

      <div v-else-if="showNoSearchResults" class="empty-state" data-test="no-search-results">
        <i class="fas fa-search"></i>
        <p>{{ t('myClasses.noSearchResults', { query: searchQuery }) }}</p>
      </div>

      <template v-else>
        <ClassConsoleRow
          v-for="summary in listedClasses"
          :key="summary.group_id"
          :summary="summary"
        />
      </template>
    </div>

    <!-- Closed classes stay reachable without taking a single row of attention
         from the ones being taught today. -->
    <details v-if="showArchivedFold" class="archived-fold" data-test="archived-fold">
      <summary data-test="archived-summary">
        {{ t('myClasses.archivedFold', { count: archivedClasses.length }) }}
      </summary>
      <div class="class-list archived-list" data-test="archived-class-list">
        <ClassConsoleRow
          v-for="summary in archivedClasses"
          :key="summary.group_id"
          :summary="summary"
        />
      </div>
    </details>

    <EntityModal
      v-if="showCreateModal"
      :visible="showCreateModal"
      :entity="null"
      :entity-store="classGroupsStore"
      entity-name="class-groups"
      :fieldList="classGroupsStore.fieldList"
      @submit="createClass"
      @close="showCreateModal = false"
    />
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTranslations } from '../../composables/useTranslations'
import { useClassroomEntitlement } from '../../composables/useClassroomEntitlement'
import { useEntitySearch } from '../../composables/useEntitySearch'
import { useVisiblePolling } from '../../composables/useVisiblePolling'
import { useNotification } from '../../composables/useNotification'
import { useTeacherGroupsStore } from '../../stores/teacherGroups'
import { useOrganizationsStore } from '../../stores/organizations'
import { useClassGroupsStore } from '../../stores/classGroups'
import {
  classDisplayName,
  isInactiveClass,
  type TeacherGroupSummary
} from '../../services/domain/scenario/teacherService'
import PageFrame from '../Common/PageFrame.vue'
import ClassConsoleRow from '../Groups/ClassConsoleRow.vue'
import ClassesElsewhereNotice from '../Common/ClassesElsewhereNotice.vue'
import EntityModal from '../Modals/EntityModal.vue'

const SKELETON_ROWS = 3
const REFRESH_INTERVAL_MS = 30000

const store = useTeacherGroupsStore()
const organizationsStore = useOrganizationsStore()
const classGroupsStore = useClassGroupsStore()
const { locale } = useI18n()

const showCreateModal = ref(false)
const { showError } = useNotification()

// The org-less verdict, because the question here is "may this person teach at
// all" — the personal context this state belongs to answers the org-scoped one
// with a flat no whatever the plan says (core #475).
const { planAllowsClassrooms } = useClassroomEntitlement()

/** "active" hides closed classes in the fold; "all" lists them inline. */
const visibilityFilter = ref<'active' | 'all'>('active')

// Same call Entity.vue makes on /class-groups, so the subgroup after-create
// hook and its partial-failure reporting run identically here. The console
// list refetches because the new class comes from a different endpoint.
async function createClass(data: Record<string, string>) {
  try {
    await classGroupsStore.createEntity('/class-groups', data)
    showCreateModal.value = false
    await store.loadGroups()
  } catch (error: any) {
    // The modal stays open with the teacher's input intact; the failure is
    // said out loud — a silent console.error here once hid every create
    // failure behind an apparently frozen form.
    showError(
      error?.response?.data?.error?.message ||
        error?.response?.data?.error_message ||
        t('myClasses.createFailedBody'),
      t('myClasses.createFailedTitle')
    )
  }
}

const { t } = useTranslations({
  en: {
    myClasses: {
      title: 'My classes',
      subtitle: 'Who is connected, what is assigned, and where to step in.',
      refresh: 'Refresh',
      retry: 'Retry',
      empty: 'You do not manage any class yet.',
      emptyInOrganization: 'You manage no class in {organization}. Your other classes are in another organization — switch organization to see them.',
      emptyCta: 'Create a class',
      createClass: 'New class',
      createFailedTitle: 'Class not created',
      createFailedBody: 'The class could not be created. Check the form and try again.',
      searchPlaceholder: 'Search a class…',
      filterLabel: 'Filter classes',
      filterActive: 'Active',
      filterAll: 'All',
      archivedFold: 'Archived classes ({count})',
      noSearchResults: 'No class matches "{query}".',
      personalOrgTitle: 'Teaching happens in an organization',
      personalOrgBody: 'Your personal space carries your plan, not your classes. Create an organization to open your first class in it.',
      classesElsewhere: 'Your existing classes are in another organization — switch organization to see them.',
      createOrganizationCta: 'Create my organization',
      upgradeTitle: 'Teaching needs the Formateur plan',
      upgradeBody: 'Move to the Formateur plan to create your training organization and open your classes in it. Your current plan covers your own machines, not a class of learners.',
      upgradeCta: 'See the Formateur plan'
    }
  },
  fr: {
    myClasses: {
      title: 'Mes classes',
      subtitle: 'Qui est connecté, ce qui est assigné, et où intervenir.',
      refresh: 'Actualiser',
      retry: 'Réessayer',
      empty: 'Vous ne gérez encore aucune classe.',
      emptyInOrganization: 'Vous ne gérez aucune classe dans {organization}. Vos autres classes sont dans une autre organisation — changez d\'organisation pour les voir.',
      emptyCta: 'Créer une classe',
      createClass: 'Nouvelle classe',
      createFailedTitle: 'Classe non créée',
      createFailedBody: 'La classe n\'a pas pu être créée. Vérifiez le formulaire et réessayez.',
      searchPlaceholder: 'Rechercher une classe…',
      filterLabel: 'Filtrer les classes',
      filterActive: 'Actives',
      filterAll: 'Toutes',
      archivedFold: 'Classes archivées ({count})',
      noSearchResults: 'Aucune classe ne correspond à « {query} ».',
      personalOrgTitle: 'L\'enseignement se passe dans une organisation',
      personalOrgBody: 'Votre espace personnel porte votre forfait, pas vos classes. Créez une organisation pour y ouvrir votre première classe.',
      classesElsewhere: 'Vos classes existantes sont dans une autre organisation — changez d\'organisation pour les voir.',
      createOrganizationCta: 'Créer mon organisation',
      upgradeTitle: 'L\'enseignement nécessite le plan Formateur',
      upgradeBody: 'Passez au plan Formateur pour créer votre organisme et y ouvrir vos classes. Votre forfait actuel couvre vos propres machines, pas une classe d\'apprenants.',
      upgradeCta: 'Voir le plan Formateur'
    }
  }
})

// Classes never live in a personal organization (product decision #315, enforced
// in core #475), so there the console offers the way to a real one instead of a
// list and a create button the backend would refuse.
const isPersonalContext = computed(() => organizationsStore.isPersonalOrganizationContext)

// Only a verdict that actually says "no" turns the funnel into an upgrade pitch.
// An unresolved one keeps the create-organization call to action: quoting a price
// to a teacher who already pays for Formateur, because their features have not
// come back yet, is worse than the extra click a refusal would cost them.
const planBlocksTeaching = computed(() => planAllowsClassrooms.value === false)

// The console shows ONE organization at a time (see the teacherGroups store).
// No row names its organization: on this page they all share the active one,
// which the empty state and the switcher in the top bar already name.
const visibleClasses = computed(() => store.groupsInCurrentOrganization)

// Skeletons stand in only until the FIRST list arrives. A refresh over a list
// already on screen must not replace it with placeholders.
const isFirstLoad = computed(() => store.isLoading && store.groups.length === 0)

// The shared search box, over the classes already loaded — the console has the
// whole organization in memory, so there is nothing to ask the backend for.
const { searchQuery, results: matchingClasses } = useEntitySearch(
  visibleClasses,
  ref<Map<string, any> | undefined>(undefined)
)

/**
 * Live classes first — the ones the teacher may need to step into right now —
 * then alphabetically, so a class keeps its place between two refreshes.
 */
function byPresenceThenName(a: TeacherGroupSummary, b: TeacherGroupSummary): number {
  const presence = Number(b.live_session_count > 0) - Number(a.live_session_count > 0)
  if (presence !== 0) return presence
  return classDisplayName(a).localeCompare(classDisplayName(b), locale.value)
}

// Searching spans the closed classes too, so looking one up by name finds it
// in the fold instead of returning nothing.
const sortedMatches = computed(() => [...matchingClasses.value].sort(byPresenceThenName))
const openClasses = computed(() => sortedMatches.value.filter(summary => !isInactiveClass(summary)))
const archivedClasses = computed(() => sortedMatches.value.filter(isInactiveClass))

// "All" flattens the fold into the list rather than hiding it somewhere else,
// and closed classes still sink below the ones being taught.
const listedClasses = computed(() =>
  visibilityFilter.value === 'all'
    ? [...openClasses.value, ...archivedClasses.value]
    : openClasses.value
)

const showArchivedFold = computed(() =>
  !isPersonalContext.value &&
  !isFirstLoad.value &&
  visibilityFilter.value === 'active' &&
  archivedClasses.value.length > 0
)

const showEmptyState = computed(() =>
  store.isLoaded && visibleClasses.value.length === 0 && !store.error
)

// A search that matches nothing is not an empty console: the teacher has
// classes, just none by that name, and offering "create a class" there would
// answer a question nobody asked.
const showNoSearchResults = computed(() =>
  store.isLoaded && visibleClasses.value.length > 0 && sortedMatches.value.length === 0
)

// Filtering an empty page is noise; the filters appear with the classes.
const showFilters = computed(() =>
  !isPersonalContext.value && !isFirstLoad.value && visibleClasses.value.length > 0
)

const currentOrganizationName = computed(() =>
  organizationsStore.currentOrganization?.display_name || ''
)

// "You teach nothing" and "you teach, but not here" are different situations
// and want different answers — the second one is usually one organization
// switch away from what the teacher was looking for.
// With no organization loaded yet there is no name to put in the sentence, and
// "no class in ." reads as a bug — the plain message is true either way.
const emptyMessage = computed(() => {
  if (store.managesClassInAnotherOrganization && currentOrganizationName.value) {
    return t('myClasses.emptyInOrganization', { organization: currentOrganizationName.value })
  }
  return t('myClasses.empty')
})

// Reuses the fetch the landing decision just made when arriving straight from
// login, and refetches whenever the cache is older than the refresh promise.
onMounted(() => {
  store.ensureLoaded(REFRESH_INTERVAL_MS)
})

// A tick that lands while a request is still running would only queue a second
// one behind it; skipping is the same answer, one refresh later.
useVisiblePolling(() => {
  if (!store.isLoading) store.loadGroups()
}, REFRESH_INTERVAL_MS)
</script>

<style scoped>
/* Its parts still bring their own margins. */
.my-classes-page {
  gap: 0;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-lg);
  margin-bottom: var(--spacing-lg);
}

.page-header h2 {
  margin: 0;
  color: var(--color-text-primary);
}

.page-subtitle {
  margin: var(--spacing-xs) 0 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  flex-shrink: 0;
}

.create-button {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.refresh-button {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-tertiary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  cursor: pointer;
  flex-shrink: 0;
}

.refresh-button:hover:not(:disabled) {
  background: var(--color-primary-light);
  color: var(--color-primary);
}

.refresh-button:disabled {
  cursor: default;
  opacity: 0.7;
}

.load-error {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-danger-bg, rgba(239, 68, 68, 0.1));
  border-radius: var(--border-radius-sm);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.retry-button {
  margin-left: auto;
  padding: var(--spacing-xs) var(--spacing-md);
  background: transparent;
  border: var(--border-width-thin) solid var(--color-danger);
  border-radius: var(--border-radius-sm);
  color: var(--color-danger);
  cursor: pointer;
}

.class-filters {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.class-search {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  flex: 1;
  max-width: 320px;
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-md);
  color: var(--color-text-muted);
}

.class-search:focus-within {
  border-color: var(--color-primary);
}

.class-search-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
}

.class-search-input:focus {
  outline: none;
}

.filter-chips {
  display: flex;
  gap: var(--spacing-sm);
}

.filter-chip {
  padding: var(--spacing-xs) var(--spacing-md);
  background: transparent;
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-full);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.filter-chip.is-active {
  background: var(--color-primary-light);
  border-color: var(--color-primary);
  color: var(--color-primary);
  font-weight: var(--font-weight-semibold);
}

.archived-fold {
  margin-top: var(--spacing-md);
  padding-top: var(--spacing-md);
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.archived-fold summary {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.archived-list {
  margin-top: var(--spacing-sm);
}

/* The single source of a row's height: ClassConsoleRow reads this variable too,
   so a loading placeholder and a real row can never differ. */
.class-list {
  --class-row-min-height: 84px;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.class-row--skeleton {
  min-height: var(--class-row-min-height);
  background: var(--color-bg-secondary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  animation: skeleton-breathe 1.6s ease-in-out infinite;
}

@keyframes skeleton-breathe {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}

@media (prefers-reduced-motion: reduce) {
  .class-row--skeleton {
    animation: none;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-xl) var(--spacing-lg);
  color: var(--color-text-muted);
  text-align: center;
}

.empty-state i {
  font-size: var(--font-size-2xl, 2rem);
  color: var(--color-text-muted);
}

.empty-state p {
  margin: 0;
}

.personal-org-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.personal-org-hint {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
</style>
