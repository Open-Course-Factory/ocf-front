<!--
  The lab editor laid out as a run of the lab: its equipment on the left (the
  list, or the drawing), one window tab per machine in the centre with that
  machine's setup where a run has its terminal, and the steps on the right,
  from the page's slot. Read only when the author may not edit the lab, or when
  ocf-core allows one machine per lab.
-->
<template>
  <div class="labinux-lab-editor" :class="{ 'is-map-folded': mapFolded }" data-testid="lab-editor-workspace">
    <LabMapPanel v-model:folded="mapFolded">
      <template #list>
        <LabEquipmentList :machines="equipmentMachines" :switches="equipmentSwitches" :active-key="openedId">
          <!-- As a run's panel has its actions: short, each named in full for a screen reader. -->
          <template v-if="!readonly" #actions>
            <button type="button" class="btn btn-sm btn-primary" :disabled="!slots || !ready" :title="t('labNetwork.addMachines')" :aria-label="t('labNetwork.addMachines')" data-testid="lab-add-machines" @click="adding = true">
              <Plus :size="16" aria-hidden="true" /> {{ t('labNetwork.add') }}
            </button>
            <button type="button" class="btn btn-sm btn-outline-primary" :disabled="network.switches.value.length >= MAX_SWITCHES" :title="t('labNetwork.addSwitch')" :aria-label="t('labNetwork.addSwitch')" data-testid="lab-add-switch" @click="addSwitch('lab')">
              <Network :size="16" aria-hidden="true" />
            </button>
            <button v-if="!hasInternet" type="button" class="btn btn-sm btn-outline-primary" :disabled="network.switches.value.length >= MAX_SWITCHES" :title="t('labNetwork.addInternet')" :aria-label="t('labNetwork.addInternet')" data-testid="lab-add-internet" @click="addSwitch('internet')">
              <Globe :size="16" aria-hidden="true" />
            </button>
          </template>
          <template #machine="{ machine }">
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary"
              :aria-pressed="machine.key === openedId"
              :title="t('labEquipment.editMachine', { name: machine.name })"
              :aria-label="t('labEquipment.editMachine', { name: machine.name })"
              :data-testid="`lab-equipment-edit-${machine.name}`"
              @click="openMachine(machine.key)"
            >
              <SlidersHorizontal :size="16" aria-hidden="true" />
            </button>
          </template>
          <template #switch="{ switch: sw }">
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary"
              :title="t('labEquipment.editMachine', { name: sw.name })"
              :aria-label="t('labEquipment.editMachine', { name: sw.name })"
              @click="selection = { type: 'switch', id: sw.key }"
            >
              <SlidersHorizontal :size="16" aria-hidden="true" />
            </button>
          </template>
        </LabEquipmentList>
      </template>
      <template #drawing>
        <LabNetworkCanvas
          :nodes="nodes"
          :edges="edges"
          :readonly="readonly"
          :active-node="activeNode"
          :picked-cable="selectedCable?.id"
          @cable="(machineId, port, switchId) => network.addCable(machineId, port, switchId)"
          @plug="plugCable"
          @move="(type, id, at) => network.moveNode(type, id, at)"
          @select="select"
        />
      </template>
      <template #footer>
        <p class="form-text labinux-lab-editor-rewiring" data-testid="lab-network-rewiring">
          <Plug :size="16" aria-hidden="true" />
          {{ allowRewiring ? t('labNetwork.rewiringOn') : t('labNetwork.rewiringOff') }}
        </p>
      </template>
    </LabMapPanel>

    <!-- Where a run has its terminals: one window tab per machine, its setup under it. -->
    <section class="labinux-lab-editor-machines">
      <TabStrip variant="window" class="labinux-lab-editor-bar" :model-value="selection?.type === 'switch' ? '' : tabKey(openedId)" :tabs="tabs" :aria-label="t('labRun.terminals')" @update:model-value="key => openMachine(idOf(key))" />
      <div :id="`panel-${tabKey(openedId)}`" role="tabpanel" class="labinux-lab-editor-setup">
        <LabPartPanel
          v-if="selectedSwitch"
          kind="switch"
          :part="selectedSwitch"
          :cables="cablesOf('switch', selectedSwitch.id)"
          :readonly="readonly"
          @select-cable="id => selection = { type: 'cable', id }"
          @rename="name => network.updateSwitch(selectedSwitch!.id, { name })"
          @delete="confirmDelete({ kind: 'switch', name: selectedSwitch!.name, cables: cablesOf('switch', selectedSwitch!.id) }, () => network.deleteSwitch(selectedSwitch!.id))"
          @close="selection = null"
       >
          <LabAddCable v-if="!readonly" :ports="freePortsOf(network.machines.value)" :switches="[selectedSwitch]" @add="(machineId, port, switchId) => network.addCable(machineId, port, switchId)" />
        </LabPartPanel>
        <LabCablePanel
          v-else-if="selectedCable"
          :cable="selectedCable"
          :machine-name="nameOfMachine(selectedCable.machine_id)"
          :switch-name="nameOfSwitch(selectedCable.switch_id)"
          :readonly="readonly"
          :facing="facingSides(selectedCable)"
          @sides="sides => network.plugCable(selectedCable!.id, sides)"
          @save="settings => network.updateCable(selectedCable!.id, settings)"
          @delete="confirmDelete({ kind: 'cable', name: cableName(selectedCable!) }, () => network.deleteCable(selectedCable!.id))"
          @close="selection = null"
        />
        <LabPartPanel
          v-else-if="openedMachine"
          kind="machine"
          :part="openedMachine"
          :template="templatesById[openedMachine.machine_template_id]"
          :templates="templatesFor(openedMachine.machine_template_id)"
          :cables="cablesOf('machine', openedMachine.id)"
          :machine="machine"
          :readonly="readonly"
          :closable="false"
          @select-cable="id => selection = { type: 'cable', id }"
          @rename="name => network.updateMachine(openedMachine!.id, { name }, 'rename')"
          @color="color => network.updateMachine(openedMachine!.id, { color }, 'color')"
          @change-template="id => network.updateMachine(openedMachine!.id, { machine_template_id: id }, 'template')"
          :lab-script="scriptOf(openedMachine)"
          @update:lab-script="script => scriptDrafts[openedMachine!.id] = script"
          @save-script="saveScript(openedMachine!)"
          @delete="confirmDelete({ kind: 'machine', name: openedMachine!.name, cables: cablesOf('machine', openedMachine!.id), labScript: scriptOf(openedMachine!) }, () => network.deleteMachine(openedMachine!.id))"
       >
          <LabAddCable v-if="!readonly" :ports="freePortsOf([openedMachine])" :switches="network.switches.value" @add="(machineId, port, switchId) => network.addCable(machineId, port, switchId)" />
        </LabPartPanel>
      </div>
      <!-- Each machine's template may add extra disks, which the organization's quota holds. -->
      <OrgDiskQuotaLine :organization-id="labOrganizationId" />
      <!-- Reserved: the hint or the last problem, never a jump in the layout. -->
      <p class="labinux-lab-editor-status" :class="message.tone" role="status" data-testid="lab-network-status">{{ message.text }}</p>
    </section>

    <section class="labinux-lab-editor-steps">
      <slot />
    </section>

    <AddMachinesDialog
      v-if="adding"
      :templates="templatesFor('')"
      :taken-names="network.machines.value.map(m => m.name)"
      :slots="slots"
      :machine="machine"
      :default-main="untouchedMain?.name ?? ''"
      :lab-total="labTotal"
      @add="addMachines"
      @cancel="adding = false"
    />
  </div>
</template>

<script setup lang="ts">
import { Globe, Monitor, Network, Plug, Plus, SlidersHorizontal } from 'lucide-vue-next'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import TabStrip from '../Common/TabStrip.vue'
import OrgDiskQuotaLine from '../MachineTemplates/OrgDiskQuotaLine.vue'
import LabMapPanel from './LabMapPanel.vue'
import LabNetworkCanvas, { type NetworkSelection } from './LabNetworkCanvas.vue'
import LabPartPanel from './LabPartPanel.vue'
import LabEquipmentList from './LabEquipmentList.vue'
import LabCablePanel from './LabCablePanel.vue'
import LabAddCable, { type FreePort } from './LabAddCable.vue'
import AddMachinesDialog from './AddMachinesDialog.vue'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { useLabNetwork } from '../../composables/useLabNetwork'
import { useLabNetworkAccess } from '../../composables/useLabNetworkAccess'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { useNotification } from '../../composables/useNotification'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { MAX_SWITCHES, freePorts, labLayout, labSizeSummary, machineColor, machineTextColor, templateDistribution, machineNodeId, switchNodeId, machineSlotsLeft, numberedHostnames, plugChanges, sideFacing, toFlowEdges, toFlowNodes, vlanSummary, type CableDrop } from '../../utils/labNetwork'
import { templatesForLab } from '../../utils/machineTemplateRules'
import type { MachineTemplate } from '../../types/machineTemplate'
import type { LabCable, LabMachine, LabSwitch, SwitchKind } from '../../types/labNetwork'

const props = defineProps<{
  scenarioId: string
  // The lab's organization: its templates, and the public ones, are offered.
  labOrganizationId: string | null
  // Whether the author may edit this lab at all.
  canEdit: boolean
  // The lab's allow_rewiring setting: whether learners may cut cables in a run.
  allowRewiring?: boolean
  // Where the lab runs: its machine setting. ocf-core refuses a network the
  // learner's browser could not hold.
  machine: string
  // The selected step, and the machine it runs on ('' for the main one): its tab opens.
  stepKey?: string | null
  stepMachine?: string
}>()
// The lab's machines as they change here, for the steps that name one.
// dirty: a machine has a script the author has not saved.
const emit = defineEmits<{ machines: [machines: LabMachine[]], 'update:dirty': [dirty: boolean] }>()

const { t } = useLabNetworkI18n()
const { showConfirm } = useNotification()
const network = useLabNetwork(props.scenarioId)
const templatesStore = useMachineTemplatesStore()
const { maxMachines } = useLabNetworkAccess()

// The add dialog reads the templates and the lab's default machine when it
// opens: it waits until both are read.
const ready = ref(false)
onMounted(async () => {
  await Promise.all([
    network.load(),
    templatesStore.loadTemplates(props.scenarioId).catch(() => [])
  ])
  ready.value = true
  tidyOnLoad()
  // Several machines: the list beside their tabs. One needs none: its tab says it all.
  if (network.machines.value.length > 1) mapFolded.value = false
  openStepMachine()
})

const mapFolded = ref(true)

const onePerLab = computed(() => maxMachines.value <= 1)
const readonly = computed(() => !props.canEdit || onePerLab.value)
const slots = computed(() => machineSlotsLeft(maxMachines.value, network.machines.value.length))
const hasInternet = computed(() => network.switches.value.some(s => s.kind === 'internet'))

const templatesById = computed(() =>
  Object.fromEntries((templatesStore.entities as MachineTemplate[]).map(tp => [tp.id!, tp])))
const desktopOn = useFeatureFlags().createReactiveFlag('local_machine_desktop')
const templatesFor = (currentId: string) =>
  templatesForLab(templatesStore.entities as MachineTemplate[], props.labOrganizationId, currentId, desktopOn.value)

// Overlapping parts on load (a lab from a file, or made before the drawing)
// are laid out once: an author who may edit the lab keeps the new places, a
// reader sees them. A part the author drops later stays where it is dropped.
const tidied = ref<{ machines: LabMachine[], switches: LabSwitch[] } | null>(null)
function tidyOnLoad() {
  const laid = labLayout({ machines: network.machines.value, switches: network.switches.value })
  if (laid.machines === network.machines.value) return
  if (readonly.value) {
    tidied.value = laid
    return
  }
  laid.machines.forEach(m => network.moveNode('machine', m.id, { x: m.x, y: m.y }))
  laid.switches.forEach(sw => network.moveNode('switch', sw.id, { x: sw.x, y: sw.y }))
}
// The machines, main first. The page hears of each change, an empty lab included.
const ordered = computed(() => [...network.machines.value].sort((a, b) => a.order - b.order))
watch(ordered, machines => emit('machines', machines), { immediate: true })

const shown = computed(() => tidied.value ?? { machines: network.machines.value, switches: network.switches.value })
// The same parts as a list: each machine's template, distribution and size;
// each switch's cables.
const equipmentMachines = computed(() => ordered.value.map(m => {
  const template = templatesById.value[m.machine_template_id]
  // A lab's own template is named after the lab: its name says nothing new.
  const name = template?.lab_owned ? '' : template?.title
  const detail = [name, templateDistribution(template), template?.instance_type?.toUpperCase()]
  return { key: m.id, name: m.name, color: machineColor(m), textColor: machineTextColor(m), detail: detail.filter(Boolean).join(' · ') }
}))
const equipmentSwitches = computed(() => network.switches.value.map(sw => ({
  key: sw.id,
  name: sw.name,
  kind: sw.kind,
  cables: network.cables.value.filter(c => c.switch_id === sw.id).map(c => ({ label: `${nameOfMachine(c.machine_id)} ${c.port}`, up: true }))
})))
const nodes = computed(() => toFlowNodes(shown.value.machines, shown.value.switches, templatesById.value, network.cables.value))
const edges = computed(() => toFlowEdges(network.cables.value, shown.value.machines))

// The machine whose tab is open, by id so a rename keeps it open; the main
// one until the author or a step opens another.
const openMachineId = ref('')
const openedMachine = computed(() => ordered.value.find(m => m.id === openMachineId.value) ?? ordered.value[0])
const openedId = computed(() => openedMachine.value?.id ?? '')
// A switch or a cable picked: its panel shows in the centre until closed.
const selection = ref<NetworkSelection>(null)

function openMachine(id: string) {
  openMachineId.value = id
  selection.value = null
}
function select(picked: NetworkSelection) {
  if (picked?.type === 'machine') openMachine(picked.id)
  else selection.value = picked
}

// A step selected: its machine's tab opens, as a run lands on it.
function openStepMachine() {
  const machine = ordered.value.find(m => m.name === props.stepMachine) ?? ordered.value[0]
  if (machine) openMachine(machine.id)
}
watch(() => [props.stepKey, props.stepMachine], openStepMachine)

// What the lab adds to each machine, by machine: one not saved yet stays while
// the author opens another machine or another step.
const scriptDrafts = reactive<Record<string, string>>({})
const scriptOf = (machine: LabMachine) => scriptDrafts[machine.id] ?? machine.setup_script ?? ''
async function saveScript(machine: LabMachine) {
  const setup_script = scriptOf(machine)
  if (await network.updateMachine(machine.id, { setup_script }, 'script')) delete scriptDrafts[machine.id]
}
watch(() => network.machines.value.some(m => scriptOf(m) !== (m.setup_script ?? '')), dirty => emit('update:dirty', dirty), { immediate: true })

// TabStrip ids its tabs by key: a prefix keeps a machine apart from the page's other tabs.
const tabKey = (id: string) => `machine-${id}`
const idOf = (key: string) => key.replace(/^machine-/, '')
const tabs = computed(() => ordered.value.map(m => ({
  key: tabKey(m.id), label: m.name, icon: Monitor, color: machineColor(m), textColor: machineTextColor(m)
})))

// The open machine, or the switch picked: its cables stand out on the drawing.
const activeNode = computed(() => selection.value?.type === 'switch'
  ? switchNodeId(selection.value.id)
  : machineNodeId(openedId.value))
const selectedSwitch = computed(() => selection.value?.type === 'switch' ? network.switches.value.find(s => s.id === selection.value!.id) : undefined)
const selectedCable = computed(() => selection.value?.type === 'cable' ? network.cables.value.find(c => c.id === selection.value!.id) : undefined)
const nameOfMachine = (id: string) => network.machines.value.find(m => m.id === id)?.name ?? ''
const nameOfSwitch = (id: string) => network.switches.value.find(s => s.id === id)?.name ?? ''

/** Where each end of a cable goes when left automatic. */
function facingSides(cable: LabCable) {
  const machine = shown.value.machines.find(m => m.id === cable.machine_id)
  const sw = shown.value.switches.find(s => s.id === cable.switch_id)
  if (!machine || !sw) return { machine: 'left' as const, switch: 'left' as const }
  return { machine: sideFacing(sw, machine), switch: sideFacing(machine, sw) }
}

function plugCable(drop: CableDrop) {
  const cable = network.cables.value.find(c => c.id === drop.cable)
  if (!cable) return
  const machine = network.machines.value.find(m => m.id === drop.device)
  const [freePort] = machine ? freePorts(machine, templatesById.value[machine.machine_template_id], network.cables.value) : []
  const changes = plugChanges(cable, drop, freePort)
  if (changes) network.plugCable(cable.id, changes)
}

/** The machines' ports with no cable, named "router eth1". */
const freePortsOf = (machines: LabMachine[]): FreePort[] => machines.flatMap(m =>
  freePorts(m, templatesById.value[m.machine_template_id], network.cables.value).map(port => ({ machineId: m.id, port, label: `${m.name} ${port}` })))

/** A machine's or a switch's cables, named from that side: "eth1 → lan · VLAN 10", "router eth1 · VLAN 10". */
function cablesOf(side: 'machine' | 'switch', id: string) {
  return network.cables.value
    .filter(c => (side === 'machine' ? c.machine_id : c.switch_id) === id)
    .map(c => {
      const ends = side === 'machine' ? `${c.port} → ${nameOfSwitch(c.switch_id)}` : `${nameOfMachine(c.machine_id)} ${c.port}`
      return { id: c.id, label: [ends, vlanSummary(c)].filter(Boolean).join(' · ') }
    })
}

const cableName = (cable: LabCable) => `${nameOfMachine(cable.machine_id)} ${cable.port} → ${nameOfSwitch(cable.switch_id)}`

interface PartToDelete {
  kind: 'machine' | 'switch' | 'cable'
  name: string
  cables?: { label: string }[]
  labScript?: string
}
/** Nothing in the editor undoes a delete: the author says yes to what goes with the part, by name. */
async function confirmDelete({ kind, name, cables = [], labScript }: PartToDelete, remove: () => Promise<boolean>) {
  const what = [
    labScript ? t('labNetwork.deleteWithScript') : '',
    cables.length ? t('labNetwork.deleteWithCables', { cables: cables.map(c => c.label).join(', ') }) : ''
  ].filter(Boolean).join(t('labNetwork.deleteAnd'))
  const part = t(`labNetwork.deletePart.${kind}`, { name })
  const confirmed = await showConfirm(
    what ? t('labNetwork.deleteConfirmWith', { part, what }) : t('labNetwork.deleteConfirm', { part }),
    t('labNetwork.deleteTitle', { name }),
    { type: 'warning', confirmButtonText: t('labNetwork.delete') }
  )
  if (confirmed && await remove()) selection.value = null
}

const adding = ref(false)
const partial = ref('')
/**
 * A new lab's main machine, before the author touched it: alone, uncabled,
 * on the lab's own template, with no setup script from either. Adding machines offers to
 * replace it rather than keep it beside them, at the cost of a slot.
 */
const untouchedMain = computed(() => {
  const [only, ...others] = network.machines.value
  if (!only || others.length || network.cables.value.length) return undefined
  const template = templatesById.value[only.machine_template_id]
  return template?.lab_owned && !template.setup_script && !scriptOf(only) ? only : undefined
})

const labTotal = computed(() => {
  const count = network.machines.value.length
  return count ? t('labNetwork.labTotal', { count, sizes: labSizeSummary(network.machines.value, templatesById.value) }, count) : ''
})

async function addMachines(templateId: string, names: string[], replaceMain: boolean) {
  adding.value = false
  partial.value = ''
  const added = await network.addMachines(templateId, names, { replaceMain })
  if (added && added < names.length) partial.value = t('labNetwork.addedSome', { added, total: names.length })
}

function addSwitch(kind: SwitchKind) {
  const base = kind === 'internet' ? t('labNetwork.internetName') : t('labNetwork.newSwitchName')
  const [name] = numberedHostnames(base, 1, network.switches.value.map(s => s.name))
  return network.addSwitch(kind, name)
}

const message = computed(() => {
  const problem = network.problem.value
  if (problem) return { tone: 'text-danger', text: [partial.value, t(problem.key, problem.params ?? {})].filter(Boolean).join(' ') }
  if (network.loading.value) return { tone: 'text-muted', text: t('labNetwork.loading') }
  if (!props.canEdit) return { tone: 'text-muted', text: t('labNetwork.readOnly') }
  if (onePerLab.value) return { tone: 'text-muted', text: t('labNetwork.oneMachineLimit') }
  return { tone: 'text-muted', text: '' }
})
</script>

<style scoped>
/* The run's columns (LabRunWorkspace): equipment, machines, steps. */
.labinux-lab-editor {
  display: grid;
  /* The map column takes the width it asks for out of what the machines and
     the steps can spare: each keeps a usable minimum. A page too narrow for
     the three scrolls sideways. */
  grid-template-columns: minmax(200px, auto) minmax(260px, 0.75fr) minmax(320px, 1.25fr);
  overflow-x: auto;
  gap: var(--spacing-sm);
  height: 100%;
  min-height: 0;
  padding: var(--spacing-sm);
}

.labinux-lab-editor.is-map-folded {
  grid-template-columns: auto minmax(260px, 0.75fr) minmax(320px, 1.25fr);
}

.labinux-lab-editor-status {
  min-height: 1.5em;
  margin: var(--spacing-xs) 0 0;
  font-size: var(--font-size-sm);
}

.labinux-lab-editor-rewiring {
  margin: 0;
  padding: var(--spacing-xs) var(--spacing-sm) var(--spacing-sm);
}

.labinux-lab-editor-machines,
.labinux-lab-editor-steps {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.labinux-lab-editor-bar {
  flex-wrap: wrap;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

/* A narrow column puts the tabs on two lines, never a name. */
.labinux-lab-editor-bar :deep(.tab-strip__btn) {
  white-space: nowrap;
}

/* The tab's window: joined to the open tab, as a run's console is. */
.labinux-lab-editor-setup {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-top: none;
  border-radius: 0 0 var(--border-radius-md) var(--border-radius-md);
}

.labinux-lab-editor-setup > .labinux-lab-panel {
  border-left: none;
}

.labinux-lab-editor-steps {
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  overflow: hidden;
}
</style>
