<!--
  A lab run's network, as the list of its equipment or as its drawing: each
  machine opens, and each cable is cut or plugged back, from either. It shows
  what it is given and asks for the rest, so the run's page and its
  instructions' window show the same network.
-->
<template>
  <LabEquipmentList
    v-if="view === 'list'"
    :machines="equipmentMachines"
    :switches="equipmentSwitches"
    :active-key="network.active"
    :hint="hint"
    @toggle-cable="key => emit('toggle-cable', key)"
  >
    <template #machine="{ machine }">
      <button
        type="button"
        class="btn btn-sm btn-outline-secondary"
        :aria-pressed="machine.key === network.active"
        :title="openLabel(machine.name)"
        :aria-label="openLabel(machine.name)"
        :data-testid="`lab-equipment-open-${machine.name}`"
        @click="emit('open', machine.name)"
      >
        <component :is="desktops.has(machine.name) ? Monitor : Terminal" :size="16" aria-hidden="true" />
      </button>
    </template>
  </LabEquipmentList>
  <LabNetworkCanvas
    v-else
    :nodes="flow.nodes"
    :edges="flow.edges"
    :readonly="true"
    :for-run="true"
    :active-node="machineNodeId(network.active)"
    :hint="hint"
    @select="onSelect"
  />
</template>

<script setup lang="ts">
import { Monitor, Terminal } from 'lucide-vue-next'
import { computed } from 'vue'
import LabEquipmentList from './LabEquipmentList.vue'
import LabNetworkCanvas, { type NetworkSelection } from './LabNetworkCanvas.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { cableKey, desktopMachines, orderedMachines, runLabFlow, runMachineDetail } from '../../utils/labRun'
import { machineColor, machineNodeId, machineTextColor } from '../../utils/labNetwork'
import type { LabRunNetworkState } from '../../types/labRun'

const props = defineProps<{ view: 'list' | 'drawing', network: LabRunNetworkState }>()
const emit = defineEmits<{ open: [machine: string], 'toggle-cable': [key: string] }>()

const { t } = useLabNetworkI18n()
const { t: tKind } = useMachineTemplateI18n()

const cut = computed(() => new Set(props.network.cut))
const flow = computed(() => runLabFlow(props.network.lab, { openMachine: props.network.active, cut: cut.value }))
const desktops = computed(() => desktopMachines(props.network.lab))
const openLabel = (name: string) => t(desktops.value.has(name) ? 'labEquipment.openDesktop' : 'labEquipment.openTerminal', { name })

const unsupported = computed(() => props.network.rewiring === 'unsupported' ? t('labRun.rewiringUnsupported') : undefined)
const hint = computed(() => {
  if (props.network.rewiring === 'none') return t('labRun.readOnlyHint')
  return unsupported.value ?? t('labRun.rewiringHint')
})

const equipmentMachines = computed(() => orderedMachines(props.network.lab).map(m => ({
  key: m.name, name: m.name, color: machineColor(m), textColor: machineTextColor(m),
  // What it runs, or its kind when the run does not say (an older ocf-core).
  detail: runMachineDetail(m) || tKind(`machineTemplates.kind.${m.kind}`)
})))
// Each switch's cables lit while plugged in, cut and plugged back from there
// when the lab allows it.
const equipmentSwitches = computed(() => props.network.lab.switches.map(sw => ({
  key: sw.name,
  name: sw.name,
  kind: sw.kind,
  cables: props.network.lab.cables.filter(c => c.switch === sw.name).map(c => {
    const key = cableKey(c.machine, c.port)
    return {
      key,
      label: `${c.machine} ${c.port}`,
      up: !cut.value.has(key),
      toggleable: props.network.rewiring !== 'none',
      disabledReason: unsupported.value
    }
  })
})))

function onSelect(selection: NetworkSelection) {
  if (selection?.type === 'machine') emit('open', selection.id)
  if (selection?.type === 'cable' && props.network.rewiring !== 'none') emit('toggle-cable', selection.id)
}
</script>
