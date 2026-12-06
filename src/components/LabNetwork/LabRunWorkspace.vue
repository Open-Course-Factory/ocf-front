<!--
  A learner's run of a lab with several machines: its network drawn on the
  left, one terminal tab per machine on the right, the main machine first.
  The page's own console (its overlays, its stop button) comes in through the
  slot, under the tab of the machine it belongs to; the other machines open
  their consoles when their tab is first opened.
-->
<template>
  <div class="ocf-lab-run" :class="{ 'is-map-folded': mapView === 'folded', 'is-map-wide': mapView === 'wide' }" data-testid="lab-run-workspace">
    <aside class="ocf-lab-run-map">
      <div class="ocf-lab-run-map-bar">
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary"
          :aria-expanded="mapView !== 'folded'"
          :title="t(mapView === 'folded' ? 'labRun.showMap' : 'labRun.hideMap')"
          :aria-label="t(mapView === 'folded' ? 'labRun.showMap' : 'labRun.hideMap')"
          data-testid="lab-run-map-fold"
          @click="mapView = mapView === 'folded' ? 'normal' : 'folded'"
        >
          <i :class="mapView === 'folded' ? 'fas fa-chevron-right' : 'fas fa-chevron-left'" aria-hidden="true"></i>
        </button>
        <button
          v-if="mapView !== 'folded'"
          type="button"
          class="btn btn-sm btn-outline-secondary"
          :aria-pressed="mapView === 'wide'"
          :title="t('labRun.enlargeMap')"
          :aria-label="t('labRun.enlargeMap')"
          data-testid="lab-run-map-enlarge"
          @click="mapView = mapView === 'wide' ? 'normal' : 'wide'"
        >
          <i :class="mapView === 'wide' ? 'fas fa-compress' : 'fas fa-expand'" aria-hidden="true"></i>
        </button>
      </div>
      <template v-if="mapView !== 'folded'">
      <LabEquipmentList :machines="equipmentMachines" :switches="equipmentSwitches" :active-key="active">
        <template #machine="{ machine }">
          <button
            type="button"
            class="btn btn-sm btn-outline-secondary"
            :aria-pressed="machine.key === active"
            :title="t('labEquipment.openTerminal', { name: machine.name })"
            :aria-label="t('labEquipment.openTerminal', { name: machine.name })"
            :data-testid="`lab-equipment-open-${machine.name}`"
            @click="open(machine.name)"
          >
            <i class="fas fa-terminal" aria-hidden="true"></i>
          </button>
        </template>
      </LabEquipmentList>
      <LabNetworkCanvas
        :nodes="flow.nodes"
        :edges="flow.edges"
        :readonly="true"
        :for-run="true"
        :active-node="machineNodeId(active)"
        :hint="lab.allow_rewiring ? t('labRun.rewiringHint') : t('labRun.readOnlyHint')"
        @select="onSelect"
      />
      <!-- Every cable as a button too: none needs pointing at on the drawing,
           where a node may cover it, and the keyboard reaches them all. -->
      <ul v-if="rewirable.length" class="ocf-lab-panel-cables ocf-lab-run-cables">
        <li v-for="c in rewirable" :key="cableKey(c.machine, c.port)">
          <button
            type="button"
            class="btn btn-sm btn-link"
            :aria-pressed="cut.has(cableKey(c.machine, c.port))"
            data-testid="lab-run-cable"
            @click="toggleCable(cableKey(c.machine, c.port))"
          >
            <i :class="cut.has(cableKey(c.machine, c.port)) ? 'fas fa-unlink' : 'fas fa-link'" aria-hidden="true"></i>
            {{ c.machine }} {{ c.port }} → {{ c.switch }}
          </button>
        </li>
      </ul>
      <!-- Reserved: what the last cable click did, or why it did not. -->
      <p class="ocf-lab-run-status" :class="status.tone" role="status" data-testid="lab-run-status">{{ status.text }}</p>
      </template>
    </aside>

    <section class="ocf-lab-run-terminals">
      <TabStrip :model-value="tabKey(active)" :tabs="tabs" :aria-label="t('labRun.terminals')" @update:model-value="key => open(nameOf(key))" />
      <div v-show="active === pageMachine" :id="`panel-${tabKey(pageMachine)}`" role="tabpanel" class="ocf-lab-run-console">
        <slot />
      </div>
      <template v-for="machine in otherMachines" :key="machine.name">
        <div v-if="opened.has(machine.name)" v-show="active === machine.name" :id="`panel-${tabKey(machine.name)}`" role="tabpanel" class="ocf-lab-run-console">
          <TerminalSessionPanel
            :ref="panel => consoles[machine.name] = panel as unknown as Console | null"
            :session-info="{ ...sessionInfo, session_id: machine.terminal_session_id }"
            :title="machine.name"
            :is-active="true"
            :has-scenario="true"
            :hold-console="consoleHeld"
            :show-stop-button="false"
          />
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import TabStrip from '../Common/TabStrip.vue'
import TerminalSessionPanel from '../Terminal/TerminalSessionPanel.vue'
import LabNetworkCanvas, { type NetworkSelection } from './LabNetworkCanvas.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { scenarioSessionService } from '../../services/domain/scenario/scenarioSessionService'
import { cableKey, orderedMachines, runLabFlow } from '../../utils/labRun'
import { machineColor, machineNodeId } from '../../utils/labNetwork'
import LabEquipmentList from './LabEquipmentList.vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import type { RunLab } from '../../types/labRun'

const props = defineProps<{
  lab: RunLab
  scenarioSessionId: string
  // The terminal this page shows: its console is the slot.
  pageTerminalId: string
  // The page's terminal session info, which the other consoles are built from.
  sessionInfo: Record<string, any>
  // The current step's machine, '' for the main one.
  stepMachine: string
  // The run is being built: the other consoles wait, as the page's does.
  consoleHeld: boolean
}>()

const { t } = useLabNetworkI18n()

const machines = computed(() => orderedMachines(props.lab))
const pageMachine = computed(() =>
  machines.value.find(m => m.terminal_session_id === props.pageTerminalId)?.name ?? machines.value[0]?.name ?? '')
const otherMachines = computed(() => machines.value.filter(m => m.name !== pageMachine.value))

// TabStrip ids its tabs by key: a prefix keeps a machine named like a page tab apart.
const tabKey = (name: string) => `machine-${name}`
const nameOf = (key: string) => key.replace(/^machine-/, '')
const tabs = computed(() => machines.value.map(m => ({ key: tabKey(m.name), label: m.name })))

const active = ref(pageMachine.value)
const opened = reactive(new Set<string>())
function open(name: string) {
  if (!machines.value.some(m => m.name === name)) return
  opened.add(name)
  active.value = name
}

// A step starts: the learner lands on the terminal its scripts run on.
watch(() => props.stepMachine, name => open(name || machines.value[0]?.name || ''))

// Cut cables, by "machine:port": as the run reports them when the page opens
// (a cable without `connected` counts as plugged in), then as the learner
// cuts and plugs them back.
const cut = reactive(new Set(props.lab.cables.filter(c => c.connected === false).map(c => cableKey(c.machine, c.port))))
const flow = computed(() => runLabFlow(props.lab, { openMachine: active.value, cut }))

// The cables the learner may cut: none unless the lab allows it, and never one
// to an internet switch (ocf-core refuses those with 403).
const rewirable = computed(() => {
  if (!props.lab.allow_rewiring) return []
  const internet = new Set(props.lab.switches.filter(sw => sw.kind === 'internet').map(sw => sw.name))
  return props.lab.cables.filter(c => !internet.has(c.switch))
})

const status = ref({ tone: 'text-muted', text: '' })

// The same equipment as a list: each machine's terminal one click away, each
// switch's cables lit while plugged in.
const { t: tKind } = useMachineTemplateI18n()
const equipmentMachines = computed(() => machines.value.map(m => ({
  key: m.name, name: m.name, color: machineColor(m.order), detail: tKind(`machineTemplates.kind.${m.kind}`)
})))
const equipmentSwitches = computed(() => props.lab.switches.map(sw => ({
  key: sw.name,
  name: sw.name,
  cables: props.lab.cables.filter(c => c.switch === sw.name)
    .map(c => ({ label: `${c.machine} ${c.port}`, up: !cut.has(cableKey(c.machine, c.port)) }))
})))

// The drawing's column: folded away for wider terminals, or enlarged to read it.
const mapView = ref<'normal' | 'folded' | 'wide'>('normal')

function onSelect(selection: NetworkSelection) {
  if (selection?.type === 'machine') open(selection.id)
  if (selection?.type === 'cable' && rewirable.value.some(c => cableKey(c.machine, c.port) === selection.id)) toggleCable(selection.id)
}

async function toggleCable(key: string) {
  const [machine, port] = key.split(':')
  const connected = cut.has(key)
  const cable = `${machine} ${port}`
  try {
    await scenarioSessionService.setLabPort(props.scenarioSessionId, machine, port, connected)
    if (connected) cut.delete(key)
    else cut.add(key)
    status.value = { tone: 'text-muted', text: t(connected ? 'labRun.restored' : 'labRun.cut', { cable }) }
  } catch (err: any) {
    status.value = { tone: 'text-danger', text: t(`labRun.problem.${PROBLEMS[err?.response?.status] ?? 'failed'}`) }
  }
}

// The other machines' consoles, by machine name. A command clicked in the
// lab's text goes to the console the learner has open: the page pastes into
// its own (the main machine's) when this answers false.
type Console = { pasteText(text: string): void }
const consoles: Record<string, Console | null> = {}
function pasteText(text: string): boolean {
  const target = active.value === pageMachine.value ? null : consoles[active.value]
  target?.pasteText(text)
  return !!target
}
defineExpose({ pasteText })

const PROBLEMS: Record<number, string> = { 400: 'invalid', 403: 'forbidden', 404: 'notFound', 409: 'conflict', 502: 'unavailable' }
</script>

<style scoped>
.ocf-lab-run {
  display: grid;
  grid-template-columns: minmax(200px, 24%) minmax(0, 1fr);
  gap: var(--spacing-sm);
  /* Fills the page's terminal column, as the console alone does. */
  flex: 1;
  min-height: 0;
}

.ocf-lab-run.is-map-folded {
  grid-template-columns: auto minmax(0, 1fr);
}

.ocf-lab-run.is-map-wide {
  grid-template-columns: minmax(0, 55%) minmax(0, 1fr);
}

.ocf-lab-run-map-bar {
  display: flex;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs);
}

.ocf-lab-run-map {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  overflow: hidden;
}

.ocf-lab-run-map > .ocf-lab-canvas {
  flex: 1;
}

/* The list keeps to its rows; the drawing takes what is left. */
.ocf-lab-run-map > .ocf-equipment {
  flex: 0 1 auto;
  max-height: 50%;
}

.ocf-lab-run-cables {
  padding: 0 var(--spacing-sm);
}

.ocf-lab-run-status {
  min-height: 1.5em;
  margin: 0;
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: var(--font-size-sm);
}

.ocf-lab-run-terminals {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.ocf-lab-run-console {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}
</style>
