<!--
  Builds or edits one machine template: the recipe on the left, a live test
  session on the right. A blank template goes through six steps one after the
  other; an existing one, or a copy, shows the same steps as tabs.
-->
<template>
  <PageFrame class="labinux-mt-editor">
    <header class="labinux-mt-editor-header">
      <router-link to="/machine-templates" class="btn btn-link">
        <ArrowLeft :size="16" aria-hidden="true" /> {{ t('machineTemplates.backToList') }}
      </router-link>
      <h1>{{ isNew ? t('machineTemplates.createTitle') : (draft.title || t('machineTemplates.editTitle')) }}</h1>
    </header>

    <div v-if="readonlyReason" class="alert alert-info labinux-mt-readonly" data-testid="template-readonly">
      <span>{{ readonlyReason }}</span>
      <div class="labinux-mt-readonly-actions">
        <button v-if="canUnlockPublic" type="button" class="btn btn-sm btn-outline-secondary" data-testid="template-edit-public" @click="publicUnlocked = true">
          {{ t('machineTemplates.editPublic') }} <AdminBadge icon-only />
        </button>
        <router-link :to="{ path: '/machine-templates/new', query: { from: templateId } }" class="btn btn-sm btn-primary" data-testid="template-copy-and-edit">
          {{ t('machineTemplates.copyAndEdit') }}
        </router-link>
      </div>
    </div>

    <div class="labinux-mt-editor-body">
      <section class="labinux-mt-recipe">
        <ol v-if="isWizard" class="labinux-mt-progress" data-testid="template-wizard-progress">
          <li v-for="(s, index) in steps" :key="s.key" :class="{ active: index === stepIndex, done: index < stepIndex }">
            {{ index + 1 }}. {{ s.label }}
          </li>
        </ol>
        <TabStrip v-else v-model="activeStep" :tabs="steps" :aria-label="t('machineTemplates.editTitle')" />

        <div v-if="!loaded" class="loading" data-testid="template-loading"><Loader2 :size="16" class="ocf-spin" aria-hidden="true" /></div>
        <!-- A template that did not load gets no form: a save would write its
             blank fields over the real one. -->
        <div v-else-if="loadFailed" class="alert alert-danger labinux-mt-readonly" role="alert" data-testid="template-load-error">
          <span>{{ t('machineTemplates.templateLoadError') }}</span>
          <button type="button" class="btn btn-sm btn-outline-primary" data-testid="template-load-retry" @click="reload(route.query.from as string | undefined)">
            {{ t('machineTemplates.retry') }}
          </button>
        </div>
        <fieldset v-else class="labinux-mt-fields" :disabled="!!readonlyReason" :id="`panel-${activeStep}`" role="tabpanel">
          <TemplateBaseStep v-if="activeStep === 'base'" :draft="draft" :distributions="distributions" :catalog-failed="distributionsFailed" />
          <TemplateFeaturesStep v-else-if="activeStep === 'features'" :draft="draft" :features="features" :sizes="sizes" :distribution="chosenDistribution" />
          <TemplateStorageStep v-else-if="activeStep === 'storage'" :draft="draft" />
          <TemplateNetworkStep v-else-if="activeStep === 'network'" :draft="draft" />
          <TemplateSetupStep v-else-if="activeStep === 'setup'" :draft="draft" />
          <TemplateReviewStep v-else :draft="draft" :distributions="distributions" :prebuild-refusal="prebuildRefusal" />
        </fieldset>

        <!-- Reserved: the line is always there, so a message never moves the buttons. -->
        <p class="labinux-mt-status" :class="status.tone" role="status" data-testid="template-status">
          <span v-if="saveError" data-testid="template-save-error">{{ saveError }}</span>
          <template v-else>{{ status.text }}</template>
        </p>

        <div class="form-actions labinux-mt-actions">
          <button
            v-if="!isNew && !readonlyReason && !loadFailed"
            type="button"
            class="btn btn-outline-danger labinux-mt-delete"
            data-testid="template-delete"
            @click="confirmingDelete = true"
          >
            <Trash2 :size="16" aria-hidden="true" /> {{ t('machineTemplates.delete') }}
          </button>
          <button v-if="isWizard && stepIndex > 0" type="button" class="btn btn-outline-secondary" @click="stepIndex--">
            {{ t('machineTemplates.back') }}
          </button>
          <button v-if="isWizard && stepIndex < steps.length - 1" type="button" class="btn btn-primary" data-testid="template-next" @click="stepIndex++">
            {{ t('machineTemplates.next') }}
          </button>
          <button
            v-if="!readonlyReason && !loadFailed && (!isWizard || stepIndex === steps.length - 1)"
            type="button"
            class="btn btn-primary"
            :disabled="saving || !draftIsComplete(draft, distributions)"
            data-testid="template-save"
            @click="save()"
          >
            {{ t('machineTemplates.save') }}
          </button>
        </div>
      </section>

      <TemplateTestPanel
        :session-id="testSessionId"
        :setup="testSetup"
        :booting="booting"
        :elapsed-seconds="testElapsedSeconds"
        :disabled="!canTestBoot"
        :error="testError"
        @boot="testBoot"
        @stop="stopTestSession"
      >
        <!-- The saved template's builds: an unsaved Prebuild switch has none yet. -->
        <TemplateBuildsPanel
          v-if="stored?.prebuild && templateId"
          :key="savedCount"
          :template-id="templateId"
          :setup-script="stored.setup_script ?? ''"
        />
      </TemplateTestPanel>
    </div>

    <BaseModal
      v-if="leaveGuard.isAsking.value"
      :visible="true"
      :title="t('machineTemplates.leaveTitle')"
      size="small"
      :show-default-footer="true"
      :confirm-text="t('machineTemplates.leaveStop')"
      :cancel-text="t('machineTemplates.leaveStay')"
      data-testid="template-leave-dialog"
      @close="leaveGuard.answer(false)"
      @confirm="stopTestSession(); leaveGuard.answer(true)"
    >
      <p>{{ t('machineTemplates.leaveBody') }}</p>
    </BaseModal>

    <MachineTemplateDeleteDialog
      v-if="confirmingDelete"
      :template-id="templateId"
      :title="stored?.title || stored?.name || ''"
      @deleted="router.push('/machine-templates')"
      @close="confirmingDelete = false"
    />

    <MachineTemplateInUseDialog v-if="inUse" :in-use="inUse" :can-apply-to-all="stored?.can_apply_to_all !== false" @choose="saveWithMode" @cancel="inUse = null; afterSave = null" />
  </PageFrame>
</template>

<script setup lang="ts">
import { ArrowLeft, Loader2, Trash2 } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import PageFrame from '../Common/PageFrame.vue'
import TabStrip from '../Common/TabStrip.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import BaseModal from '../Modals/BaseModal.vue'
import TemplateBaseStep from '../MachineTemplates/TemplateBaseStep.vue'
import TemplateFeaturesStep from '../MachineTemplates/TemplateFeaturesStep.vue'
import TemplateStorageStep from '../MachineTemplates/TemplateStorageStep.vue'
import TemplateNetworkStep from '../MachineTemplates/TemplateNetworkStep.vue'
import TemplateSetupStep from '../MachineTemplates/TemplateSetupStep.vue'
import TemplateReviewStep from '../MachineTemplates/TemplateReviewStep.vue'
import TemplateTestPanel from '../MachineTemplates/TemplateTestPanel.vue'
import TemplateBuildsPanel from '../MachineTemplates/TemplateBuildsPanel.vue'
import MachineTemplateInUseDialog from '../MachineTemplates/MachineTemplateInUseDialog.vue'
import MachineTemplateDeleteDialog from '../MachineTemplates/MachineTemplateDeleteDialog.vue'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { useOrganizationsStore } from '../../stores/organizations'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { terminalService } from '../../services/domain/terminal/terminalService'
import { loadCatalogFeatures } from '../../composables/useScenarioAiCatalog'
import { useTemplateTestSession } from '../../composables/useTemplateTestSession'
import { useUnsavedChangesGuard } from '../../composables/useUnsavedChangesGuard'
import { copyDraft, draftFrom, draftIsComplete, draftMissing, newTemplateDraft, templatePayload } from '../../utils/machineTemplateDraft'
import { canEditTemplate, templateSizeKey } from '../../utils/machineTemplateRules'
import type { InUseSaveMode, MachineTemplate, TemplateInUse } from '../../types/machineTemplate'
import type { Distribution, Size } from '../../types/terminal'
import type { TemplateFeature } from '../MachineTemplates/TemplateFeaturesStep.vue'

const { t } = useMachineTemplateI18n()
const route = useRoute()
const router = useRouter()
const store = useMachineTemplatesStore()

// /machine-templates/new and /machine-templates/:id are one route that keeps
// this page mounted (meta.keepMounted), test session included, when a first
// save gives it its id. Opening another template reloads it.
const idOf = (param: unknown) => (param === 'new' ? '' : String(param))
const templateId = ref<string>(idOf(route.params.id))
const isNew = computed(() => !templateId.value)
// A copy starts filled in: its author changes one thing and saves.
const isWizard = computed(() => isNew.value && !route.query.from)
const draft = ref<MachineTemplate>(newTemplateDraft())
const stored = ref<MachineTemplate | null>(null)

const steps = computed(() => (['base', 'features', 'storage', 'network', 'setup', 'review'] as const)
  .map(key => ({ key, label: t(`machineTemplates.steps.${key}`) })))
const stepIndex = ref(0)
const activeStep = computed<string>({
  get: () => steps.value[stepIndex.value].key,
  set: key => { stepIndex.value = steps.value.findIndex(s => s.key === key) }
})

// A frozen version keeps labs on the machine they were written for, and a
// template the author does not manage is theirs to use, not to change.
// Every organization runs a public template: even an administrator who may
// edit it opens it read-only, and unlocks it on purpose.
const publicUnlocked = ref(false)
const canUnlockPublic = computed(() =>
  !!stored.value?.is_public && canEditTemplate(stored.value) && !publicUnlocked.value)

const readonlyReason = computed(() => {
  if (!stored.value) return ''
  if (stored.value.frozen_at) return t('machineTemplates.frozenNotice')
  if (canUnlockPublic.value) return t('machineTemplates.publicNotice')
  if (canEditTemplate(stored.value)) return ''
  return stored.value.is_public ? t('machineTemplates.publicNotice') : t('machineTemplates.readOnlyNotice')
})

const distributions = ref<Distribution[]>([])
const distributionsFailed = ref(false)
const features = ref<TemplateFeature[]>([])
const sizes = ref<Size[]>([])
const chosenDistribution = computed(() =>
  distributions.value.find(d => d.name === draft.value.compatible_instance_types?.[0]?.instance_type))

// The fields appear once the template is there: typing into a draft the load
// then replaces would lose what was typed.
const loaded = ref(false)
const loadFailed = ref(false)

async function loadDraft(copyOf?: string): Promise<void> {
  loadFailed.value = false
  try {
    if (templateId.value) {
      stored.value = await store.getTemplate(templateId.value)
      draft.value = draftFrom(stored.value)
    } else if (copyOf) {
      const source = await store.getTemplate(copyOf)
      draft.value = copyDraft(source, t('machineTemplates.copyOf', { title: source.title }))
    }
  } catch {
    loadFailed.value = true
  }
}

async function reload(copyOf?: string): Promise<void> {
  loaded.value = false
  await loadDraft(copyOf)
  loaded.value = true
}

onMounted(async () => {
  // Best effort: without a catalog the lists are empty and ocf-core still validates the save.
  const [d, s] = await Promise.all([
    terminalService.getDistributions().catch(() => {
      distributionsFailed.value = true
      return []
    }),
    terminalService.getSizes().catch(() => []),
    loadDraft(route.query.from as string | undefined)
  ])
  distributions.value = d
  sizes.value = s
  features.value = await loadCatalogFeatures(d)
  loaded.value = true
})

// Another template, or a new one, opened while this page is mounted. A first
// save's own replace already set templateId, and reloads nothing.
onBeforeRouteUpdate(async to => {
  const nextId = idOf(to.params.id)
  if (nextId && nextId === templateId.value) return
  stopTestSession()
  templateId.value = nextId
  stored.value = null
  publicUnlocked.value = false
  draft.value = newTemplateDraft()
  saveError.value = ''
  stepIndex.value = 0
  await reload(to.query.from as string | undefined)
})

// ---- Save ----

const saving = ref(false)
const saveError = ref('')
// "Saved" holds until the next edit.
const justSaved = ref(false)
watch(draft, () => { justSaved.value = false }, { deep: true })

const status = computed(() => {
  if (saveError.value) return { tone: 'text-danger', text: '' }
  if (justSaved.value) return { tone: 'text-success', text: t('machineTemplates.saved') }
  const missing = readonlyReason.value || loadFailed.value ? '' : draftMissing(draft.value, distributions.value)
  return { tone: 'text-muted', text: missing ? t(`machineTemplates.missing.${missing}`) : '' }
})
const inUse = ref<TemplateInUse | null>(null)
const confirmingDelete = ref(false)
// What to do once a save the in-use dialog interrupted has gone through.
const afterSave = ref<(() => void) | null>(null)

async function save(then?: () => void): Promise<void> {
  afterSave.value = then ?? null
  await persist()
}

function saveWithMode(mode: InUseSaveMode) {
  inUse.value = null
  return persist(mode)
}

// A new template, or a copy: "Copy and edit" names its source in the URL,
// "Save as a new template" copies the one open here.
async function persist(mode?: InUseSaveMode): Promise<void> {
  saving.value = true
  saveError.value = ''
  prebuildRefusal.value = ''
  try {
    const payload = templatePayload({
      ...draft.value,
      instance_type: templateSizeKey(draft.value, sizes.value, chosenDistribution.value, features.value) || draft.value.instance_type
    })
    if (isNew.value || mode === 'copy') {
      const organizationId = useOrganizationsStore().currentOrganization?.id
      if (!organizationId) {
        saveError.value = t('machineTemplates.noOrganization')
        return
      }
      const copyOf = mode === 'copy' ? templateId.value : (route.query.from as string | undefined)
      showSaved(await store.createTemplate(organizationId, payload, copyOf))
    } else if (stored.value && sameRecipe(payload, stored.value)) {
      // Nothing changed: a test boot of an unchanged template saves nothing,
      // and so asks nothing of the labs that use it.
    } else {
      const result = await store.saveTemplate(templateId.value, payload, mode)
      if (result.status === 'in_use') {
        inUse.value = result.inUse
        return
      }
      showSaved(result.template)
    }
    justSaved.value = true
    afterSave.value?.()
  } catch (err: any) {
    saveError.value = templateErrorMessage(err, 'machineTemplates.saveError')
    prebuildRefusal.value = prebuildRefusalOf(err)
  } finally {
    saving.value = false
  }
}

// ocf-core refuses a prebuild (its validation error on the field `prebuild`)
// when a run could never copy the machine: extra disks, or a setup script that
// reads OCF_LANG or the hostname, starts background work or uses /data. The
// reasons are ocf-core's WhyRunsCannotCopyABuild (models/machineTemplateRecipe.go).
// Shown next to the switch, in the author's words for those cases, in
// ocf-core's for any other.
const prebuildRefusal = ref('')
// ponytail: matched on ocf-core's English wording; a refusal code in details
// would make this exact. The precise words come first, "disk" last.
const PREBUILD_REFUSALS: [RegExp, string][] = [
  [/\/data/, 'machineTemplates.prebuildRefusedData'],
  [/OCF_LANG/, 'machineTemplates.prebuildRefusedLang'],
  [/background/i, 'machineTemplates.prebuildRefusedBackground'],
  [/hostname/i, 'machineTemplates.prebuildRefusedHostname'],
  [/disk/i, 'machineTemplates.prebuildRefusedDisks']
]
function prebuildRefusalOf(err: any): string {
  const details = err?.response?.data?.error?.details
  if (err?.response?.status !== 400 || details?.field !== 'prebuild') return ''
  const reason = String(details.reason ?? '')
  const known = PREBUILD_REFUSALS.find(([pattern]) => pattern.test(reason))
  return known ? t(known[1]) : reason
}

// ocf-core's messages are English: the author reads one of ours, by status.
function templateErrorMessage(err: any, fallbackKey: string): string {
  const status: number | undefined = err?.response?.status
  const byStatus: Record<number, string> = {
    400: 'machineTemplates.errorInvalid',
    403: 'machineTemplates.errorForbidden',
    404: 'machineTemplates.errorNotFound',
    409: 'machineTemplates.errorFrozen'
  }
  return t(status && byStatus[status] ? byStatus[status] : fallbackKey)
}

function sameRecipe(payload: Partial<MachineTemplate>, template: MachineTemplate): boolean {
  return JSON.stringify(payload) === JSON.stringify(templatePayload(draftFrom(template)))
}

// Each save starts new builds: the builds panel is mounted anew (its key).
const savedCount = ref(0)

// A create, or a copy save, answers with another template: the page follows it.
function showSaved(template: MachineTemplate) {
  stored.value = template
  savedCount.value++
  if (template.id && template.id !== templateId.value) {
    templateId.value = template.id
    router.replace(`/machine-templates/${template.id}`)
  }
}

// ---- Test boot ----

const testError = ref('')
const { sessionId: testSessionId, booting, elapsedSeconds: testElapsedSeconds, setup: testSetup, boot, dispose: stopTestSession } =
  useTemplateTestSession(id => store.testBoot(id), store.waitForBoot, id => terminalService.stopSession(id))
onBeforeUnmount(stopTestSession)
// A forgotten test session runs on the author's budget: leaving asks first.
const leaveGuard = useUnsavedChangesGuard(computed(() => !!testSessionId.value))

// A read-only template boots as it is saved; ocf-core says whether this
// author may boot it (can_manage), as for an edit.
const canTestBoot = computed(() => {
  if (loadFailed.value || saving.value) return false
  if (readonlyReason.value) return stored.value?.can_manage === true
  return draftIsComplete(draft.value, distributions.value)
})

async function bootSaved() {
  testError.value = ''
  try {
    await boot(templateId.value)
  } catch (err: any) {
    testError.value = templateErrorMessage(err, 'machineTemplates.testBootError')
  }
}

function testBoot() {
  // Never through save: even an untouched read-only template could differ
  // from its payload (a size the catalog now computes otherwise).
  return readonlyReason.value ? bootSaved() : save(bootSaved)
}
</script>

<style scoped>
/* Its header and its body bring their own margins. */
.labinux-mt-editor {
  gap: 0;
}

.labinux-mt-editor-header h1 {
  margin: var(--spacing-sm) 0 var(--spacing-lg);
  font-size: var(--font-size-2xl);
  color: var(--color-text-primary);
}

.labinux-mt-readonly {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-md);
}

.labinux-mt-readonly-actions {
  display: flex;
  flex-shrink: 0;
  gap: var(--spacing-sm);
}

.labinux-mt-editor-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--spacing-xl);
  align-items: start;
}

@media (max-width: 1100px) {
  .labinux-mt-editor-body {
    grid-template-columns: minmax(0, 1fr);
  }
}

.labinux-mt-progress {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
  margin: 0 0 var(--spacing-lg);
  padding: 0;
  list-style: none;
}

.labinux-mt-progress li {
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--border-radius-full);
  background: var(--color-bg-tertiary);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.labinux-mt-progress li.active {
  background: var(--color-primary);
  color: var(--color-white);
}

.labinux-mt-progress li.done {
  color: var(--color-text-primary);
}

.labinux-mt-fields {
  min-width: 0;
  margin: var(--spacing-md) 0 0;
  padding: 0;
  border: none;
}

.labinux-mt-status {
  min-height: 1.5em;
  margin: var(--spacing-sm) 0 0;
}

.labinux-mt-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-sm);
}

/* Away from Save, on the far left. */
.labinux-mt-delete {
  margin-right: auto;
}
</style>
