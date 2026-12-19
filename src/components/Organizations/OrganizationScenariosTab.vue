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

<script setup lang="ts">
import { useFormatters } from '../../composables/useFormatters'
import { ref, computed, onMounted } from 'vue'
import { Archive, Calendar, Clock, FileArchive, FileCode, FileDown, FileInput, Filter, FlaskConical, Loader2, RotateCcw, Search, Server, Trash2 } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { useNotification } from '../../composables/useNotification'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { useScenarioEditorAccess } from '../../composables/useScenarioEditorAccess'
import { teacherService } from '../../services/domain/scenario'
import { useScenariosStore } from '../../stores/scenarios'
import BaseModal from '../Modals/BaseModal.vue'
import ScenarioImportModal from '../Modals/ScenarioImportModal.vue'
import { downloadBlob, downloadJSON } from '../../utils/download'
import AdminBadge from '../Common/AdminBadge.vue'
import { formatMinutes } from '../../utils/formatters'

interface OrgScenario {
  id: string
  name: string
  title: string
  difficulty: string
  instance_type?: string
  estimated_time_minutes?: number
  created_at?: string
  archived_at?: string | null
  can_manage?: boolean
  // CanRunScenario: who may export it. Absent on an older backend.
  can_run?: boolean
}

// Only mounted for org teachers and up (the Labs page of the organisation), who all import;
// export follows each scenario's can_run, archive and delete stay with the
// author and org managers.
const props = defineProps<{
  organizationId: string
}>()

const { canRetireScenario } = useScenarioEditorAccess()
const canRetire = (scenario: OrgScenario) =>
  canRetireScenario({ can_manage: scenario.can_manage, organization_id: props.organizationId })

const { isAdmin } = useAdminViewMode()

const { t, locale } = useTranslations({
  en: {
    orgScenarios: {
      title: 'Lab Library',
      importKillercoda: 'Import KillerCoda',
      importJson: 'Import JSON',
      noScenarios: 'No labs in this organization yet.',
      confirmDelete: 'Are you sure you want to delete this lab? This will also remove all assignments.',
      deleteSuccess: 'Lab deleted successfully',
      exportJson: 'Export JSON',
      exportKillercoda: 'Export KillerCoda Archive',
      delete: 'Delete',
      searchPlaceholder: 'Search labs...',
      difficulty: 'Difficulty',
      instanceType: 'Instance Type',
      estimatedTime: 'Estimated Time',
      createdAt: 'Created',
      confirmDeleteTitle: 'Delete Lab',
      cancel: 'Cancel',
      loadError: 'Failed to load labs',
      deleteError: 'Failed to delete lab',
      exportError: 'Failed to export lab',
      importSuccess: 'Lab imported successfully',
      difficultyBeginner: 'Beginner',
      difficultyIntermediate: 'Intermediate',
      difficultyAdvanced: 'Advanced',
      minutes: 'min',
      archive: 'Archive',
      unarchive: 'Restore',
      archived: 'Archived',
      showArchived: 'Show archived labs',
      confirmArchiveTitle: 'Archive Lab',
      confirmArchive: 'Archive this lab? It will no longer be offered to learners, assignable or launchable. Past results keep it in their history, and sessions running right now will finish.',
      archiveSuccess: 'Lab archived',
      archiveError: 'Failed to archive lab',
      noVisibleScenarios: 'No lab matches the current filters.',
      unarchiveSuccess: 'Lab restored',
      unarchiveError: 'Failed to restore lab'
    }
  },
  fr: {
    orgScenarios: {
      title: 'Bibliothèque de labs',
      importKillercoda: 'Importer KillerCoda',
      importJson: 'Importer JSON',
      noScenarios: 'Aucun lab dans cette organisation.',
      confirmDelete: 'Êtes-vous sûr de vouloir supprimer ce lab ? Cela supprimera également toutes les affectations.',
      deleteSuccess: 'Lab supprimé avec succès',
      exportJson: 'Exporter JSON',
      exportKillercoda: 'Exporter Archive KillerCoda',
      delete: 'Supprimer',
      searchPlaceholder: 'Rechercher des labs...',
      difficulty: 'Difficulté',
      instanceType: 'Type d\'instance',
      estimatedTime: 'Durée estimée',
      createdAt: 'Créé le',
      confirmDeleteTitle: 'Supprimer le lab',
      cancel: 'Annuler',
      loadError: 'Échec du chargement des labs',
      deleteError: 'Échec de la suppression du lab',
      exportError: 'Échec de l\'export du lab',
      importSuccess: 'Lab importé avec succès',
      difficultyBeginner: 'Débutant',
      difficultyIntermediate: 'Intermédiaire',
      difficultyAdvanced: 'Avancé',
      minutes: 'min',
      archive: 'Archiver',
      unarchive: 'Restaurer',
      archived: 'Archivé',
      showArchived: 'Afficher les labs archivés',
      confirmArchiveTitle: 'Archiver le lab',
      confirmArchive: 'Archiver ce lab ? Il ne sera plus proposé aux apprenants, ni affectable, ni lançable. Les résultats passés le conservent dans leur historique, et les sessions en cours iront à leur terme.',
      archiveSuccess: 'Lab archivé',
      archiveError: 'Échec de l\'archivage du lab',
      noVisibleScenarios: 'Aucun lab ne correspond aux filtres actuels.',
      unarchiveSuccess: 'Lab restauré',
      unarchiveError: 'Échec de la restauration du lab'
    }
  }
})

const { showError: notifyError, showSuccess: notifySuccess } = useNotification()
const scenariosStore = useScenariosStore()

// State
const scenarios = ref<OrgScenario[]>([])
const isLoading = ref(false)
const searchQuery = ref('')
const showDeleteModal = ref(false)
const scenarioToDelete = ref<OrgScenario | null>(null)
const showArchived = ref(false)
const showArchiveModal = ref(false)
const scenarioToArchive = ref<OrgScenario | null>(null)

// Import modal state
const importFormat = ref<'json' | 'archive' | null>(null)

// Archived scenarios stay in the library — the org still owns them and their
// results — but out of the way until asked for.
const filteredScenarios = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return scenarios.value.filter(s => {
    if (s.archived_at && !showArchived.value) return false
    if (!q) return true
    return s.title.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
  })
})

// Load scenarios
async function loadScenarios() {
  isLoading.value = true
  try {
    scenarios.value = await teacherService.orgListScenarios(props.organizationId)
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('orgScenarios.loadError'))
  } finally {
    isLoading.value = false
  }
}

// Delete scenario
function handleDelete(scenario: OrgScenario) {
  scenarioToDelete.value = scenario
  showDeleteModal.value = true
}

async function confirmDelete() {
  if (!scenarioToDelete.value) return
  try {
    await teacherService.orgDeleteScenario(props.organizationId, scenarioToDelete.value.id)
    showDeleteModal.value = false
    scenarioToDelete.value = null
    notifySuccess(t('orgScenarios.deleteSuccess'))
    await loadScenarios()
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('orgScenarios.deleteError'))
  }
}

// Archive / restore
function handleArchive(scenario: OrgScenario) {
  scenarioToArchive.value = scenario
  showArchiveModal.value = true
}

async function confirmArchive() {
  if (!scenarioToArchive.value) return
  try {
    await scenariosStore.archiveEntity('/scenarios', scenarioToArchive.value.id)
    showArchiveModal.value = false
    scenarioToArchive.value = null
    notifySuccess(t('orgScenarios.archiveSuccess'))
    await loadScenarios()
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('orgScenarios.archiveError'))
  }
}

async function handleUnarchive(scenario: OrgScenario) {
  try {
    await scenariosStore.unarchiveEntity('/scenarios', scenario.id)
    notifySuccess(t('orgScenarios.unarchiveSuccess'))
    await loadScenarios()
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('orgScenarios.unarchiveError'))
  }
}

// Export handlers
async function handleExportJSON(scenario: OrgScenario) {
  try {
    const data = await teacherService.orgExportScenarioJSON(props.organizationId, scenario.id)
    const name = scenario.title || scenario.name || scenario.id
    downloadJSON(data, `${name}.json`)
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('orgScenarios.exportError'))
  }
}

async function handleExportArchive(scenario: OrgScenario) {
  try {
    const blob = await teacherService.orgExportScenarioArchive(props.organizationId, scenario.id)
    const name = scenario.title || scenario.name || scenario.id
    downloadBlob(blob, `${name}.zip`)
  } catch (err: any) {
    notifyError(err.response?.data?.error_message || t('orgScenarios.exportError'))
  }
}

// Import handlers
function handleImportSuccess() {
  importFormat.value = null
  notifySuccess(t('orgScenarios.importSuccess'))
  loadScenarios()
}

// Helpers
function getDifficultyClass(difficulty: string) {
  switch (difficulty) {
    case 'beginner': return 'difficulty-beginner'
    case 'intermediate': return 'difficulty-intermediate'
    case 'advanced': return 'difficulty-advanced'
    default: return ''
  }
}

function translateDifficulty(difficulty: string): string {
  const difficultyMap: Record<string, string> = {
    beginner: t('orgScenarios.difficultyBeginner'),
    intermediate: t('orgScenarios.difficultyIntermediate'),
    advanced: t('orgScenarios.difficultyAdvanced')
  }
  return difficultyMap[difficulty] || difficulty
}

const formatters = useFormatters()
const formatDate = (dateStr: string) => formatters.formatDate(dateStr, '')

onMounted(() => {
  loadScenarios()
})
</script>

<template>
  <div class="scenarios-tab">
    <div class="tab-header">
      <h3>{{ t('orgScenarios.title') }}</h3>
      <div class="tab-header-actions">
        <button @click="importFormat = 'archive'" class="btn btn-sm btn-primary" data-testid="scenario-import-archive">
          <FileInput :size="16" aria-hidden="true" />
          {{ t('orgScenarios.importKillercoda') }}
          <AdminBadge v-if="isAdmin" icon-only />
        </button>
        <button @click="importFormat = 'json'" class="btn btn-sm btn-primary">
          <FileCode :size="16" aria-hidden="true" />
          {{ t('orgScenarios.importJson') }}
          <AdminBadge v-if="isAdmin" icon-only />
        </button>
      </div>
    </div>

    <!-- Search -->
    <div v-if="scenarios.length > 0" class="search-bar">
      <div class="search-input-wrapper">
        <Search :size="16" aria-hidden="true" />
        <input
          v-model="searchQuery"
          type="text"
          class="search-input"
          :placeholder="t('orgScenarios.searchPlaceholder')"
        />
      </div>
      <label class="ocf-toolbar-toggle">
        <input v-model="showArchived" type="checkbox" />
        {{ t('orgScenarios.showArchived') }}
      </label>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="loading-state" role="status">
      <Loader2 :size="20" class="ocf-spin" aria-hidden="true" />
    </div>

    <!-- Empty -->
    <div v-else-if="scenarios.length === 0" class="empty-state">
      <FlaskConical :size="32" aria-hidden="true" />
      <p>{{ t('orgScenarios.noScenarios') }}</p>
    </div>

    <!-- Everything hidden by the search or the archived toggle -->
    <div v-else-if="filteredScenarios.length === 0" class="empty-state">
      <Filter :size="32" aria-hidden="true" />
      <p>{{ t('orgScenarios.noVisibleScenarios') }}</p>
    </div>

    <!-- Scenario Cards -->
    <div v-else class="scenarios-list">
      <div
        v-for="scenario in filteredScenarios"
        :key="scenario.id"
        class="scenario-card"
        :class="{ 'ocf-scenario-archived': !!scenario.archived_at }"
      >
        <div class="scenario-info">
          <div class="scenario-title">
            {{ scenario.title || scenario.name }}
            <span v-if="scenario.archived_at" class="ocf-archived-badge">
              <Archive :size="12" aria-hidden="true" />
              {{ t('orgScenarios.archived') }}
            </span>
          </div>
          <div class="scenario-meta">
            <span
              v-if="scenario.difficulty"
              :class="['difficulty-badge', getDifficultyClass(scenario.difficulty)]"
            >
              {{ translateDifficulty(scenario.difficulty) }}
            </span>
            <span v-if="scenario.instance_type" class="meta-item">
              <Server :size="14" aria-hidden="true" />
              {{ scenario.instance_type }}
            </span>
            <span v-if="formatMinutes(scenario.estimated_time_minutes, locale)" class="meta-item">
              <Clock :size="14" aria-hidden="true" />
              {{ formatMinutes(scenario.estimated_time_minutes, locale) }}
            </span>
            <span v-if="scenario.created_at" class="meta-item">
              <Calendar :size="14" aria-hidden="true" />
              {{ formatDate(scenario.created_at) }}
            </span>
          </div>
        </div>
        <div class="scenario-actions">
          <!-- Export follows can_run; a backend without it offers it to all who see the tab. -->
          <template v-if="scenario.can_run ?? true">
          <button
            @click="handleExportJSON(scenario)"
            class="btn btn-sm btn-outline"
            :title="t('orgScenarios.exportJson')"
            data-testid="scenario-export-json"
          >
            <FileDown :size="16" aria-hidden="true" />
            {{ t('orgScenarios.exportJson') }}
          </button>
          <button
            @click="handleExportArchive(scenario)"
            class="btn btn-sm btn-outline"
            :title="t('orgScenarios.exportKillercoda')"
          >
            <FileArchive :size="16" aria-hidden="true" />
            {{ t('orgScenarios.exportKillercoda') }}
          </button>
          </template>
          <button
            v-if="canRetire(scenario) && !scenario.archived_at"
            @click="handleArchive(scenario)"
            class="btn btn-sm btn-outline"
            :title="t('orgScenarios.archive')"
            data-testid="scenario-archive"
          >
            <Archive :size="16" aria-hidden="true" />
            {{ t('orgScenarios.archive') }}
          </button>
          <button
            v-else-if="canRetire(scenario)"
            @click="handleUnarchive(scenario)"
            class="btn btn-sm btn-outline"
            :title="t('orgScenarios.unarchive')"
            data-testid="scenario-unarchive"
          >
            <RotateCcw :size="16" aria-hidden="true" />
            {{ t('orgScenarios.unarchive') }}
          </button>
          <button
            v-if="canRetire(scenario)"
            @click="handleDelete(scenario)"
            class="btn btn-sm btn-danger"
            data-testid="scenario-delete"
          >
            <Trash2 :size="16" aria-hidden="true" />
            {{ t('orgScenarios.delete') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <BaseModal
      :visible="showDeleteModal"
      :title="t('orgScenarios.confirmDeleteTitle')"
      size="small"
      :show-default-footer="true"
      :confirm-text="t('orgScenarios.delete')"
      :cancel-text="t('orgScenarios.cancel')"
      @confirm="confirmDelete"
      @close="showDeleteModal = false"
    >
      <p>{{ t('orgScenarios.confirmDelete') }}</p>
    </BaseModal>

    <!-- Archive Confirmation Modal -->
    <BaseModal
      :visible="showArchiveModal"
      :title="t('orgScenarios.confirmArchiveTitle')"
      size="small"
      :show-default-footer="true"
      :confirm-text="t('orgScenarios.archive')"
      :cancel-text="t('orgScenarios.cancel')"
      @confirm="confirmArchive"
      @close="showArchiveModal = false"
    >
      <p>{{ t('orgScenarios.confirmArchive') }}</p>
    </BaseModal>

    <ScenarioImportModal
      :visible="importFormat !== null"
      :format="importFormat ?? 'json'"
      :organization-id="organizationId"
      @close="importFormat = null"
      @imported="handleImportSuccess"
    />
  </div>
</template>

<style scoped>
.scenarios-tab {
  padding: 0;
}

.tab-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-lg);
}

.tab-header h3 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
}

.tab-header-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.search-bar {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
}

.search-bar .search-input-wrapper {
  flex: 1;
}

.ocf-toolbar-toggle {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin: 0;
  white-space: nowrap;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.ocf-archived-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin-left: var(--spacing-sm);
  padding: 0 var(--spacing-sm);
  border-radius: var(--border-radius-sm);
  background: var(--color-surface-variant);
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
}

.ocf-scenario-archived .scenario-title,
.ocf-scenario-archived .scenario-meta {
  opacity: 0.65;
}

.search-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.search-input-wrapper svg {
  position: absolute;
  left: var(--spacing-md);
  color: var(--color-text-muted);
}

.search-input {
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md) var(--spacing-sm) var(--spacing-2xl);
  border: 1px solid var(--color-border-medium);
  border-radius: var(--border-radius-md);
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
}

.search-input::placeholder {
  color: var(--color-text-muted);
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: var(--spacing-xl);
  color: var(--color-primary);
  font-size: var(--font-size-xl);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--spacing-2xl);
  color: var(--color-text-muted);
}

.empty-state svg {
  margin-bottom: var(--spacing-md);
}

.scenarios-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.scenario-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-md);
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  transition: var(--transition-base);
}

.scenario-card:hover {
  border-color: var(--color-border-medium);
}

.scenario-info {
  flex: 1;
}

.scenario-title {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  font-size: var(--font-size-md);
  margin-bottom: var(--spacing-xs);
}

.scenario-meta {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.meta-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.difficulty-badge {
  padding: 2px 8px;
  border-radius: var(--border-radius-sm);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.difficulty-beginner {
  background-color: var(--color-success-bg);
  color: var(--color-success-text);
}

.difficulty-intermediate {
  background-color: var(--color-warning-bg);
  color: var(--color-warning-text);
}

.difficulty-advanced {
  background-color: var(--color-danger-bg);
  color: var(--color-danger-text);
}

.scenario-actions {
  display: flex;
  gap: var(--spacing-sm);
}

.btn-outline {
  background: transparent;
  border: 1px solid var(--color-border-medium);
  color: var(--color-text-secondary);
}

.btn-outline:hover {
  background: var(--color-bg-tertiary);
  border-color: var(--color-border-dark);
}

/* Responsive */
@media (max-width: 768px) {
  .scenario-card {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--spacing-md);
  }

  .scenario-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .scenario-meta {
    flex-wrap: wrap;
  }

  .tab-header {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--spacing-sm);
  }

  .tab-header-actions {
    flex-wrap: wrap;
  }
}
</style>
