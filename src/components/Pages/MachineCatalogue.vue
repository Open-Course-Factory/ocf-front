<!--
  The machines a member can start as a terminal session: their organization's
  templates and the public ones, by category.
-->
<template>
  <div class="labinux-catalogue-page">
    <header class="labinux-catalogue-header">
      <h1>{{ t('machineCatalogue.pageTitle') }}</h1>
      <p class="text-muted">{{ t('machineCatalogue.pageIntro') }}</p>
    </header>

    <div class="labinux-catalogue-filters">
      <div class="form-group">
        <label for="catalogue-search">{{ t('machineCatalogue.search') }}</label>
        <input
          id="catalogue-search"
          v-model="search"
          type="search"
          class="form-control"
          :placeholder="t('machineCatalogue.searchPlaceholder')"
          data-testid="catalogue-search"
        />
      </div>
      <div class="form-group">
        <label for="catalogue-category">{{ t('machineCatalogue.category') }}</label>
        <select id="catalogue-category" v-model="categoryId" class="form-control" data-testid="catalogue-category">
          <option :value="null">{{ t('machineCatalogue.allCategories') }}</option>
          <option v-for="c in categoriesStore.orderedCategories" :key="c.id" :value="c.id">{{ categoryLabel(c, locale) }}</option>
          <option value="">{{ t('machineCatalogue.uncategorised') }}</option>
        </select>
      </div>
    </div>

    <p v-if="loadError" class="text-danger" role="alert">{{ loadError }}</p>

    <EmptyState
      v-if="ready && !loadError && !groups.length"
      icon-class="fas fa-server"
      :title="t('machineCatalogue.emptyTitle')"
      :description="t('machineCatalogue.emptyDescription')"
    />

    <section v-for="group in shownGroups" :key="group.id" class="labinux-template-group" data-testid="catalogue-group">
      <h2>{{ categoryLabel(group, locale) || t('machineCatalogue.uncategorised') }}</h2>
      <div class="labinux-template-grid">
        <article
          v-for="template in group.templates"
          :key="template.id"
          class="entity-card labinux-template-card"
          :data-testid="`catalogue-card-${template.name}`"
        >
          <div class="labinux-template-card-head">
            <i class="fas fa-server" aria-hidden="true"></i>
            <strong>{{ template.title || template.name }}</strong>
          </div>
          <p v-if="template.description" class="labinux-template-card-desc">{{ template.description }}</p>
          <dl class="labinux-catalogue-facts">
            <dt>{{ t('machineCatalogue.distribution') }}</dt>
            <dd>{{ distributionLabel(distributions, distributionOf(template)) || '—' }}</dd>
            <dt>{{ t('machineCatalogue.size') }}</dt>
            <dd>{{ sizeLabel(template) }}</dd>
            <template v-if="featureList(template.required_features).length">
              <dt>{{ t('machineCatalogue.features') }}</dt>
              <dd class="labinux-template-card-badges">
                <span v-for="feature in featureList(template.required_features)" :key="feature" class="badge badge-secondary">{{ featureName(feature) }}</span>
              </dd>
            </template>
          </dl>
          <Button
            variant="primary"
            size="sm"
            icon="fas fa-play"
            class="labinux-catalogue-start"
            :loading="startingId === template.id"
            :disabled="!!startingId || refusal(template) !== ''"
            :data-testid="`catalogue-start-${template.name}`"
            @click="start(template)"
          >
            {{ t('machineCatalogue.start') }}
          </Button>
          <!-- Reserved: the line is always there, so the message never moves the card. -->
          <p class="labinux-catalogue-status" :class="{ 'text-danger': refusal(template) }" role="status">
            {{ startingId === template.id ? t('machineCatalogue.preparing', { clock: formatClock(setupElapsedSeconds * 1000) }) : refusal(template) }}
          </p>
        </article>
      </div>
    </section>

    <!-- The session is up even when its setup failed: the member decides
         whether to open it. A modal, so no card moves under the reader. -->
    <BaseModal
      :visible="!!setupFailure"
      :title="t('machineCatalogue.setupFailedTitle')"
      title-icon="fas fa-triangle-exclamation"
      size="medium"
      :show-default-footer="true"
      :confirm-text="t('machineCatalogue.openAnyway')"
      :cancel-text="t('machineCatalogue.close')"
      @confirm="openSession(setupFailure!.sessionId)"
      @close="setupFailure = null"
    >
      <div v-if="setupFailure" data-testid="catalogue-setup-failed">
        <p>{{ t('machineCatalogue.setupFailed', { code: setupFailure.exitCode }) }}</p>
        <pre v-if="setupFailure.output" class="labinux-catalogue-setup-output">{{ setupFailure.output }}</pre>
      </div>
    </BaseModal>

    <RecordingAcknowledgementModal :visible="!!awaitingAcknowledgement" @acknowledged="onAcknowledged()" />
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import EmptyState from '../Common/EmptyState.vue'
import Button from '../UI/Button.vue'
import BaseModal from '../Modals/BaseModal.vue'
import RecordingAcknowledgementModal from '../Terminal/RecordingAcknowledgementModal.vue'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { useTranslations } from '../../composables/useTranslations'
import { useComposedStartRejection } from '../../composables/useComposedStartRejection'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { formatClock } from '../../utils/formatClock'
import { useMachineTemplateCategoriesStore } from '../../stores/machineTemplateCategories'
import { terminalService } from '../../services/domain/terminal'
import { useOrganizationsStore } from '../../stores/organizations'
import { useUserSettingsStore } from '../../stores/userSettings'
import { featureList } from '../../utils/featureList'
import { catalogueTemplates, categoryLabel, groupByCategory } from '../../utils/machineTemplateCatalogue'
import { distributionLabel } from '../../utils/machineTemplateRules'
import type { MachineTemplate } from '../../types/machineTemplate'
import type { CatalogFeature, Distribution } from '../../types/terminal'
import type { MachineTemplateStartOption } from '../../types/machineTemplate'
import { formatMcpuAsVcpu } from '../../utils/formatters'

const { t, locale } = useTranslations({
  en: {
    machineCatalogue: {
      pageTitle: 'Machine catalogue',
      pageIntro: 'Start a ready-made machine as a terminal session: your organization\'s machines and the platform\'s.',
      search: 'Search',
      searchPlaceholder: 'Name or description',
      category: 'Category',
      allCategories: 'All categories',
      uncategorised: 'Uncategorised',
      distribution: 'Distribution',
      size: 'Size',
      features: 'Features',
      start: 'Start',
      refusal: {
        budget_exhausted: 'Your resource budget is fully used by your current sessions: stop one to start this machine.',
        size_over_plan: 'This machine needs a larger size than your plan allows.',
        no_distribution: 'No server offers this machine\'s distribution.',
        offline: 'The server for this machine is offline. Try again later.',
        server_not_allowed: 'The server for this machine is not available to you.',
        declared_image_unavailable: 'The image this machine is built on is not on any server you can use.',
        min_size: 'This machine\'s distribution needs a larger size than the template asks for.',
        plan_disabled: 'An option this machine needs is not in your plan.',
        not_supported: 'An option this machine needs is not offered on its distribution.',
        size_too_small: 'An option this machine needs requires a larger size.',
        unknown_feature: 'An option this machine needs no longer exists.',
        other: 'This machine cannot start for now.'
      },
      setupFailedTitle: 'The setup script failed',
      setupFailed: 'Exit code {code}: the machine may not be ready. Here is what the script printed.',
      close: 'Close',
      openAnyway: 'Open the session anyway',
      preparing: 'Preparing the machine… ({clock})',
      emptyTitle: 'No machine to start',
      emptyDescription: 'No machine matches. Change the search or the category.',
      loadError: 'The machines could not be loaded.'
    }
  },
  fr: {
    machineCatalogue: {
      pageTitle: 'Catalogue de machines',
      pageIntro: 'Démarrez une machine toute prête en session terminal : les machines de votre organisation et celles de la plateforme.',
      search: 'Rechercher',
      searchPlaceholder: 'Nom ou description',
      category: 'Catégorie',
      allCategories: 'Toutes les catégories',
      uncategorised: 'Sans catégorie',
      distribution: 'Distribution',
      size: 'Taille',
      features: 'Options',
      start: 'Démarrer',
      refusal: {
        budget_exhausted: 'Votre budget de ressources est entièrement utilisé par vos sessions en cours : arrêtez-en une pour démarrer cette machine.',
        size_over_plan: 'Cette machine demande une taille plus grande que ce que permet votre offre.',
        no_distribution: 'Aucun serveur ne propose la distribution de cette machine.',
        offline: 'Le serveur de cette machine est hors ligne. Réessayez plus tard.',
        server_not_allowed: 'Le serveur de cette machine ne vous est pas accessible.',
        declared_image_unavailable: 'L\'image de cette machine n\'est sur aucun serveur auquel vous avez accès.',
        min_size: 'La distribution de cette machine demande une taille plus grande que celle du template.',
        plan_disabled: 'Une option dont cette machine a besoin n\'est pas incluse dans votre offre.',
        not_supported: 'Une option dont cette machine a besoin n\'est pas proposée sur sa distribution.',
        size_too_small: 'Une option dont cette machine a besoin demande une taille plus grande.',
        unknown_feature: 'Une option dont cette machine a besoin n\'existe plus.',
        other: 'Cette machine ne peut pas démarrer pour l\'instant.'
      },
      setupFailedTitle: 'Le script de préparation a échoué',
      setupFailed: 'Code de sortie {code} : la machine n\'est peut-être pas prête. Voici ce que le script a affiché.',
      close: 'Fermer',
      openAnyway: 'Ouvrir la session quand même',
      preparing: 'Préparation de la machine… ({clock})',
      emptyTitle: 'Aucune machine à démarrer',
      emptyDescription: 'Aucune machine ne correspond. Changez la recherche ou la catégorie.',
      loadError: 'Les machines n\'ont pas pu être chargées.'
    }
  }
})

const store = useMachineTemplatesStore()
const categoriesStore = useMachineTemplateCategoriesStore()
const organizationsStore = useOrganizationsStore()
const userSettingsStore = useUserSettingsStore()
const router = useRouter()
const { handleComposedStartRejection } = useComposedStartRejection()

const search = ref('')
// null: every category; '': the uncategorised.
const categoryId = ref<string | null>(null)
const loadError = ref('')
// The templates, categories and distributions have all answered.
const ready = ref(false)
const startingId = ref('')
// How long the starting machine's setup has run, as ocf-core last said.
const setupElapsedSeconds = ref(0)
// Aborted when the page goes: nobody reads the setup any more.
const leaving = new AbortController()
onUnmounted(() => leaving.abort())
// The started session whose setup script failed.
const setupFailure = ref<{ sessionId: string, exitCode: number, output: string } | null>(null)
// The template whose start waits for the recording notice to be read.
const awaitingAcknowledgement = ref<MachineTemplate | null>(null)

const organizationId = computed(() => organizationsStore.currentOrganization?.id || '')
const distributions = ref<Distribution[]>([])
// ocf-core's verdict on each template a start would give, by template id.
const startOptions = ref<Map<string, MachineTemplateStartOption>>(new Map())
const features = ref<CatalogFeature[]>([])
const desktopOn = useFeatureFlags().createReactiveFlag('local_machine_desktop')
const groups = computed(() => groupByCategory(catalogueTemplates(store.entities as MachineTemplate[], {
  organizationId: organizationId.value,
  categoryId: categoryId.value,
  search: search.value,
  desktopOn: desktopOn.value
}), categoriesStore.orderedCategories))

const shownGroups = computed(() => (ready.value ? groups.value : []))

// The size a start resolves, as the session composer names it: its key and
// what it takes from the budget. Without ocf-core's verdict, or for a
// template that resolves on no server, the size the template asks for.
function sizeLabel(template: MachineTemplate): string {
  const option = startOptions.value.get(template.id!)
  if (!option?.size_key) return template.instance_type
  const { cpu_mcpu: mcpu, memory } = option.size
  return `${option.size_key.toUpperCase()} · ${mcpu ? `${formatMcpuAsVcpu(mcpu)} vCPU, ` : ''}${memory}`
}

// Why ocf-core would refuse a start of the template; '' when it would not, or
// when its verdict is unknown (the start then answers for itself).
function refusal(template: MachineTemplate): string {
  const option = startOptions.value.get(template.id!)
  if (!option || option.allowed) return ''
  const known = ['budget_exhausted', 'size_over_plan', 'no_distribution', 'offline', 'server_not_allowed', 'declared_image_unavailable',
    'min_size', 'plan_disabled', 'not_supported', 'size_too_small', 'unknown_feature']
  return t(`machineCatalogue.refusal.${known.includes(option.reason ?? '') ? option.reason : 'other'}`)
}
const featureName = (key: string) => features.value.find(f => f.key === key)?.name || key

const distributionOf = (template: MachineTemplate) => template.compatible_instance_types?.[0]?.instance_type ?? ''

async function start(template: MachineTemplate) {
  if (!userSettingsStore.settings.recording_acknowledged_at) {
    awaitingAcknowledgement.value = template
    return
  }
  startingId.value = template.id!
  setupElapsedSeconds.value = 0
  try {
    const session = await store.startSession(template.id!, { organization_id: organizationId.value || undefined })
    const boot = await store.waitForBoot(template.id!, session.boot_id, leaving.signal, b => { setupElapsedSeconds.value = b.elapsed_seconds })
    if (!boot) return
    // null: no script, or a copy of the template's ready build.
    if (boot.setup_exit_code != null && boot.setup_exit_code !== 0) {
      setupFailure.value = { sessionId: session.session_id, exitCode: boot.setup_exit_code, output: boot.setup_output }
      return
    }
    openSession(session.session_id)
  } catch (err) {
    await handleComposedStartRejection(err, {
      distribution: distributionOf(template) || undefined,
      organizationId: organizationId.value || undefined
    })
  } finally {
    startingId.value = ''
  }
}

function openSession(sessionId: string) {
  router.push({ name: 'TerminalSessionView', params: { sessionId } })
}

function onAcknowledged() {
  const template = awaitingAcknowledgement.value
  awaitingAcknowledgement.value = null
  if (template) start(template)
}

// Nothing shows until all three answer, so groups never reorder and labels
// never change under the reader. A missing category list leaves the groups
// in alphabetical order, a missing distribution list shows image names: not
// worth an error.
Promise.allSettled([
  store.loadTemplates().catch(() => {
    loadError.value = t('machineCatalogue.loadError')
  }),
  categoriesStore.loadCategories(),
  terminalService.getDistributions().then(list => { distributions.value = list }),
  store.loadStartOptions(organizationId.value || undefined).then(list => {
    startOptions.value = new Map(list.map(option => [option.template_id, option]))
  }),
  terminalService.getCatalogFeatures().then(list => { features.value = list })
]).then(() => { ready.value = true })
</script>

<style scoped>
.labinux-catalogue-page {
  padding: var(--spacing-lg);
}

.labinux-catalogue-header h1 {
  margin: 0 0 var(--spacing-xs);
  font-size: var(--font-size-2xl);
  color: var(--color-text-primary);
}

.labinux-catalogue-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-md);
}

.labinux-catalogue-filters .form-group {
  min-width: 14rem;
}

.labinux-catalogue-facts {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--spacing-xs) var(--spacing-sm);
  margin: 0;
  font-size: var(--font-size-sm);
}

.labinux-catalogue-facts dt {
  color: var(--color-text-muted);
  font-weight: var(--font-weight-normal);
}

.labinux-catalogue-facts dd {
  margin: 0;
  color: var(--color-text-primary);
}

.labinux-catalogue-start {
  align-self: flex-start;
  margin-top: auto;
}

.labinux-catalogue-setup-output {
  max-height: 10rem;
  overflow: auto;
  margin: 0 0 var(--spacing-sm);
  padding: var(--spacing-sm);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  font-size: var(--font-size-xs);
  white-space: pre-wrap;
}

.labinux-catalogue-status {
  /* Two lines, the message's length. */
  min-height: calc(2em * var(--line-height-normal));
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
