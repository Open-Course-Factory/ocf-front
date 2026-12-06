<!--
  A lab's Network tab: its machines, switches and cables on a canvas, the
  buttons that add them, and the panel of what is picked. Read only when the
  author may not edit the lab, when their plan allows one machine per lab, or
  when the lab runs in the learner's browser.
-->
<template>
  <section class="ocf-lab-network" data-testid="lab-network-tab">
    <div class="ocf-lab-network-bar">
      <template v-if="!readonly">
        <button type="button" class="btn btn-sm btn-outline-primary" :disabled="network.switches.value.length >= MAX_SWITCHES" data-testid="lab-add-switch" @click="addSwitch('lab')">
          <i class="fas fa-network-wired" aria-hidden="true"></i> {{ t('labNetwork.addSwitch') }}
        </button>
        <button v-if="!hasInternet" type="button" class="btn btn-sm btn-outline-primary" :disabled="network.switches.value.length >= MAX_SWITCHES" data-testid="lab-add-internet" @click="addSwitch('internet')">
          <i class="fas fa-globe" aria-hidden="true"></i> {{ t('labNetwork.addInternet') }}
        </button>
      </template>
      <!-- Reserved: the hint or the last problem, never a jump in the layout. -->
      <p class="ocf-lab-network-status" :class="message.tone" role="status" data-testid="lab-network-status">{{ message.text }}</p>
      <p class="form-text ocf-lab-network-rewiring" data-testid="lab-network-rewiring">
        <i class="fas fa-plug" aria-hidden="true"></i>
        {{ allowRewiring ? t('labNetwork.rewiringOn') : t('labNetwork.rewiringOff') }}
      </p>
    </div>

    <div class="ocf-lab-network-body">
      <!-- The machines first, as a list: where the author sets each one up. -->
      <LabEquipmentList :machines="equipmentMachines" :switches="equipmentSwitches" :active-key="selection?.id">
        <template v-if="!readonly" #actions>
          <button type="button" class="btn btn-sm btn-primary" :disabled="!slots || !ready" data-testid="lab-add-machines" @click="adding = true">
            <i class="fas fa-plus" aria-hidden="true"></i> {{ t('labNetwork.addMachines') }}
          </button>
        </template>
        <template #machine="{ machine }">
          <button
            type="button"
            class="btn btn-sm btn-outline-secondary"
            :title="t('labEquipment.editMachine', { name: machine.name })"
            :aria-label="t('labEquipment.editMachine', { name: machine.name })"
            :data-testid="`lab-equipment-edit-${machine.name}`"
            @click="selection = { type: 'machine', id: machine.key }"
          >
            <i class="fas fa-sliders-h" aria-hidden="true"></i>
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
            <i class="fas fa-sliders-h" aria-hidden="true"></i>
          </button>
        </template>
      </LabEquipmentList>
      <LabNetworkCanvas
        :nodes="nodes"
        :edges="edges"
        :readonly="readonly"
        :active-node="activeNode"
        @cable="(machineId, port, switchId) => network.addCable(machineId, port, switchId)"
        @move="(type, id, at) => network.moveNode(type, id, at)"
        @select="selection = $event"
      />

      <LabPartPanel
        v-if="selectedMachine"
        kind="machine"
        :part="selectedMachine"
        :templates="templatesFor(selectedMachine.machine_template_id)"
        :cables="cablesOf('machine', selectedMachine.id)"
        :readonly="readonly"
        @select-cable="id => selection = { type: 'cable', id }"
        @rename="name => network.updateMachine(selectedMachine!.id, { name }, 'rename')"
        @change-template="id => network.updateMachine(selectedMachine!.id, { machine_template_id: id }, 'template')"
        @delete="removeSelected(() => network.deleteMachine(selectedMachine!.id))"
        @close="selection = null"
      />
      <LabPartPanel
        v-else-if="selectedSwitch"
        kind="switch"
        :part="selectedSwitch"
        :cables="cablesOf('switch', selectedSwitch.id)"
        :readonly="readonly"
        @select-cable="id => selection = { type: 'cable', id }"
        @rename="name => network.updateSwitch(selectedSwitch!.id, { name })"
        @delete="removeSelected(() => network.deleteSwitch(selectedSwitch!.id))"
        @close="selection = null"
      />
      <LabCablePanel
        v-else-if="selectedCable"
        :cable="selectedCable"
        :machine-name="nameOfMachine(selectedCable.machine_id)"
        :switch-name="nameOfSwitch(selectedCable.switch_id)"
        :readonly="readonly"
        @save="settings => network.updateCable(selectedCable!.id, settings)"
        @delete="removeSelected(() => network.deleteCable(selectedCable!.id))"
        @close="selection = null"
      />
    </div>

    <AddMachinesDialog
      v-if="adding"
      :templates="templatesFor('')"
      :taken-names="network.machines.value.map(m => m.name)"
      :slots="slots"
      :default-main="untouchedMain?.name ?? ''"
      :lab-total="labTotal"
      @add="addMachines"
      @cancel="adding = false"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import LabNetworkCanvas, { type NetworkSelection } from './LabNetworkCanvas.vue'
import LabPartPanel from './LabPartPanel.vue'
import LabEquipmentList from './LabEquipmentList.vue'
import LabCablePanel from './LabCablePanel.vue'
import AddMachinesDialog from './AddMachinesDialog.vue'
import { useLabNetwork } from '../../composables/useLabNetwork'
import { useLabNetworkAccess } from '../../composables/useLabNetworkAccess'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { usePermissionsStore } from '../../stores/permissions'
import { MAX_SWITCHES, labLayout, labSizeSummary, machineColor, templateDistribution, machineNodeId, switchNodeId, machineSlotsLeft, numberedHostnames, toFlowEdges, toFlowNodes, vlanSummary } from '../../utils/labNetwork'
import { templatesForLab } from '../../utils/machineTemplateRules'
import type { MachineTemplate } from '../../types/machineTemplate'
import type { LabMachine, LabSwitch, SwitchKind } from '../../types/labNetwork'

const props = defineProps<{
  scenarioId: string
  // The lab's organization: its templates, and the public ones, are offered.
  labOrganizationId: string | null
  // Whether the author may edit this lab at all.
  canEdit: boolean
  // The lab's allow_rewiring setting: whether learners may cut cables in a run.
  allowRewiring?: boolean
  // The lab runs in the learner's browser: one machine, no switch (ocf-core).
  inBrowser: boolean
}>()

const { t } = useLabNetworkI18n()
const network = useLabNetwork(props.scenarioId)
const templatesStore = useMachineTemplatesStore()
const { maxMachines } = useLabNetworkAccess()

// The add dialog reads the templates and the lab's default machine when it
// opens: it waits until both are read.
const ready = ref(false)
onMounted(async () => {
  await Promise.all([
    network.load(),
    templatesStore.loadTemplates(props.scenarioId).catch(() => []),
    usePermissionsStore().ensureEffectiveFeaturesLoaded().catch(() => null)
  ])
  ready.value = true
  tidyOnLoad()
})

const onePerLab = computed(() => maxMachines.value <= 1)
const readonly = computed(() => !props.canEdit || onePerLab.value || props.inBrowser)
const slots = computed(() => machineSlotsLeft(maxMachines.value, network.machines.value.length))
const hasInternet = computed(() => network.switches.value.some(s => s.kind === 'internet'))

const templatesById = computed(() =>
  Object.fromEntries((templatesStore.entities as MachineTemplate[]).map(tp => [tp.id!, tp])))
const templatesFor = (currentId: string) =>
  templatesForLab(templatesStore.entities as MachineTemplate[], props.labOrganizationId, currentId)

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
const shown = computed(() => tidied.value ?? { machines: network.machines.value, switches: network.switches.value })
// The same parts as a list: each machine's template, distribution and size;
// each switch's cables.
const equipmentMachines = computed(() => [...network.machines.value].sort((a, b) => a.order - b.order).map(m => {
  const template = templatesById.value[m.machine_template_id]
  // A lab's own template is named after the lab: its name says nothing new.
  const name = template?.lab_owned ? '' : template?.title
  const detail = [name, templateDistribution(template), template?.instance_type?.toUpperCase()]
  return { key: m.id, name: m.name, color: machineColor(m.order), detail: detail.filter(Boolean).join(' · ') }
}))
const equipmentSwitches = computed(() => network.switches.value.map(sw => ({
  key: sw.id,
  name: sw.name,
  cables: network.cables.value.filter(c => c.switch_id === sw.id).map(c => ({ label: `${nameOfMachine(c.machine_id)} ${c.port}`, up: true }))
})))
const nodes = computed(() => toFlowNodes(shown.value.machines, shown.value.switches, templatesById.value, network.cables.value))
const edges = computed(() => toFlowEdges(network.cables.value, shown.value.machines, shown.value.switches))

const selection = ref<NetworkSelection>(null)
// The picked machine or switch: its cables stand out on the drawing.
const activeNode = computed(() => {
  const picked = selection.value
  if (picked?.type === 'machine') return machineNodeId(picked.id)
  return picked?.type === 'switch' ? switchNodeId(picked.id) : undefined
})
const selectedMachine = computed(() => selection.value?.type === 'machine' ? network.machines.value.find(m => m.id === selection.value!.id) : undefined)
const selectedSwitch = computed(() => selection.value?.type === 'switch' ? network.switches.value.find(s => s.id === selection.value!.id) : undefined)
const selectedCable = computed(() => selection.value?.type === 'cable' ? network.cables.value.find(c => c.id === selection.value!.id) : undefined)
const nameOfMachine = (id: string) => network.machines.value.find(m => m.id === id)?.name ?? ''
const nameOfSwitch = (id: string) => network.switches.value.find(s => s.id === id)?.name ?? ''

/** A machine's or a switch's cables, named from that side: "eth1 → lan · VLAN 10", "router eth1 · VLAN 10". */
function cablesOf(side: 'machine' | 'switch', id: string) {
  return network.cables.value
    .filter(c => (side === 'machine' ? c.machine_id : c.switch_id) === id)
    .map(c => {
      const ends = side === 'machine' ? `${c.port} → ${nameOfSwitch(c.switch_id)}` : `${nameOfMachine(c.machine_id)} ${c.port}`
      return { id: c.id, label: [ends, vlanSummary(c)].filter(Boolean).join(' · ') }
    })
}

async function removeSelected(remove: () => Promise<boolean>) {
  if (await remove()) selection.value = null
}

const adding = ref(false)
const partial = ref('')
/**
 * A new lab's main machine, before the author touched it: alone, uncabled,
 * on the lab's own template with no setup script. Adding machines offers to
 * replace it rather than keep it beside them, at the cost of a slot.
 */
const untouchedMain = computed(() => {
  const [only, ...others] = network.machines.value
  if (!only || others.length || network.cables.value.length) return undefined
  const template = templatesById.value[only.machine_template_id]
  return template?.lab_owned && !template.setup_script ? only : undefined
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
  if (onePerLab.value) return { tone: 'text-muted', text: t('labNetwork.oneMachinePlan') }
  if (props.inBrowser) return { tone: 'text-muted', text: t('labNetwork.browserLab') }
  return { tone: 'text-muted', text: '' }
})
</script>

<style scoped>
.ocf-lab-network {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  height: 100%;
  min-height: 480px;
}

.ocf-lab-network-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm);
}

.ocf-lab-network-status {
  flex: 1 1 16rem;
  min-height: 1.5em;
  margin: 0;
}

.ocf-lab-network-rewiring {
  flex-basis: 100%;
  margin: 0;
}

.ocf-lab-network-body {
  display: grid;
  grid-template-columns: minmax(16rem, 22rem) minmax(0, 1fr) auto;
  flex: 1;
  min-height: 0;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  overflow: hidden;
}

.ocf-lab-network-body > .ocf-lab-panel {
  width: 18rem;
}
</style>
