<!--
  "My machines": what the member has running or paused, then one place to start
  any machine, a blank system or a ready-made template, with its settings
  beside. On a small screen the three parts are three views, one at a time.
-->
<template>
  <PageFrame ref="page" class="labinux-my-machines" :data-view="view">
    <PageHeader :title="t('myMachines.title')" :promise="t('myMachines.promise')" :accent="t('myMachines.promiseAccent')">
      <!-- Reserved: the line is always there, so the answer moves nothing.
           Empty on a free plan that can start nothing here. -->
      <p class="labinux-my-machines-left">{{ budgetMeansSomething ? starter?.remainingResourcesLabel : '' }}</p>
    </PageHeader>

    <SegmentedControl
      class="labinux-my-machines-views"
      :model-value="view === 'running' ? 'running' : 'start'"
      :options="viewOptions"
      :label="t('myMachines.views')"
      @update:model-value="view = $event as View"
    />

    <RunningMachines
      ref="running"
      class="labinux-my-machines-running"
      :starting="starting"
      :preparing="preparing"
      :distributions="distributions"
      @changed="refreshBudget"
    />

    <section class="labinux-my-machines-start" :aria-label="t('myMachines.startTitle')">
      <h2 class="labinux-section-title">{{ t('myMachines.startTitle') }}</h2>
      <p v-if="freeAccount" class="labinux-my-machines-free" data-testid="free-plan-note">
        {{ t('myMachines.freeNote') }}
        <router-link :to="{ name: 'Welcome' }">{{ t('myMachines.freeNoteLabs') }}</router-link>
      </p>
      <div class="labinux-my-machines-columns">
        <div class="labinux-my-machines-choice">
          <template v-if="templatesOn">
            <div class="labinux-my-machines-filters">
              <input v-model="search" type="search" class="form-control" :aria-label="t('myMachines.search')" :placeholder="t('myMachines.search')" />
              <select v-model="type" class="form-control labinux-my-machines-type-select" :aria-label="t('myMachines.type')">
                <option v-for="option in types" :key="option.value" :value="option.value">{{ option.label }}</option>
              </select>
            </div>
            <FilterChips v-model="type" class="labinux-my-machines-types" :options="types" :label="t('myMachines.type')" show-label />
          </template>

          <p v-if="loadError" class="text-danger" role="alert">{{ loadError }}</p>

          <div v-if="!ready" class="labinux-my-machines-tiles" aria-busy="true">
            <!-- Empty tiles: the same size as the machines that replace them. -->
            <MachineTile v-for="i in 4" :key="i" title="" :selected="false" class="labinux-my-machines-skeleton" disabled tabindex="-1" aria-hidden="true" />
          </div>
          <template v-else>
            <!-- What can start first: on a free plan, the blank systems outside its
                 trial come last, after the ready-made machines. -->
            <template v-for="group in groupOrder" :key="group.id">
              <div v-if="group.part === 'systems' && group.systems.length" class="labinux-my-machines-group" :data-testid="group.id">
                <div class="labinux-my-machines-group-head">
                  <h3>{{ group.title }}</h3>
                  <router-link v-if="group.locked" :to="plansFor('servers')">{{ t('myMachines.seePlans') }}</router-link>
                </div>
                <p v-if="group.locked" class="labinux-my-machines-group-reason">
                  <Lock :size="14" aria-hidden="true" />
                  {{ reasonText('needs_paid_plan') }}
                </p>
                <div class="labinux-my-machines-tiles">
                  <MachineTile
                    v-for="system in group.systems"
                    :key="system.name"
                    :title="system.name"
                    :description="systemLine(system)"
                    compact
                    :refusal="group.locked ? t('myMachines.needsServers') : ''"
                    :brand="distributionIcon(system)"
                    :color="distributionColor(system)"
                    :selected="!template && starter?.selectedDistribution?.name === system.name"
                    :data-testid="`machine-tile-${system.name}`"
                    @click="pickSystem(system)"
                  />
                </div>
              </div>
              <template v-if="group.part === 'templates'">
                <div v-if="startableTemplates.length" class="labinux-my-machines-group" data-testid="ready-machines">
                  <h3>{{ t('myMachines.templates') }}</h3>
                  <div class="labinux-my-machines-tiles">
                    <MachineTile
                      v-for="item in startableTemplates"
                      :key="item.id"
                      :title="item.title || item.name"
                      :description="item.description"
                      :facts="factsOf(item)"
                      :icon="templateKindIcon(item.kind)"
                      :selected="template?.id === item.id"
                      :available="startOptions.get(item.id!)?.allowed"
                      :data-testid="`machine-tile-${item.name}`"
                      @click="pickTemplate(item)"
                    />
                  </div>
                </div>
                <div v-if="lockedTemplates.length" class="labinux-my-machines-group" data-testid="locked-machines">
                  <div class="labinux-my-machines-group-head">
                    <h3>{{ t('myMachines.locked') }}</h3>
                    <router-link v-if="offerPlans" :to="plansFor('servers')">{{ t('myMachines.seePlans') }}</router-link>
                  </div>
                  <div class="labinux-my-machines-tiles">
                    <MachineTile
                      v-for="item in lockedTemplates"
                      :key="item.id"
                      :title="item.title || item.name"
                      :description="item.description"
                      :facts="factsOf(item)"
                      :icon="templateKindIcon(item.kind)"
                      :selected="template?.id === item.id"
                      :refusal="tileRefusalOf(item)"
                      :data-testid="`machine-tile-${item.name}`"
                      @click="pickTemplate(item)"
                    />
                  </div>
                </div>
              </template>
            </template>
            <EmptyState
              v-if="!shownSystems.length && !shownTemplates.length"
              :icon="Server"
              :title="t('myMachines.emptyTitle')"
              :description="distributions.length ? t('myMachines.emptyFilter') : t('myMachines.emptyServer')"
              :action-text="distributions.length ? '' : t('myMachines.retry')"
              @action="starter?.reloadDistributions()"
            />
          </template>
        </div>

        <aside class="labinux-my-machines-settings" :aria-label="t('myMachines.settings')">
          <!-- Kept mounted: it holds the systems and the budget the page shows. -->
          <TerminalStarter
            v-show="!template"
            ref="starter"
            :busy="!!starting"
            @starting="onStarting"
            @session-started="open"
            @start-failed="starting = null"
            @back="view = 'start'"
          />
          <TemplateSettings
            v-if="template"
            :template="template"
            :system="systemOf(template)"
            :size="sizeLabel(template)"
            :features="featureList(template.required_features).map(featureName)"
            :remaining="starter?.remainingOf(sizeKeyOf(template))"
            :refusal="refusalOf(template)"
            :starting="startingTemplateId === template.id"
            :busy="!!starting"
            @start="startChosenTemplate"
            @back="view = 'start'"
          />
        </aside>
      </div>
    </section>

    <!-- The machine is up even when its setup failed: the member decides
         whether to open it. -->
    <BaseModal
      :visible="!!setupFailure"
      :title="t('myMachines.setupFailedTitle')"
      :title-icon="TriangleAlert"
      size="medium"
      :show-default-footer="true"
      :confirm-text="t('myMachines.openAnyway')"
      :cancel-text="t('myMachines.close')"
      @confirm="open(setupFailure!.sessionId)"
      @close="setupFailure = null"
    >
      <div v-if="setupFailure" data-testid="setup-failed">
        <p>{{ t('myMachines.setupFailed', { code: setupFailure.exitCode }) }}</p>
        <pre v-if="setupFailure.output" class="labinux-my-machines-setup-output">{{ setupFailure.output }}</pre>
      </div>
    </BaseModal>

    <RecordingAcknowledgementModal :visible="nameAwaitingNotice !== null" @acknowledged="onNoticeRead" />
  </PageFrame>
</template>

<script setup lang="ts">
import { Lock, Server, TriangleAlert } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PageFrame from '../Common/PageFrame.vue'
import EmptyState from '../Common/EmptyState.vue'
import FilterChips from '../Common/FilterChips.vue'
import PageHeader from '../Common/PageHeader.vue'
import BaseModal from '../Modals/BaseModal.vue'
import MachineTile from '../Terminal/MachineTile.vue'
import RecordingAcknowledgementModal from '../Terminal/RecordingAcknowledgementModal.vue'
import RunningMachines from '../Terminal/RunningMachines.vue'
import TemplateSettings from '../Terminal/TemplateSettings.vue'
import TerminalStarter from '../Terminal/TerminalStarter.vue'
import SegmentedControl from '../UI/SegmentedControl.vue'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { liftedByPlan, useSessionOptionReason } from '../../composables/useSessionOptionReason'
import { useTemplateStart } from '../../composables/useTemplateStart'
import { plansFor } from '../../router/accountRoutes'
import { useTranslations } from '../../composables/useTranslations'
import { terminalService } from '../../services/domain/terminal'
import { useMachineTemplateCategoriesStore } from '../../stores/machineTemplateCategories'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { useOrganizationsStore } from '../../stores/organizations'
import { useSubscriptionsStore } from '../../stores/subscriptions'
import { useTerminalBackendsStore } from '../../stores/terminalBackends'
import { useUserSettingsStore } from '../../stores/userSettings'
import type { MachineTemplate, MachineTemplateStartOption } from '../../types/machineTemplate'
import type { CatalogFeature, Distribution, StartingMachine } from '../../types/terminal'
import { distributionColor, distributionIcon } from '../../utils/distributionBrand'
import { featureList } from '../../utils/featureList'
import { formatMcpuAsVcpu } from '../../utils/formatters'
import { isAssignedSubscription, isBrowserOnlyPlan, isTrialDistribution } from '../../utils/subscriptionHelpers'
import { catalogueTemplates, categoryFilters, categoryLabel, groupByCategory } from '../../utils/machineTemplateCatalogue'
import { distributionLabel, templateKindIcon } from '../../utils/machineTemplateRules'

const { t, te, locale } = useTranslations({
  en: {
    myMachines: {
      title: 'My machines',
      promise: 'Your Linux machines,',
      promiseAccent: 'running and ready to start.',
      views: 'What to show',
      viewStart: 'Start',
      viewRunning: 'Running ({n})',
      startTitle: 'Start a machine',
      search: 'Search for a machine',
      type: 'Type of machine',
      all: 'All',
      systems: 'Blank systems',
      templates: 'Ready-made machines',
      locked: 'Not available to you',
      lockedSystems: 'Blank systems not available to you',
      seePlans: 'See the plans',
      uncategorised: 'Uncategorised',
      dedicated: 'Dedicated to this server',
      settings: 'Settings of the chosen machine',
      retry: 'Retry',
      // Two lines of a tile at most: the reader sees all of it.
      refusal: {
        budget_exhausted: 'Stop a machine to free your budget.',
        size_over_plan: 'Your plan does not include this machine\'s size.',
        no_distribution: 'No server offers this machine\'s system.',
        offline: 'Its server is offline. Try again later.',
        server_not_allowed: 'Its server is not open to you.',
        declared_image_unavailable: 'None of your servers has this machine\'s image.',
        min_size: 'Its system needs a larger size.',
        plan_disabled: 'Your plan does not include one of its options.',
        not_supported: 'Its system does not offer one of its options.',
        size_too_small: 'One of its options needs a larger size.',
        unknown_feature: 'One of its options no longer exists.'
      },
      needsServers: 'This machine needs our servers.',
      freeNote: 'With the free plan, your labs run in your browser, and you can start the machines marked Available. The others need a paid plan.',
      freeNoteLabs: 'See the labs',
      setupFailedTitle: 'The setup script failed',
      setupFailed: 'Exit code {code}: the machine may not be ready. Here is what the script printed.',
      close: 'Close',
      openAnyway: 'Open the machine anyway',
      emptyTitle: 'No machine to start',
      emptyFilter: 'No machine matches. Change the search or the type.',
      emptyServer: 'No system is available right now.',
      loadError: 'The ready-made machines could not be loaded.'
    }
  },
  fr: {
    myMachines: {
      title: 'Mes machines',
      promise: 'Vos machines Linux,',
      promiseAccent: 'en cours et à démarrer.',
      views: 'Affichage',
      viewStart: 'Démarrer',
      viewRunning: 'En cours ({n})',
      startTitle: 'Démarrer une machine',
      search: 'Rechercher une machine',
      type: 'Type de machine',
      all: 'Tous',
      systems: 'Systèmes vierges',
      templates: 'Machines prêtes à l\'emploi',
      locked: 'Indisponibles pour vous',
      lockedSystems: 'Systèmes vierges indisponibles pour vous',
      seePlans: 'Voir les offres',
      uncategorised: 'Sans catégorie',
      dedicated: 'Dédié à ce serveur',
      settings: 'Réglages de la machine choisie',
      retry: 'Réessayer',
      refusal: {
        budget_exhausted: 'Arrêtez une machine pour libérer votre budget.',
        size_over_plan: 'Votre offre ne comprend pas la taille de cette machine.',
        no_distribution: 'Aucun serveur ne propose le système de cette machine.',
        offline: 'Son serveur est hors ligne. Réessayez plus tard.',
        server_not_allowed: 'Son serveur ne vous est pas ouvert.',
        declared_image_unavailable: 'Aucun de vos serveurs n\'a l\'image de cette machine.',
        min_size: 'Son système demande une taille plus grande.',
        plan_disabled: 'Votre offre ne comprend pas une de ses options.',
        not_supported: 'Son système ne propose pas une de ses options.',
        size_too_small: 'Une de ses options demande une taille plus grande.',
        unknown_feature: 'Une de ses options n\'existe plus.'
      },
      needsServers: 'Cette machine a besoin de nos serveurs.',
      freeNote: 'Avec l\'offre gratuite, vos labs tournent dans votre navigateur, et vous pouvez démarrer les machines marquées Disponible. Les autres demandent une offre payante.',
      freeNoteLabs: 'Voir les labs',
      setupFailedTitle: 'Le script de préparation a échoué',
      setupFailed: 'Code de sortie {code}\u00A0: la machine n\'est peut-être pas prête. Voici ce que le script a affiché.',
      close: 'Fermer',
      openAnyway: 'Ouvrir la machine quand même',
      emptyTitle: 'Aucune machine à démarrer',
      emptyFilter: 'Aucune machine ne correspond. Changez la recherche ou le type.',
      emptyServer: 'Aucun système n\'est disponible pour le moment.',
      loadError: 'Les machines prêtes à l\'emploi n\'ont pas pu être chargées.'
    }
  }
})

const router = useRouter()
const { reasonText } = useSessionOptionReason()
const templatesStore = useMachineTemplatesStore()
const categoriesStore = useMachineTemplateCategoriesStore()
const organizationsStore = useOrganizationsStore()
const userSettingsStore = useUserSettingsStore()
const subscriptionsStore = useSubscriptionsStore()
const backendsStore = useTerminalBackendsStore()
const { createReactiveFlag } = useFeatureFlags()
const templatesOn = createReactiveFlag('machine_templates')
const desktopOn = createReactiveFlag('local_machine_desktop')
const organizationId = computed(() => organizationsStore.currentOrganization?.id || '')

const starter = ref<InstanceType<typeof TerminalStarter>>()
const running = ref<InstanceType<typeof RunningMachines>>()

// Where the settings no longer fit beside the list: the stylesheet's own limit.
const SMALL_SCREEN = '(max-width: 1100px)'
// The part a small screen shows; a large one shows them all.
type View = 'start' | 'settings' | 'running'
const view = ref<View>('start')
const page = ref<InstanceType<typeof PageFrame>>()
// A part opens at its top, wherever the reader had scrolled the one before.
watch(view, () => { if (window.matchMedia?.(SMALL_SCREEN).matches) page.value?.$el.scrollIntoView() }, { flush: 'post' })
const viewOptions = computed(() => [
  { value: 'start', label: t('myMachines.viewStart'), text: t('myMachines.viewStart') },
  { value: 'running', label: t('myMachines.viewRunning', { n: running.value?.count ?? 0 }), text: t('myMachines.viewRunning', { n: running.value?.count ?? 0 }) }
])

// --- What can be started ---

const ALL = 'all'
const SYSTEMS = 'systems'
const search = ref('')
// ALL, SYSTEMS, or a template category's id ('' for the templates without one).
const type = ref(ALL)

const distributions = computed<Distribution[]>(() => starter.value?.distributions ?? [])
// Every distribution, whatever server is chosen: a template may run elsewhere.
const allDistributions = ref<Distribution[]>([])
const features = ref<CatalogFeature[]>([])
// ocf-core's verdict on each template a start would give, by template id.
const startOptions = ref<Map<string, MachineTemplateStartOption>>(new Map())
const templatesReady = ref(false)
const loadError = ref('')
// Nothing shows until everything has answered, so no tile moves under the reader.
const ready = computed(() => !starter.value?.loadingDistributions && (templatesReady.value || !templatesOn.value))

const templateGroups = (searched: string) => templatesOn.value && templatesReady.value
  ? groupByCategory(catalogueTemplates(templatesStore.entities as MachineTemplate[], {
      organizationId: organizationId.value, search: searched, desktopOn: desktopOn.value
    }), categoriesStore.orderedCategories)
  : []

const foundSystems = computed(() => {
  const searched = search.value.trim().toLowerCase()
  return distributions.value.filter(d => `${d.name} ${d.description}`.toLowerCase().includes(searched))
})
const foundGroups = computed(() => templateGroups(search.value))

// Every type that holds a machine, whatever the search: the buttons never move.
const types = computed(() => {
  const categories = categoryFilters(templateGroups(''), foundGroups.value, locale.value, t('myMachines.uncategorised'))
  const inTemplates = categories.reduce((sum, category) => sum + category.count, 0)
  return [
    { value: ALL, label: t('myMachines.all'), count: foundSystems.value.length + inTemplates },
    { value: SYSTEMS, label: t('myMachines.systems'), count: foundSystems.value.length },
    ...categories
  ]
})

const shownSystems = computed(() => [ALL, SYSTEMS].includes(type.value) ? foundSystems.value : [])
const shownTemplates = computed(() => foundGroups.value
  .filter(group => type.value === ALL || group.id === type.value)
  .flatMap(group => group.templates))
// What the member can start first, what ocf-core would refuse after: never mixed.
const startableTemplates = computed(() => shownTemplates.value.filter(item => !refusalOf(item)))
const lockedTemplates = computed(() => shownTemplates.value.filter(item => refusalOf(item)))

// The free plan starts no blank system on our servers (ocf-core refuses them
// with needs_paid_plan): every one is locked, without asking for each. Its
// ready-made machines follow ocf-core's verdict, which lets a server trial through.
const freeAccount = computed(() => isBrowserOnlyPlan(subscriptionsStore.currentSubscription) && !isAssignedSubscription(subscriptionsStore.currentSubscription))
// On a free plan the budget counts only when some ready-made machine can start.
const budgetMeansSomething = computed(() => !freeAccount.value || [...startOptions.value.values()].some(option => option.allowed))

// A free plan starts the blank systems of its trial only (ocf-core refuses the
// others with needs_paid_plan): those first, the others locked and last.
const groupOrder = computed(() => {
  const systems = (id: string, title: string, list: Distribution[], locked: boolean) => ({ part: 'systems', id, title, systems: list, locked })
  const templates = { part: 'templates', id: 'templates', title: '', systems: [] as Distribution[], locked: false }
  if (!freeAccount.value) return [systems('blank-systems', t('myMachines.systems'), shownSystems.value, false), templates]
  const plan = subscriptionsStore.currentSubscription?.subscription_plan
  const inTrial = (system: Distribution) => isTrialDistribution(plan, system.name)
  return [
    systems('blank-systems', t('myMachines.systems'), shownSystems.value.filter(inTrial), false),
    templates,
    systems('locked-systems', t('myMachines.lockedSystems'), shownSystems.value.filter(system => !inTrial(system)), true)
  ]
})

// A plan someone else provides is not the member's to change: no plans for them.
const offerPlans = computed(() => !isAssignedSubscription(subscriptionsStore.currentSubscription) &&
  lockedTemplates.value.some(item => liftedByPlan(startOptions.value.get(item.id!)?.reason)))

// A system's one line: its description, led by its server when only that one offers it.
const systemLine = (system: Distribution) => [
  !system.is_global && backendsStore.hasMultipleBackends && t('myMachines.dedicated'),
  system.description
].filter(Boolean).join(' · ')
const systemOf = (item: MachineTemplate) => distributionLabel(allDistributions.value, item.compatible_instance_types?.[0]?.instance_type)
const featureName = (key: string) => features.value.find(f => f.key === key)?.name || key

// The size a start resolves; the one the template asks for when ocf-core gave
// no verdict, or when the template resolves on no server.
const sizeKeyOf = (item: MachineTemplate) => startOptions.value.get(item.id!)?.size_key || item.instance_type

function sizeLabel(item: MachineTemplate): string {
  const key = sizeKeyOf(item).toUpperCase()
  const option = startOptions.value.get(item.id!)
  if (!option?.size_key) return key
  const { cpu_mcpu: mcpu, memory } = option.size
  return `${key} · ${mcpu ? `${formatMcpuAsVcpu(mcpu)} vCPU, ` : ''}${memory}`
}

// Size first: a line too long for the tile loses its end, the category.
function factsOf(item: MachineTemplate): string {
  const category = item.category && categoryLabel(item.category, locale.value)
  return [sizeKeyOf(item).toUpperCase(), systemOf(item), category].filter(Boolean).join(' · ')
}

// Why ocf-core would refuse a start of the template; '' when it would not, or
// when its verdict is unknown (the start then answers for itself). A reason
// this page has no words of its own for is the session options' (needs_paid_plan).
function refusalOf(item: MachineTemplate): string {
  const option = startOptions.value.get(item.id!)
  if (!option || option.allowed) return ''
  const key = `myMachines.refusal.${option.reason}`
  return te(key) ? t(key) : reasonText(option.reason)
}

// The same on a tile, where the free plan's sentence keeps its second half:
// the line above the list says the first.
function tileRefusalOf(item: MachineTemplate): string {
  return startOptions.value.get(item.id!)?.reason === 'needs_paid_plan' ? t('myMachines.needsServers') : refusalOf(item)
}

// --- The machine chosen ---

const templateId = ref('')
// None: the chosen machine is the blank system of the settings panel.
const template = computed(() => templateGroups('').flatMap(group => group.templates).find(item => item.id === templateId.value))

function pickSystem(system: Distribution) {
  templateId.value = ''
  view.value = 'settings'
  if (starter.value?.selectedDistribution?.name !== system.name) starter.value?.selectDistribution(system)
}

function pickTemplate(item: MachineTemplate) {
  templateId.value = item.id!
  view.value = 'settings'
}

// A free plan opens on a ready-made machine it can start, not on a locked blank
// system. Once: the member's own choice then stands.
let preselected = false
watch([freeAccount, startableTemplates], ([free, startable]) => {
  if (preselected || !free || templateId.value || !startable.length) return
  preselected = true
  templateId.value = startable[0].id!
})

// --- Starting it ---

function open(sessionId: string) {
  router.push({ name: 'TerminalSessionView', params: { sessionId } })
}

// A member may start a second machine while the first is prepared: only the
// last one opens by itself.
let lastStarted = ''
const { preparing, setupFailure, startTemplate } = useTemplateStart(sessionId => {
  if (sessionId === lastStarted) open(sessionId)
})
const starting = ref<StartingMachine | null>(null)
const startingTemplateId = ref('')
// The name of the machine whose start waits for the recording notice to be read.
const nameAwaitingNotice = ref<string | null>(null)

function onStarting(machine: StartingMachine) {
  starting.value = machine
  view.value = 'running'
}

async function startChosenTemplate(name: string) {
  const chosen = template.value
  if (!chosen) return
  if (!userSettingsStore.settings.recording_acknowledged_at) {
    nameAwaitingNotice.value = name
    return
  }
  startingTemplateId.value = chosen.id!
  onStarting({ name: name || chosen.title || chosen.name, system: systemOf(chosen), size: sizeKeyOf(chosen) })
  const sessionId = await startTemplate(chosen, name, organizationId.value || undefined)
  if (sessionId) {
    lastStarted = sessionId
    // The row in preparation goes once the list holds the machine itself.
    await running.value?.reload()
    refreshBudget()
  }
  starting.value = null
  startingTemplateId.value = ''
}

function onNoticeRead() {
  const name = nameAwaitingNotice.value ?? ''
  nameAwaitingNotice.value = null
  startChosenTemplate(name)
}

async function loadStartOptions() {
  const list = await templatesStore.loadStartOptions(organizationId.value || undefined)
  startOptions.value = new Map(list.map(option => [option.template_id, option]))
}

function refreshBudget() {
  starter.value?.refreshBudget()
  if (templatesOn.value) loadStartOptions().catch(() => undefined)
}

// A missing category list leaves the templates in alphabetical order, a missing
// distribution or feature list shows their keys: not worth an error.
async function loadTemplates() {
  await Promise.allSettled([
    templatesStore.loadTemplates().catch(() => { loadError.value = t('myMachines.loadError') }),
    categoriesStore.loadCategories(),
    loadStartOptions(),
    terminalService.getDistributions().then(list => { allDistributions.value = list }),
    terminalService.getCatalogFeatures().then(list => { features.value = list })
  ])
  templatesReady.value = true
}

// The switches may answer after the page shows.
watch(templatesOn, on => { if (on && !templatesReady.value) loadTemplates() }, { immediate: true })
// Another organization has another budget, and other types of machines.
watch(organizationId, () => {
  type.value = ALL
  if (templatesOn.value) loadStartOptions().catch(() => undefined)
})
</script>

<style scoped>
.labinux-my-machines {
  gap: 28px;
}

.labinux-my-machines-left {
  min-height: calc(1em * var(--line-height-normal));
  margin: 0;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.labinux-my-machines-views {
  display: none;
}

.labinux-my-machines-start > h2 {
  margin: 0 0 14px;
}

.labinux-my-machines-columns {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--spacing-lg);
}

.labinux-my-machines-choice {
  flex: 2 1 440px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.labinux-my-machines-settings {
  flex: 1 1 320px;
  min-width: 0;
  box-sizing: border-box;
  padding: 20px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
}

.labinux-my-machines-filters .form-control {
  min-height: 44px;
  max-width: none;
}

.labinux-my-machines-filters .labinux-my-machines-type-select {
  display: none;
}

.labinux-my-machines-group h3 {
  margin: 0;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
}

.labinux-my-machines-free {
  margin: 0 0 14px;
  padding: 10px 14px;
  border-left: 3px solid var(--color-primary);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-secondary);
  font-size: var(--font-size-control);
  color: var(--color-text-primary);
}

.labinux-my-machines-group-reason {
  margin: 0;
  font-size: var(--font-size-control);
  color: var(--color-text-primary);
}

.labinux-my-machines-group-reason svg {
  vertical-align: -2px;
  color: var(--color-text-muted);
}

.labinux-my-machines-group-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--spacing-sm);
  font-size: var(--font-size-control);
}

.labinux-my-machines-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.labinux-my-machines-tiles {
  display: grid;
  /* One width for systems and templates alike, wide enough for a name such
     as "Ubuntu 24.04 LTS" or "Serveur Debian · S" on one line. */
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 10px;
}

.labinux-my-machines-skeleton {
  border-color: transparent;
  background: var(--color-bg-tertiary);
  cursor: default;
}

.labinux-my-machines-setup-output {
  max-height: 10rem;
  overflow: auto;
  margin: 0 0 var(--spacing-sm);
  padding: var(--spacing-sm);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  font-size: var(--font-size-xs);
  white-space: pre-wrap;
}

/* SMALL_SCREEN. It shows one part at a time: the list, the settings of the
   machine tapped, or the running machines. */
@media (max-width: 1100px) {
  .labinux-my-machines {
    gap: 12px;
  }

  .labinux-my-machines-views {
    display: flex;
  }

  .labinux-my-machines-views :deep(.ocf-segmented-option) {
    flex: 1;
    height: 44px;
  }

  .labinux-my-machines[data-view="start"] .labinux-my-machines-running,
  .labinux-my-machines[data-view="start"] .labinux-my-machines-settings,
  .labinux-my-machines[data-view="running"] .labinux-my-machines-start,
  .labinux-my-machines[data-view="settings"] > :not(.labinux-my-machines-start),
  .labinux-my-machines[data-view="settings"] .labinux-my-machines-choice,
  .labinux-my-machines-start > h2,
  .labinux-my-machines-filters + .labinux-my-machines-types {
    display: none;
  }

  .labinux-my-machines-filters {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--spacing-sm);
  }

  .labinux-my-machines-filters .labinux-my-machines-type-select {
    display: block;
  }

  .labinux-my-machines-choice {
    flex-basis: 100%;
    gap: 12px;
  }

  .labinux-my-machines-group {
    gap: 0;
    overflow: hidden;
    background: var(--color-bg-primary);
    border: var(--border-width-thin) solid var(--color-border-light);
    border-radius: var(--border-radius-lg);
  }

  .labinux-my-machines-group > h3,
  .labinux-my-machines-group-head {
    padding: 10px 14px;
  }

  .labinux-my-machines-group-head h3 {
    padding: 0;
  }

  .labinux-my-machines-group-reason {
    padding: 0 14px 10px;
  }

  .labinux-my-machines-group .labinux-my-machines-tiles {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }

  .labinux-my-machines-settings {
    flex-basis: 100%;
    padding: 0;
    background: none;
    border: 0;
  }
}
</style>
