<template>
  <div class="ocf-scenario-workbench">
    <ScenarioEditorHeader
      :scenarios="allScenarios"
      :selected-scenario-id="selectedScenarioId"
      :current-scenario="currentScenario"
      :scenario-org-name="currentScenarioOrgName"
      :can-create-scenario="canCreateScenario"
      :can-edit-scenario="canEditScenario"
      :can-copy-to-org="canCopyToOrg"
      :can-export="!!currentScenario && canExportScenario(currentScenario)"
      :can-retire="!!currentScenario && canRetireScenario(currentScenario)"
      :is-admin="isAdmin"
      :can-preview="canPreviewScenario || launchableInCatalogue"
      :play-disabled-reason="canPlayScenario ? '' : t('scenarioEditor.playNeedsAccess')"
      :is-preview-loading="isPreviewLoading"
      :health-available="health.available.value"
      :blocking-count="health.blockingCount.value"
      :warning-count="health.warningCount.value"
      :findings="health.findings.value"
      :save-state="saveState"
      @select="requestScenario"
      @create-new="handleCreateNew"
      @export-json="currentScenario && exportScenario(currentScenario, 'json')"
      @export-killercoda="currentScenario && exportScenario(currentScenario, 'killercoda')"
      @copy-to-org="showDuplicateModal = true"
      @archive="showArchiveModal = true"
      @delete="showDeleteScenarioModal = true"
      @preview="play"
      @launch-check="showLaunchCheck = true"
      @fix-finding="fixFinding"
    >
      <template #import>
        <ScenarioImportMenu @imported="(scenario, source) => openImported(scenario, source === 'ai' ? 'scenarioEditor.aiCreateSuccess' : 'scenarioEditor.importSuccess')" />
      </template>
      <template #ai>
        <ScenarioAiButtons :scenario="currentScenario" :can-manage="canEditScenario" only="improve" @imported="onAiImported" />
      </template>
    </ScenarioEditorHeader>

    <!-- Nothing open: say what can be done, not that nothing is there. -->
    <section v-if="!currentScenario" class="ocf-workbench-empty" data-testid="editor-empty-state">
      <FlaskConical :size="32" class="ocf-workbench-empty-icon" aria-hidden="true" />
      <p v-if="archivedScenarioRequested" class="ocf-workbench-archived-notice" role="status" data-testid="editor-archived-notice">
        <Archive :size="16" aria-hidden="true" /> {{ t('scenarioEditor.archivedNotice') }}
      </p>
      <h2>{{ t('scenarioEditor.emptyTitle') }}</h2>
      <p>{{ t('scenarioEditor.emptyDescription') }}</p>
      <div class="ocf-workbench-empty-actions">
        <button v-if="canCreateScenario" type="button" class="ocf-btn-primary" data-testid="empty-create-scenario" @click="handleCreateNew">
          <Plus :size="16" aria-hidden="true" /> {{ t('scenarioEditor.createScenario') }}
        </button>
        <ScenarioImportButton @imported="openImported" />
        <ScenarioAiButtons :scenario="null" :can-manage="false" only="create" @imported="onAiImported" />
      </div>
    </section>

    <div v-else class="ocf-workbench" :class="{ 'is-lab': networkTabEnabled }">
      <LabWorkbenchCenter
        :key="currentScenario.id"
        :scenario-id="currentScenario.id"
        :lab-organization-id="currentScenario.organization_id || null"
        :can-edit="canEditScenario"
        :allow-rewiring="!!currentScenario.allow_rewiring"
        :machine="currentScenario.machine || 'incus'"
        :step-key="selectedKey"
        :step-machine="editingStep?.machine || ''"
        @machines="takeLabMachines"
        @update:dirty="dirty => machineScriptDirty = dirty"
      >
        <ScenarioOutline
          class="ocf-workbench-outline"
          :scenario="currentScenario"
          :steps="outline"
          :selected-key="selectedKey"
          :editable="canEditScenario"
          :can-edit-settings="canEditScenario"
          :translation-states="translationStates"
          :machine-sizes="labMachineSizes"
          :compact="networkTabEnabled"
          @select="requestStep"
          @move="moveOutlineStep"
          @insert="insertDraft"
          @insert-copies="(index, ids) => copyLibrarySteps(ids, index)"
          @edit-settings="openScenarioSettings"
        />

        <main class="ocf-workbench-center">
          <!-- A scenario the user only reads (a colleague's lab, a platform one):
               the same editor, read only, under a banner offering the copy. -->
          <p v-if="editingStep && !canEditScenario" class="ocf-readonly-banner" data-testid="readonly-step">
            <Lock :size="16" aria-hidden="true" />
            <span>{{ t(currentScenario.organization_id ? 'scenarioEditor.readOnlyStepBanner' : 'scenarioEditor.readOnlyPlatformBanner') }}</span>
            <button v-if="canCopyToOrg" type="button" class="ocf-btn-primary" data-testid="duplicate-into-org" @click="showDuplicateModal = true">
              <Copy :size="16" aria-hidden="true" /> {{ t('scenarioEditor.duplicateIntoMyOrg') }}
            </button>
          </p>
          <ScenarioStepEditor
            v-if="editingStep"
            :readonly="!canEditScenario"
            :show-effects="stepEffectsEnabled"
            :step-data="editingStep"
            :is-new="!editingStep.id"
            :is-first-step="selectedIndex === 0"
            :is-saving="isSavingStep"
            :error-message="stepSaveError"
            :locale="editingLocale"
            :default-locale="scenarioDefaultLocale"
            :translation="editingStepTranslation"
            :step-state="(editingStep.id && translationStates[editingStep.id]) || ''"
            :locale-label="languageName(editingLocale)"
            :default-locale-label="languageName(scenarioDefaultLocale)"
            :locales="scenarioLocales"
            :can-test-from-step="canPreviewScenario"
            :scenario-id="selectedScenarioId || ''"
            :started-check-preview-id="checkPreviewSessionId"
            :machines="labMachines"
            @update:dirty="stepDirty = $event"
            @save="handleSaveStep"
            @save-translation="handleSaveStepTranslation"
            @update:locale="handleEditingLocaleChange"
            @test-from-step="openPreviewConfirm"
            @start-check-preview="order => openPreviewConfirm(order, true)"
            @duplicate="duplicateSelectedStep"
            @delete="requestDeleteStep"
          />

          <!-- Its steps are not sent to this reader (a learner, say). -->
          <div v-else-if="!canEditScenario" class="ocf-workbench-placeholder" data-testid="readonly-state">
            <Lock :size="32" aria-hidden="true" />
            <h2>{{ t('scenarioEditor.readOnlyTitle') }}</h2>
            <p>{{ t('scenarioEditor.readOnlyBody') }}</p>
            <button
              v-if="canCopyToOrg"
              type="button"
              class="ocf-btn-primary"
              data-testid="duplicate-into-org"
              @click="showDuplicateModal = true"
            >
              <Copy :size="16" aria-hidden="true" /> {{ t('scenarioEditor.duplicateIntoMyOrg') }}
            </button>
            <p v-else class="ocf-workbench-hint">{{ t('scenarioEditor.duplicateNowhere') }}</p>
          </div>

          <div v-else-if="!outline.length" class="ocf-workbench-placeholder" data-testid="no-steps-state">
            <ListOrdered :size="32" aria-hidden="true" />
            <h2>{{ t('scenarioEditor.noStepsTitle') }}</h2>
            <p>{{ t('scenarioEditor.noStepsBody') }}</p>
          </div>
        </main>

        <!-- As on a run: where the selected step sits, and the steps either side. -->
        <nav v-if="networkTabEnabled && outline.length" class="ocf-workbench-step-nav" :aria-label="t('scenarioEditor.stepNavLabel')" data-testid="editor-step-nav">
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="selectedIndex <= 0" :aria-label="t('scenarioEditor.previousStep')" @click="requestStep(outline[selectedIndex - 1].key)">
            <ChevronLeft :size="16" aria-hidden="true" />
          </button>
          <strong>{{ t('scenarioEditor.stepPosition', { n: selectedIndex + 1, total: outline.length }) }}</strong>
          <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="selectedIndex < 0 || selectedIndex >= outline.length - 1" :aria-label="t('scenarioEditor.nextStep')" @click="requestStep(outline[selectedIndex + 1].key)">
            <ChevronRight :size="16" aria-hidden="true" />
          </button>
        </nav>
      </LabWorkbenchCenter>

      <ScenarioRail
        class="ocf-workbench-rail"
        :scenario="currentScenario"
        :steps="outline"
        :findings="health.findings.value"
        :health-available="health.available.value"
        :can-manage="canEditScenario"
        :org-name="currentScenarioOrgName"
        :lab-sizes="labMachineSizes?.sizes"
        @edit-settings="openScenarioSettings"
      >
        <template v-if="canEditScenario" #library>
          <StepLibrary
            :scenarios="allScenarios"
            :current-scenario-id="currentScenario.id"
            :insert-after="libraryInsertIndex"
            :busy="isCopyingSteps"
            @insert="ids => copyLibrarySteps(ids, libraryInsertIndex)"
          />
        </template>
      </ScenarioRail>
    </div>

    <ScenarioEditModal
      :visible="showScenarioEditModal"
      :editing-scenario="editingScenario"
      :title="editingScenario?.isNew ? t('scenarioEditor.createScenario') : canEditScenario ? t('scenarioEditor.editScenario') : t('scenarioEditor.railSettings')"
      :is-saving="isSaving"
      :error-message="modalError"
      :org-scopes="orgScopes"
      :group-scopes="groupScopes"
      :platform-scope-available="platformScopeAvailable"
      :available-create-scopes="availableCreateScopes"
      :scope-hint="scopeHint"
      :current-scenario-org-label="currentScenarioOrgLabel"
      :sizes="sizes"
      :aria-label="t('scenarioEditor.tabsLabel')"
      :readonly="!editingScenario?.isNew && !canEditScenario"
      :machine-templates="machineTemplatesStore.canAuthorTemplates"
      :other-machine-displays="otherMachineDisplays"
      :lab-tags="labTagsStore.tagsIn(appLocale)"
      :locale="editingLocale"
      :default-locale="scenarioDefaultLocale"
      :translation="editingScenarioTranslation"
      :locale-label="languageName(editingLocale)"
      :default-locale-label="languageName(scenarioDefaultLocale)"
      @close="closeScenarioEditModal"
      @save="handleSaveScenario"
      @save-translation="handleSaveScenarioTranslation"
      @update:locale="handleScenarioEditingLocaleChange"
    />

    <LaunchCheckModal
      v-if="currentScenario"
      :visible="showLaunchCheck"
      :scenario-id="currentScenario.id"
      @close="showLaunchCheck = false"
    />

    <ScenarioDuplicateModal
      :visible="showDuplicateModal"
      :scenario="currentScenario"
      @close="showDuplicateModal = false"
      @duplicated="openDuplicate"
    />

    <BaseModal
      :visible="!!stepPendingDelete"
      :title="t('scenarioEditor.confirmDelete')"
      size="small"
      :show-default-footer="true"
      :confirm-text="t('scenarioEditor.delete')"
      :cancel-text="t('scenarioEditor.cancel')"
      :confirm-icon="Trash2"
      @close="stepPendingDelete = null"
      @confirm="confirmDeleteStep"
    >
      <p>{{ t('scenarioEditor.deleteStepWarning', { name: stepPendingDelete?.title || '' }) }}</p>
    </BaseModal>

    <BaseModal
      :visible="unsavedGuard.isAsking.value"
      :title="t('scenarioEditor.unsavedTitle')"
      size="small"
      :show-default-footer="true"
      :confirm-text="t('scenarioEditor.discardChanges')"
      :cancel-text="t('scenarioEditor.keepEditing')"
      @close="unsavedGuard.answer(false)"
      @confirm="unsavedGuard.answer(true)"
    >
      <p>{{ t('scenarioEditor.unsavedBody') }}</p>
    </BaseModal>

    <BaseModal
      :visible="showDeleteScenarioModal"
      :title="t('scenarioEditor.confirmDelete')"
      size="small"
      :show-default-footer="true"
      :confirm-text="t('scenarioEditor.delete')"
      :cancel-text="t('scenarioEditor.cancel')"
      :confirm-icon="Trash2"
      @close="showDeleteScenarioModal = false"
      @confirm="handleDeleteScenario"
    >
      <p>{{ t('scenarioEditor.deleteScenarioWarning', { name: currentScenario?.title || currentScenario?.name || '' }) }}</p>
    </BaseModal>

    <!-- Archive Confirmation Modal -->
    <BaseModal
      :visible="showArchiveModal"
      :title="t('scenarioEditor.confirmArchiveTitle')"
      size="small"
      :show-default-footer="true"
      :confirm-text="t('scenarioEditor.archive')"
      :cancel-text="t('scenarioEditor.cancel')"
      :confirm-icon="Archive"
      @close="showArchiveModal = false"
      @confirm="handleArchive"
    >
      <p>{{ t('scenarioEditor.archiveWarning', { name: currentScenario?.title || currentScenario?.name || '' }) }}</p>
    </BaseModal>

    <!-- Preview ("Play as learner") Confirmation Modal -->
    <BaseModal
      :visible="showPreviewConfirmModal"
      :title="t('scenarioEditor.previewConfirmTitle')"
      size="small"
      :show-default-footer="true"
      :confirm-text="isPreviewLoading ? t('scenarioEditor.previewStarting') : t(blockingRunId ? 'scenarioEditor.previewAbandonRunAction' : 'scenarioEditor.previewConfirmAction')"
      :cancel-text="t('scenarioEditor.cancel')"
      :is-loading="isPreviewLoading"
      :confirm-icon="Play"
      @close="closePreviewConfirm"
      @confirm="handleConfirmPreview"
    >
      <p>{{ previewFromStepOrder === null ? t('scenarioEditor.previewConfirmBody') : t('scenarioEditor.previewFromStepConfirmBody') }}</p>
      <p v-if="labMachines.length > 1" data-testid="preview-lab-machines">{{ t('scenarioEditor.previewLabMachines', { n: labMachines.length }) }}</p>
      <p v-if="previewStaysInEditor">{{ t('scenarioEditor.previewForCheckBody') }}</p>
      <p v-if="blockingRunId" class="preview-blocked">{{ t('scenarioEditor.previewBlockedByRun') }}</p>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { Archive, ChevronLeft, ChevronRight, Copy, FlaskConical, ListOrdered, Lock, Play, Plus, Trash2 } from 'lucide-vue-next'
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { useScenariosStore } from '../../stores/scenarios'
import { useScenarioStepsStore } from '../../stores/scenarioSteps'
import { useOrganizationsStore } from '../../stores/organizations'
import { useScenarioEditorI18n } from '../../composables/useScenarioEditorI18n'
import { languageName } from '../../composables/useScenarioLexicon'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { useScenarioCreateScopes } from '../../composables/useScenarioCreateScopes'
import { useNotification } from '../../composables/useNotification'
import { useBudgetRejection } from '../../composables/useBudgetRejection'
import { useScenarioExport } from '../../composables/useScenarioExport'
import { useScenarioHealth } from '../../composables/useScenarioHealth'
import type { ScenarioHealthFinding } from '../../composables/useScenarioHealthSentence'
import { useUnsavedChangesGuard } from '../../composables/useUnsavedChangesGuard'
import { withoutUnseenScripts } from '../../utils/scenarioStepPayload'
import { previewOptions, previewRefusalKey } from '../../utils/scenarioPreview'
import { runPageRoute } from '../../utils/runPageRoute'
import {
  draftStep,
  findingFix,
  insertStep,
  moveStep,
  renumberSteps,
  savedPosition,
  toOutlineSteps,
  type OutlineStep,
  type StepType
} from '../../utils/scenarioOutline'
import ScenarioOutline from '../ScenarioEditor/ScenarioOutline.vue'
import ScenarioRail from '../ScenarioEditor/ScenarioRail.vue'
import ScenarioStepEditor from '../ScenarioEditor/ScenarioStepEditor.vue'
import ScenarioEditModal from '../ScenarioEditor/ScenarioEditModal.vue'
import LaunchCheckModal from '../ScenarioEditor/LaunchCheckModal.vue'
import LabWorkbenchCenter from '../LabNetwork/LabWorkbenchCenter.vue'
import { useLabNetworkAccess } from '../../composables/useLabNetworkAccess'
import type { LabMachine } from '../../types/labNetwork'
import type { MachineTemplate } from '../../types/machineTemplate'
import { followRenames, isMainMachine, labSizeSummary } from '../../utils/labNetwork'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { stopHostedRuns } from '../../services/domain/terminal/localMachine'
import { scenarioPayload, scenarioSettingsFrom } from '../../utils/scenarioSettings'
import { scenarioSaveErrorKey } from '../../utils/scenarioSaveError'
import { useLabAuthoringRefusal } from '../../composables/useLabAuthoringRefusal'
import { browserLabRefusal } from '../../utils/browserLabRefusal'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import ScenarioEditorHeader from '../ScenarioEditor/ScenarioEditorHeader.vue'
import ScenarioImportButton from '../ScenarioEditor/ScenarioImportButton.vue'
import ScenarioAiButtons from '../ScenarioEditor/ScenarioAiButtons.vue'
import ScenarioDuplicateModal from '../ScenarioEditor/ScenarioDuplicateModal.vue'
import ScenarioImportMenu from '../ScenarioEditor/ScenarioImportMenu.vue'
import StepLibrary from '../ScenarioEditor/StepLibrary.vue'
import { useScenarioEditorAccess } from '../../composables/useScenarioEditorAccess'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import BaseModal from '../Modals/BaseModal.vue'
import { scenarioTranslationService, scenarioSessionService, scenarioStepService } from '../../services/domain/scenario'
import type { LocaleCoverage, StepTranslation, ScenarioTranslation } from '../../services/domain/scenario'
import { terminalService } from '../../services/domain/terminal/terminalService'
import { useLabTagsStore } from '../../stores/labTags'
import type { Size } from '../../types/terminal'
import { organizationName } from '../../utils/organizationName'

const route = useRoute()
const router = useRouter()

const { t, locale: appLocale } = useScenarioEditorI18n()
const { t: tNetwork } = useLabNetworkI18n()

const scenariosStore = useScenariosStore()
const scenarioStepsStore = useScenarioStepsStore()
const organizationsStore = useOrganizationsStore()
const { isAdmin } = useAdminViewMode()
const notification = useNotification()
const { explainRefusedSave } = useLabAuthoringRefusal()
const { budgetRefusalMessage } = useBudgetRejection()
const { exportScenario } = useScenarioExport()
// Who may export, archive or delete goes beyond who may edit: see the helpers.
const { canExportScenario, canRetireScenario } = useScenarioEditorAccess()
// Step banners (the editor's Effects tab) are behind a flag, off by default.
const stepEffectsEnabled = useFeatureFlags().createReactiveFlag('scenario_step_effects')

// Where a new or imported scenario may go — see useScenarioCreateScopes.
const {
  orgScopes,
  groupScopes,
  platformScopeAvailable,
  availableCreateScopes,
  canCreateScenario,
  parseScopeKey,
  pickDefaultScopeKey,
  copyScopesFor,
  loadScopeSources,
} = useScenarioCreateScopes()

const allScenarios = computed(() => scenariosStore.entities)
const selectedScenarioId = ref<string | null>(null)
const currentScenario = ref<any>(null)
const archivedScenarioRequested = ref(false)

const health = useScenarioHealth(computed(() => (currentScenario.value?.can_manage ? currentScenario.value.id : null)))

// `can_manage` is the backend's own CanManageScenario verdict (creator, org
// manager or owner, admin). Guessing it here from
// memberships disagreed with the hooks in both directions.
const canEditScenario = computed(() => !!currentScenario.value?.can_manage)

// Somewhere to put a copy — the same rule the duplicate modal offers.
const canCopyToOrg = computed(() => {
  const { orgs, groups } = copyScopesFor(currentScenario.value)
  return orgs.length + groups.length > 0
})

const currentScenarioOrgName = computed<string | null>(() => {
  const orgId = currentScenario.value?.organization_id
  if (!orgId) return null
  const org = organizationsStore.getOrganizationById(orgId)
  return organizationName(org) || null
})

const currentScenarioOrgLabel = computed<string | null>(() => {
  if (!currentScenario.value) return null
  if (!currentScenario.value.organization_id) return isAdmin.value ? t('scenarioEditor.platformOnly') : null
  return currentScenarioOrgName.value
})

// ---- Outline and the step being edited ----

const outline = ref<OutlineStep[]>([])
const selectedKey = ref<string | null>(null)
const selectedIndex = computed(() => outline.value.findIndex(step => step.key === selectedKey.value))
// The selected step with everything the form edits (scripts included).
const editingStep = ref<Record<string, any> | null>(null)
const stepDirty = ref(false)
const isSavingStep = ref(false)
const stepSaveError = ref('')

// What the lab adds to a machine stays written while another step opens: it is
// lost only with the page or the lab.
const machineScriptDirty = ref(false)
const unsavedGuard = useUnsavedChangesGuard(computed(() => stepDirty.value || machineScriptDirty.value))
const confirmDiscardStep = () => stepDirty.value ? unsavedGuard.confirmDiscard() : Promise.resolve(true)

const saveState = computed(() => {
  // Nothing to save on a step the user only reads.
  if (!editingStep.value || !canEditScenario.value) return null
  if (isSavingStep.value || pendingOrderWrites.value > 0) return 'saving'
  return stepDirty.value || !editingStep.value.id ? 'dirty' : 'saved'
})

// Playing a lab follows the same reach as exporting it: its managers, and its
// organization's teachers (ocf-core opens preview at teacher).
const canPlayScenario = computed(() => !!currentScenario.value && canExportScenario(currentScenario.value))
const canPreviewScenario = computed(() => canPlayScenario.value && outline.value.some(step => step.id))

// A scenario the user may not preview may still be one the catalogue lets
// them launch (a public one, say): the launcher's own verdict, `launchable` on
// GET /scenario-sessions/available, read once per scenario opened.
const launchableInCatalogue = ref(false)
watch(() => currentScenario.value?.id, async id => {
  launchableInCatalogue.value = false
  if (!id || canPreviewScenario.value) return
  const available = await scenarioSessionService
    .listScenarios(organizationsStore.currentOrganization?.id)
    .catch(() => [])
  if (currentScenario.value?.id === id) {
    launchableInCatalogue.value = !!available.find((s: any) => s.id === id)?.launchable
  }
})

// Play previews what the user may preview; anything else they may launch is
// launched where launching lives, from its card in the catalogue.
function play() {
  if (canPreviewScenario.value) openPreviewConfirm()
  else if (launchableInCatalogue.value) router.push({ name: 'MyLabs', query: { scenario: currentScenario.value.id } })
}

// ---- Languages ----

// Which language the editor is working in. Equal to the scenario's default —
// or empty — means authoring the original.
const editingLocale = ref('')
const translationCoverage = ref<LocaleCoverage[]>([])
const editingStepTranslation = ref<StepTranslation | null>(null)
const editingScenarioTranslation = ref<ScenarioTranslation | null>(null)

const scenarioLocales = computed<string[]>(() => {
  const raw = currentScenario.value?.locales
  if (!raw) return []
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch {
    return []
  }
})

const scenarioDefaultLocale = computed<string>(() => currentScenario.value?.default_locale || '')

const isTranslating = computed(
  () => !!editingLocale.value && editingLocale.value !== scenarioDefaultLocale.value
)

/** Per-step state for the language being edited, keyed by step id. */
const translationStates = computed<Record<string, 'translated' | 'stale' | 'missing'>>(() => {
  if (!isTranslating.value) return {}
  const found = translationCoverage.value.find(c => c.locale === editingLocale.value)
  if (!found) return {}
  return Object.fromEntries(found.steps.map(s => [s.step_id, s.state]))
})

/**
 * Refresh how much of each language is done. Re-read after every translation
 * save, because saving is also what marks a step caught up.
 */
const loadTranslationCoverage = async () => {
  // Only a manager may read it, and only a scenario in two languages has any.
  if (!canEditScenario.value || scenarioLocales.value.length < 2) {
    translationCoverage.value = []
    return
  }
  try {
    translationCoverage.value = await scenarioTranslationService.getCoverage(currentScenario.value.id)
  } catch (err) {
    console.error('Failed to load translation coverage:', err)
    translationCoverage.value = []
  }
}

// ---- Loading ----

// Machine size catalog, for ScenarioEditModal's instance_type dropdown.
const sizes = ref<Size[]>([])
const labTagsStore = useLabTagsStore()

onMounted(async () => {
  await Promise.all([
    scenariosStore.loadActiveEntities(),
    loadScopeSources(),
    // Best-effort: without the sizes endpoint the modal falls back to a text input.
    terminalService.getSizes()
      .then(list => { sizes.value = [...list].sort((a, b) => a.sort_order - b.sort_order) })
      .catch(err => {
        console.warn('[ScenarioEditor] failed to load sizes catalog, falling back to text input', err)
        sizes.value = []
      }),
    // Best-effort: without the tags, the editor offers none and keeps the lab's.
    labTagsStore.loadTags().catch(err => console.warn('[ScenarioEditor] failed to load lab tags', err)),
  ])

  const scenarioIdFromUrl = route.query.scenarioId as string | undefined
  if (scenarioIdFromUrl) await openScenario(scenarioIdFromUrl)
})

/** Asks before leaving unsaved edits, then opens the scenario. */
async function requestScenario(id: string | null) {
  if (id === selectedScenarioId.value) return
  if (!(await unsavedGuard.confirmDiscard())) return
  await openScenario(id)
}

/**
 * Loads a scenario with its steps and opens `stepKey`, or its first step.
 * Also how the editor refreshes after a write: the same step stays open.
 */
async function openScenario(id: string | null, stepKey?: string | null) {
  selectedScenarioId.value = id
  // The layout keys the page on the full URL: only a scenario change goes in
  // it, and it reloads the page — the step open is page state, not URL.
  if ((route.query.scenarioId || null) !== id) {
    router.replace({ query: id ? { scenarioId: id } : {} })
    return
  }
  if (!id) {
    currentScenario.value = null
    outline.value = []
    selectStepData(null)
    return
  }

  try {
    const response = await axios.get(`/scenarios/${id}?include=steps`)
    const scenario = response.data
    if (!scenario) return
    // A link to an archived scenario says so rather than open what the picker
    // no longer lists.
    if (scenario.archived_at) {
      selectedScenarioId.value = null
      archivedScenarioRequested.value = true
      return
    }
    const sameScenario = currentScenario.value?.id === scenario.id
    currentScenario.value = scenario
    if (!sameScenario) {
      // A language chosen for one scenario means nothing for the next.
      editingLocale.value = scenario.default_locale || ''
    }
    await loadTranslationCoverage()
    let steps = scenario.steps || scenario.scenario_steps || []
    // A scenario the user cannot edit comes without its steps; its read-only
    // copy carries them in full, with the setup script the settings show.
    // Refused — to a learner, say — the editor keeps the "steps appear once
    // duplicated" fallback.
    if (!scenario.can_manage) {
      const readOnly = await scenarioStepService.loadReadOnly(scenario.id).catch(() => null)
      if (readOnly) {
        steps = readOnly.steps
        if (currentScenario.value?.id === scenario.id) {
          currentScenario.value = { ...currentScenario.value, setup_script: readOnly.setup_script }
        }
      }
    }
    outline.value = toOutlineSteps(steps)
    const keep = outline.value.find(step => step.key === stepKey) || outline.value[0] || null
    await selectStepData(keep)
  } catch (err) {
    console.error('Error loading scenario:', err)
    notification.showError(t('scenarioEditor.loadError'))
  }
}

async function requestStep(key: string) {
  if (key === selectedKey.value) return
  if (!(await confirmDiscardStep())) return
  dropUnsavedDraft()
  await selectStepData(outline.value.find(step => step.key === key) || null)
}

// A draft left unsaved goes when the author moves on — they were asked.
function dropUnsavedDraft() {
  outline.value = outline.value.filter(step => step.id)
}

/**
 * Opens a step in the editor. A saved step is read in full first: the
 * scenario's step list leaves out its scripts, and a form opened without them
 * would blank them on the next save.
 */
async function selectStepData(step: OutlineStep | null) {
  selectedKey.value = step?.key ?? null
  stepSaveError.value = ''
  editingStepTranslation.value = null
  if (!step) {
    editingStep.value = null
    return
  }
  // A draft, or a step of a scenario the user only reads: the list already
  // holds everything shown (the read-only list carries no scripts to fetch).
  if (!step.id || !canEditScenario.value) {
    editingStep.value = { ...step }
    return
  }
  try {
    const full = await scenarioStepService.loadStep(step.id)
    if (selectedKey.value !== step.key) return
    if (isTranslating.value) {
      editingStepTranslation.value = await scenarioTranslationService
        .getStepTranslation(step.id, editingLocale.value)
        .catch(() => null)
    }
    editingStep.value = { ...full, key: step.key }
  } catch (err) {
    console.error('Failed to load step:', err)
    editingStep.value = { ...step, _receivedFields: [] }
  }
}

// ---- Outline edits: the list order is the step order ----

// Order writes run one after another, each on the list as it is by then: two
// quick moves renumbering at once would interleave their PATCHes on stale
// orders and store neither.
let orderWrites: Promise<void> = Promise.resolve()
const pendingOrderWrites = ref(0)

function persistOutlineOrder(): Promise<void> {
  pendingOrderWrites.value++
  orderWrites = orderWrites.catch(() => {}).then(async () => {
    const { failedLabels } = await renumberSteps(outline.value)
    if (failedLabels.length > 0) {
      notification.showError(t('scenarioEditor.orderSyncFailed', { steps: failedLabels.join(', ') }))
    }
  }).finally(() => { pendingOrderWrites.value-- })
  return orderWrites
}

async function moveOutlineStep(from: number, to: number) {
  outline.value = moveStep(outline.value, from, to)
  await persistOutlineOrder()
  if (editingStep.value?.id) {
    const moved = outline.value.find(step => step.key === editingStep.value?.key)
    if (moved) editingStep.value.order = moved.order
  }
  health.refresh()
}

function fixFinding(finding: ScenarioHealthFinding) {
  const fix = findingFix(finding, outline.value)
  if (fix.action === 'add-step') return insertDraft(outline.value.length, 'terminal')
  if (fix.action === 'open-step') return requestStep(fix.key)
  return openScenarioSettings()
}

async function insertDraft(index: number, type: StepType) {
  if (!(await confirmDiscardStep())) return
  // Insert before the step that was at `index`, wherever dropping a draft moved it.
  const before = outline.value[index]
  dropUnsavedDraft()
  const at = before?.id ? outline.value.indexOf(before) : outline.value.length
  const draft = draftStep(type)
  outline.value = insertStep(outline.value, draft, at)
  await selectStepData(draft)
}

// ---- Copying steps from the step library ----

// The library inserts after the selected step, or at the end with none.
const libraryInsertIndex = computed(() => (selectedIndex.value >= 0 ? selectedIndex.value + 1 : outline.value.length))
const isCopyingSteps = ref(false)

/**
 * Copies library steps into this scenario at outline position `index`. The
 * server copies them, scripts included — the browser never sees those — and
 * places them; the editor then reloads and opens the first copy.
 */
async function copyLibrarySteps(stepIds: string[], index: number) {
  if (!currentScenario.value || !stepIds.length) return
  if (!(await confirmDiscardStep())) return
  const position = savedPosition(outline.value, index)
  dropUnsavedDraft()
  isCopyingSteps.value = true
  try {
    const response = await axios.post(`/scenarios/${currentScenario.value.id}/steps/copy`, {
      source_step_ids: stepIds,
      position
    })
    const copies = response.data?.steps
    notification.showSuccess(t('scenarioEditor.libraryCopied', { count: String(stepIds.length) }))
    await refreshAfterWrite(Array.isArray(copies) && copies[0]?.id ? copies[0].id : selectedKey.value)
  } catch (err: any) {
    notification.showError(err.response?.data?.error_message || t('scenarioEditor.libraryCopyError'))
  } finally {
    isCopyingSteps.value = false
  }
}

// ---- Step save, duplicate, delete ----

const handleSaveStep = async (formData: any) => {
  const step = editingStep.value
  if (!step || !currentScenario.value) return
  isSavingStep.value = true
  stepSaveError.value = ''
  try {
    // /scenario-steps has no questions field: they go through their own endpoint.
    const { questions: newQuestions, ...stepFields } = formData
    const stepData: Record<string, any> = withoutUnseenScripts({ ...stepFields }, step._receivedFields ?? [])
    stepData.step_type = step.step_type

    let stepId = step.id as string | undefined
    if (!stepId) {
      stepData.scenario_id = currentScenario.value.id
      // Provisionally last, so a failed renumber never leaves two steps on the
      // same order; the renumber then moves it to where it was inserted.
      stepData.order = Math.max(-1, ...outline.value.filter(s => s.id).map(s => s.order)) + 1
      const created = await scenarioStepsStore.createEntity('/scenario-steps', stepData)
      stepId = created?.id || created?.data?.id
      const draft = outline.value.find(s => s.key === step.key)
      if (draft && stepId) {
        Object.assign(draft, { id: stepId, key: stepId, order: stepData.order, isNew: false })
        selectedKey.value = stepId
        await persistOutlineOrder()
      }
    } else {
      await scenarioStepsStore.updateEntity('/scenario-steps', stepId, stepData)
    }

    if (stepId && (step.step_type === 'quiz' || step.step_type === 'survey' || (Array.isArray(newQuestions) && newQuestions.length > 0))) {
      await scenarioStepService.syncQuestions(stepId, step.questions || [], newQuestions || [])
    }

    await refreshAfterWrite(stepId)
  } catch (err: any) {
    console.error('Save step failed:', err)
    stepSaveError.value = explainRefusedSave(err) ||
      err.response?.data?.error_message || err.response?.data?.message || err.message || t('scenarioEditor.saveError')
  } finally {
    isSavingStep.value = false
  }
}

// Duplicating is copying the step right after itself: the server copies it
// whole — scripts, hints, questions, translations — as the library does.
function duplicateSelectedStep() {
  const step = editingStep.value
  if (!step?.id) return
  return copyLibrarySteps([step.id], selectedIndex.value + 1)
}

const stepPendingDelete = ref<OutlineStep | null>(null)

function requestDeleteStep() {
  const step = outline.value[selectedIndex.value]
  if (!step) return
  if (!step.id) {
    // A draft was never written: discarding it needs no confirmation.
    const index = selectedIndex.value
    outline.value = outline.value.filter(s => s.key !== step.key)
    stepDirty.value = false
    selectStepData(outline.value[Math.max(0, index - 1)] || null)
    return
  }
  stepPendingDelete.value = step
}

async function confirmDeleteStep() {
  const step = stepPendingDelete.value
  stepPendingDelete.value = null
  if (!step?.id) return
  try {
    const index = outline.value.findIndex(s => s.key === step.key)
    await scenarioStepsStore.deleteEntity('/scenario-steps', step.id)
    outline.value = outline.value.filter(s => s.key !== step.key)
    // Close the gap, so the orders stay 0..n-1.
    await persistOutlineOrder()
    stepDirty.value = false
    const next = outline.value[Math.min(index, outline.value.length - 1)]
    await refreshAfterWrite(next?.key ?? null)
  } catch (err: any) {
    notification.showError(err.response?.data?.error_message || t('scenarioEditor.deleteError'))
  }
}

/** Re-reads the scenario after a write, keeping `stepKey` open. */
async function refreshAfterWrite(stepKey: string | null | undefined) {
  stepDirty.value = false
  await Promise.all([
    openScenario(selectedScenarioId.value, stepKey),
    scenariosStore.loadActiveEntities()
  ])
  health.refresh()
}

// ---- Translations ----

/**
 * Switch the language being edited. The new language's text is fetched before
 * either value changes, so the form never shows one language's content under
 * another's label.
 */
const handleEditingLocaleChange = async (locale: string) => {
  const stepId = editingStep.value?.id
  let next: StepTranslation | null = null
  if (stepId && locale && locale !== scenarioDefaultLocale.value) {
    try {
      next = await scenarioTranslationService.getStepTranslation(stepId, locale)
    } catch (err) {
      console.error('Failed to load step translation:', err)
    }
  }
  editingStepTranslation.value = next
  editingLocale.value = locale
}

/**
 * Save a step's translation. Not routed through handleSaveStep: authoring and
 * translating write to different places.
 */
const handleSaveStepTranslation = async (fields: Record<string, string>) => {
  const stepId = editingStep.value?.id
  if (!stepId || !editingLocale.value) return
  isSavingStep.value = true
  stepSaveError.value = ''
  try {
    editingStepTranslation.value = await scenarioTranslationService.saveStepTranslation(
      stepId,
      editingLocale.value,
      fields,
      editingStepTranslation.value?.id
    )
    // Saving is also what marks the step caught up with its source.
    await loadTranslationCoverage()
  } catch (err: any) {
    stepSaveError.value =
      err.response?.data?.error?.details?.original ||
      err.response?.data?.error_message ||
      err.response?.data?.message ||
      t('scenarioEditor.saveError')
  } finally {
    isSavingStep.value = false
  }
}

// ---- Scenario settings (create / edit modal) ----

const showScenarioEditModal = ref(false)
const editingScenario = ref<any>({})
const isSaving = ref(false)
const modalError = ref('')

const scopeHint = computed(() => {
  const scope = parseScopeKey(editingScenario.value?._scopeKey)
  if (!scope) return ''
  if (scope.kind === 'platform') return t('scenarioEditor.scopeHintPlatform')
  if (scope.kind === 'org') return t('scenarioEditor.scopeHintOrg', { name: scope.name })
  return t('scenarioEditor.scopeHintGroup', { name: scope.name })
})

const machineTemplatesStore = useMachineTemplatesStore()
// The check testers run a browser preview's machines in this tab, from one
// step to the next: they stop with the editor, and the preview is free for its own page.
onBeforeUnmount(stopHostedRuns)

// The machines a step may name, as the lab's workspace reads and edits them;
// none with the multi-machine switches off, and the step editor stays as it was.
const { networkTabEnabled } = useLabNetworkAccess()
const labMachines = ref<LabMachine[]>([])
function takeLabMachines(machines: LabMachine[]) {
  followRenames(editingStep.value ? [...outline.value, editingStep.value] : outline.value, labMachines.value, machines)
  labMachines.value = machines
}
// "Check for a learner" (the header's button): whether the lab would start for them.
const showLaunchCheck = ref(false)

const labMachineSizes = computed(() => {
  const machines = labMachines.value
  if (machines.length < 2) return null
  const templates = Object.fromEntries((machineTemplatesStore.entities as MachineTemplate[]).map(tp => [tp.id!, tp]))
  return { count: machines.length, sizes: labSizeSummary(machines, templates) }
})
const otherMachineDisplays = computed(() => labMachines.value.filter(m => !isMainMachine(m)).map(machine => {
  const template = (machineTemplatesStore.entities as MachineTemplate[]).find(tp => tp.id === machine.machine_template_id)
  return template ? template.machine_display || 'terminal' : undefined
}))
const machineTemplatesOn = useFeatureFlags().createReactiveFlag('machine_templates')

const handleCreateNew = async () => {
  if (!(await unsavedGuard.confirmDiscard())) return
  editingScenario.value = {
    name: '',
    title: '',
    difficulty: 'beginner',
    tag_keys: [],
    estimated_time_minutes: 0,
    description: '',
    intro_text: '',
    finish_text: '',
    objectives: '',
    prerequisites: '',
    setup_script: '',
    instance_type: 'S',
    hostname: '',
    os_type: 'deb',
    source_type: 'builtin',
    flags_enabled: false,
    crash_traps: false,
    port_exposure_allowed: false,
    machine: 'incus',
    kind: 'course',
    machine_apps: '',
    machine_boot: '',
    machine_network: false,
    is_public: false,
    default_locale: '',
    locales: '',
    _scopeKey: pickDefaultScopeKey(),
    isNew: true
  }
  modalError.value = ''
  showScenarioEditModal.value = true
}

// Managers edit the settings; anyone else who sees the scenario reads them.
async function openScenarioSettings() {
  const scenario = currentScenario.value
  if (!scenario) return
  editingScenario.value = scenarioSettingsFrom(scenario)
  editingScenarioTranslation.value = null
  if (isTranslating.value && canEditScenario.value) {
    editingScenarioTranslation.value = await scenarioTranslationService
      .getScenarioTranslation(scenario.id, editingLocale.value)
      .catch(() => null)
  }
  modalError.value = ''
  showScenarioEditModal.value = true
}

const closeScenarioEditModal = () => {
  showScenarioEditModal.value = false
  editingScenario.value = {}
  modalError.value = ''
}

const handleSaveScenario = async () => {
  isSaving.value = true
  modalError.value = ''
  try {
    const entityData = scenarioPayload(editingScenario.value, currentScenario.value, {
      templatesOn: machineTemplatesOn.value,
      canAuthorTemplates: machineTemplatesStore.canAuthorTemplates
    })
    entityData.default_locale = entityData.default_locale || ''
    entityData.locales = entityData.locales || ''

    if (editingScenario.value.isNew) {
      // Dispatch on scope: platform / organization / group → distinct endpoints.
      const scope = parseScopeKey(editingScenario.value._scopeKey)
      if (!scope) {
        modalError.value = t('scenarioEditor.saveError')
        return
      }
      let result: any = null
      if (scope.kind === 'platform') {
        result = await scenariosStore.createEntity('/scenarios', entityData)
      } else {
        // Org or group scoped: the owner is in the URL path; a group also gets
        // its assignment created.
        const base = scope.kind === 'org' ? `/organizations/${scope.id}` : `/groups/${scope.id}`
        const response = await axios.post(`${base}/scenarios`, entityData)
        result = response.data?.data || response.data
      }
      const newId = result?.id || result?.data?.id
      closeScenarioEditModal()
      if (newId) {
        await scenariosStore.loadActiveEntities()
        await openScenario(newId)
      }
      return
    }

    const entityId = editingScenario.value.entityId
    await scenariosStore.updateEntity('/scenarios', entityId, entityData)
    closeScenarioEditModal()
    if (currentScenario.value?.id === entityId) {
      // Another template brings another machine, which only ocf-core can
      // describe: read the lab again so the rail shows it.
      if ('machine_template_id' in entityData) await openScenario(entityId, selectedKey.value)
      else currentScenario.value = { ...currentScenario.value, ...entityData }
      if (!editingLocale.value || !scenarioLocales.value.includes(editingLocale.value)) {
        editingLocale.value = scenarioDefaultLocale.value
      }
      await loadTranslationCoverage()
      health.refresh()
    }
  } catch (err: any) {
    const knownKey = scenarioSaveErrorKey(err)
    const refusal = browserLabRefusal(err)
    modalError.value = explainRefusedSave(err) ||
                       (refusal && tNetwork(refusal.key, refusal.params ?? {})) ||
                       (knownKey && t(knownKey)) ||
                       err.response?.data?.error_message ||
                       err.response?.data?.message ||
                       err.message ||
                       t('scenarioEditor.saveError')
  } finally {
    isSaving.value = false
  }
}

/** Switch language while the scenario modal is open, fetching before swapping. */
const handleScenarioEditingLocaleChange = async (locale: string) => {
  const scenarioId = editingScenario.value?.entityId
  let next: ScenarioTranslation | null = null
  if (scenarioId && locale && locale !== scenarioDefaultLocale.value) {
    try {
      next = await scenarioTranslationService.getScenarioTranslation(scenarioId, locale)
    } catch (err) {
      console.error('Failed to load scenario translation:', err)
    }
  }
  editingScenarioTranslation.value = next
  editingLocale.value = locale
}

/** Save the scenario's own text in one language — prose only, no configuration. */
const handleSaveScenarioTranslation = async (fields: Record<string, string>) => {
  const scenarioId = editingScenario.value?.entityId
  if (!scenarioId || !editingLocale.value) return
  isSaving.value = true
  modalError.value = ''
  try {
    editingScenarioTranslation.value = await scenarioTranslationService.saveScenarioTranslation(
      scenarioId,
      editingLocale.value,
      fields,
      editingScenarioTranslation.value?.id
    )
    closeScenarioEditModal()
  } catch (err: any) {
    modalError.value =
      err.response?.data?.error?.details?.original ||
      err.response?.data?.error_message ||
      err.response?.data?.message ||
      t('scenarioEditor.saveError')
  } finally {
    isSaving.value = false
  }
}

// ---- Import, AI, duplicate: each ends with the new scenario open ----

async function openImported(scenario: { id: string }, successKey = 'scenarioEditor.importSuccess') {
  if (!(await unsavedGuard.confirmDiscard())) return
  await scenariosStore.loadActiveEntities()
  await openScenario(scenario.id)
  notification.showSuccess(t(successKey))
}

function onAiImported(scenario: { id: string }, mode: 'create' | 'improve') {
  openImported(scenario, mode === 'improve' ? 'scenarioEditor.aiUpdateSuccess' : 'scenarioEditor.aiCreateSuccess')
}

const showDuplicateModal = ref(false)

async function openDuplicate(copy: { id: string }) {
  showDuplicateModal.value = false
  await scenariosStore.loadActiveEntities()
  if (copy?.id) await openScenario(copy.id)
}

// ---- Archive ----

// Archiving is confirmed because it retires the scenario for every learner and
// class at once. The editor lists no archived scenario, so the archived one
// closes; restoring it is the org Scenarios tab's and the admin list's job.
const showArchiveModal = ref(false)

const handleArchive = async () => {
  if (!currentScenario.value?.id) return
  try {
    await scenariosStore.archiveEntity('/scenarios', currentScenario.value.id)
    notification.showSuccess(t('scenarioEditor.archiveSuccess'))
    showArchiveModal.value = false
    stepDirty.value = false
    await openScenario(null)
  } catch (err: any) {
    notification.showError(err.response?.data?.error_message || t('scenarioEditor.archiveError'))
  }
}

const showDeleteScenarioModal = ref(false)

const handleDeleteScenario = async () => {
  if (!currentScenario.value?.id) return
  try {
    await scenariosStore.deleteEntity('/scenarios', currentScenario.value.id)
    showDeleteScenarioModal.value = false
    stepDirty.value = false
    await scenariosStore.loadActiveEntities()
    await openScenario(null)
  } catch (err: any) {
    notification.showError(err.response?.data?.error_message || t('scenarioEditor.deleteScenarioError'))
  }
}

// ---- "Play as learner" ----

// POST /scenarios/:id/preview bypasses the assignment check and provisions a
// real terminal, so the trainer plays the scenario exactly as a learner would.
const showPreviewConfirmModal = ref(false)
const isPreviewLoading = ref(false)
// The step a "Test from this step" preview starts at; null previews the whole scenario.
const previewFromStepOrder = ref<number | null>(null)
// A preview started for "Test this check" keeps the author in the editor,
// where the unsaved script is: the step editor runs the check once it is up.
const previewStaysInEditor = ref(false)
const checkPreviewSessionId = ref<string | null>(null)
// The author's own run of this scenario that refused the preview (409
// session_exists): confirming again abandons it, then starts the preview.
const blockingRunId = ref<string | null>(null)

const openPreviewConfirm = (fromStepOrder: number | null = null, staysInEditor = false) => {
  if (!canPreviewScenario.value) return
  previewFromStepOrder.value = fromStepOrder
  previewStaysInEditor.value = staysInEditor
  blockingRunId.value = null
  showPreviewConfirmModal.value = true
}

const closePreviewConfirm = () => {
  if (isPreviewLoading.value) return
  showPreviewConfirmModal.value = false
  previewFromStepOrder.value = null
  previewStaysInEditor.value = false
  blockingRunId.value = null
}

const handleConfirmPreview = async () => {
  if (!selectedScenarioId.value) return
  isPreviewLoading.value = true
  try {
    if (blockingRunId.value) {
      // Best-effort: a run that ended meanwhile no longer blocks, and one that
      // still does comes back as the same 409.
      await scenarioSessionService.abandonSession(blockingRunId.value).catch(() => {})
      blockingRunId.value = null
    }
    const orgId = currentScenario.value?.organization_id || undefined
    const result = await scenarioSessionService.previewScenario(
      selectedScenarioId.value,
      previewOptions(orgId, previewFromStepOrder.value)
    )
    if (previewStaysInEditor.value) {
      checkPreviewSessionId.value = result.scenario_session_id
      showPreviewConfirmModal.value = false
      previewStaysInEditor.value = false
      return
    }
    // Same tab, same route the launcher uses. The session view's back link
    // brings the trainer back to this scenario.
    const returnTo = router.resolve({
      name: 'ScenarioEditor',
      query: { scenarioId: selectedScenarioId.value }
    }).fullPath
    showPreviewConfirmModal.value = false
    await router.push(runPageRoute(result, { returnTo }))
  } catch (err: any) {
    const data = err?.response?.data
    if (err?.response?.status === 409 && data?.reason === 'session_exists' && data?.session_id) {
      blockingRunId.value = data.session_id
      return
    }
    // The quota's refusal, in machines, as a learner's launch says it; the
    // dialog closes, as the launch's does: nothing in it can free the quota.
    const budget = budgetRefusalMessage(err)
    if (budget) {
      showPreviewConfirmModal.value = false
      notification.showError(budget)
      return
    }
    const refusal = previewRefusalKey(err?.response?.status, data, previewFromStepOrder.value)
    notification.showError(refusal
      ? t(refusal, { requested: data?.disk_requested_gb, used: data?.disk_used_gb, quota: data?.disk_quota_gb })
      : data?.error_message || data?.message || err?.message || t('scenarioEditor.previewError'))
  } finally {
    isPreviewLoading.value = false
  }
}
</script>

<style scoped>
.preview-blocked {
  color: var(--color-warning-text);
}

.ocf-scenario-workbench {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 60px);
  background: var(--color-background);
}

.ocf-workbench {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr) auto;
}

/* A lab with the multi-machine switches on: its workspace, then the rail. */
.ocf-workbench.is-lab {
  grid-template-columns: minmax(0, 1fr) auto;
}

.ocf-workbench-outline {
  overflow-y: auto;
  border-right: 1px solid var(--color-border-light);
  background: var(--color-bg-secondary);
}

.ocf-workbench-center {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* In a lab's step column: the outline over the selected step, as a run's panel. */
.ocf-workbench.is-lab .ocf-workbench-outline {
  flex: 0 0 auto;
  max-height: 30%;
  border-right: none;
  border-bottom: 1px solid var(--color-border-light);
}

.ocf-workbench.is-lab .ocf-workbench-center {
  flex: 1;
  container: step-column / inline-size;
}

.ocf-workbench-step-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  border-top: 1px solid var(--color-border-light);
}

.ocf-workbench-rail {
  width: 360px;
}

.ocf-workbench-rail.is-collapsed {
  width: 3rem;
}

.ocf-workbench-empty,
.ocf-workbench-placeholder {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-2xl);
  text-align: center;
  color: var(--color-text-secondary);
}

.ocf-workbench-empty h2,
.ocf-workbench-placeholder h2 {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.ocf-workbench-empty p,
.ocf-workbench-placeholder p {
  max-width: 34rem;
  margin: 0;
}

.ocf-workbench-empty .ocf-workbench-archived-notice {
  margin-bottom: var(--spacing-md);
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1px solid var(--color-warning-border);
  border-radius: var(--border-radius-md);
  background: var(--color-warning-bg);
  color: var(--color-text-primary);
}

.ocf-workbench-empty-icon,
.ocf-workbench-placeholder > svg {
  color: var(--color-text-muted);
}

.ocf-workbench-empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-md);
}

.ocf-workbench-hint {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.ocf-readonly-banner {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin: var(--spacing-md) var(--spacing-lg) 0;
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-md);
  background: var(--color-warning-bg);
  color: var(--color-warning-text);
  font-size: var(--font-size-sm);
}

.ocf-readonly-banner .ocf-btn-primary {
  margin-left: auto;
}

.ocf-btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: var(--border-radius-md);
  background: var(--color-primary);
  color: var(--color-white);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.ocf-btn-primary:hover {
  background: var(--color-primary-hover);
}

.ocf-btn-primary:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* Below a laptop width the outline sits above the editor. */
@media (max-width: 1024px) {
  .ocf-scenario-workbench {
    height: auto;
    min-height: calc(100vh - 60px);
  }

  .ocf-workbench {
    grid-template-columns: minmax(0, 1fr);
  }

  .ocf-workbench-outline {
    max-height: 40vh;
    border-right: none;
    border-bottom: 1px solid var(--color-border-light);
  }

  .ocf-workbench-rail,
  .ocf-workbench-rail.is-collapsed {
    width: auto;
  }
}
</style>
