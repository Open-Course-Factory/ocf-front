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
        <!-- The equipment first; the drawing is its second view, the whole column to itself. -->
        <TabStrip v-model="mapTab" :tabs="mapTabs" :aria-label="t('labEquipment.title')" />
        <LabEquipmentList
          v-if="mapTab === 'map-list'"
          :machines="equipmentMachines"
          :switches="equipmentSwitches"
          :active-key="active"
          @toggle-cable="toggleCable"
        >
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
          v-else
          :nodes="flow.nodes"
          :edges="flow.edges"
          :readonly="true"
          :for-run="true"
          :active-node="machineNodeId(active)"
          :hint="lab.allow_rewiring ? t('labRun.rewiringHint') : t('labRun.readOnlyHint')"
          @select="onSelect"
        />
        <!-- Reserved: what the last cable click did, or why it did not. -->
        <p class="ocf-lab-run-status" :class="status.tone" role="status" data-testid="lab-run-status">{{ status.text }}</p>
      </template>
    </aside>

    <section class="ocf-lab-run-terminals">
      <!-- One bar for the terminals: a tab per machine, joined to its console
           like a window's, and the open console's tools on the right. -->
      <div class="ocf-lab-run-bar">
        <TabStrip variant="window" :model-value="tabKey(active)" :tabs="tabs" :aria-label="t('labRun.terminals')" @update:model-value="key => open(nameOf(key))" />
        <div
          v-for="machine in machines"
          :id="toolsId(machine.terminal_session_id)"
          :key="machine.name"
          v-show="active === machine.name"
          class="ocf-lab-run-tools"
        ></div>
      </div>
      <div v-show="active === pageMachine" :id="`panel-${tabKey(pageMachine)}`" role="tabpanel" class="ocf-lab-run-console">
        <slot />
      </div>
      <template v-for="machine in otherMachines" :key="machine.name">
        <div v-if="opened.has(machine.name)" v-show="active === machine.name" :id="`panel-${tabKey(machine.name)}`" role="tabpanel" class="ocf-lab-run-console">
          <TerminalSessionPanel
            :ref="panel => consoles[machine.name] = panel as unknown as Console | null"
            :session-info="{ ...sessionInfo, session_id: machine.terminal_session_id }"
            :title="machine.name"
            :window-label="labMachineWindowLabel(machine.name, labTitle ?? '')"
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
import { computed, provide, reactive, ref, watch } from 'vue'
import { TERMINAL_TOOLS_TARGET } from '../Terminal/terminalToolsTarget'
import TabStrip from '../Common/TabStrip.vue'
import TerminalSessionPanel from '../Terminal/TerminalSessionPanel.vue'
import { labMachineWindowLabel } from '../../composables/useTerminalPopout'
import LabNetworkCanvas, { type NetworkSelection } from './LabNetworkCanvas.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { scenarioSessionService } from '../../services/domain/scenario/scenarioSessionService'
import { cableKey, orderedMachines, runLabFlow, runMachineDetail } from '../../utils/labRun'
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
  // Names a popped-out console's window, beside its machine.
  labTitle?: string
}>()

const { t } = useLabNetworkI18n()

const machines = computed(() => orderedMachines(props.lab))
const pageMachine = computed(() =>
  machines.value.find(m => m.terminal_session_id === props.pageTerminalId)?.name ?? machines.value[0]?.name ?? '')
const otherMachines = computed(() => machines.value.filter(m => m.name !== pageMachine.value))

// TabStrip ids its tabs by key: a prefix keeps a machine named like a page tab apart.
const tabKey = (name: string) => `machine-${name}`
const nameOf = (key: string) => key.replace(/^machine-/, '')
// Each machine's tab: its colour, and a dot for its state (being set up, a
// cable cut, or on).
const tabs = computed(() => machines.value.map(m => {
  const status = props.consoleHeld ? 'starting' as const
    : props.lab.cables.some(c => c.machine === m.name && cut.has(cableKey(c.machine, c.port))) ? 'cut' as const : 'on' as const
  return {
    key: tabKey(m.name), label: m.name, icon: 'fas fa-desktop', color: machineColor(m.order),
    status, statusLabel: t(`labRun.machineState.${status}`)
  }
}))

// Each console puts its tools in its place in the bar (TerminalViewer).
const toolsId = (terminal: string) => `lab-tools-${terminal}`
provide(TERMINAL_TOOLS_TARGET, terminal =>
  machines.value.some(m => m.terminal_session_id === terminal) ? `#${toolsId(terminal)}` : null)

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
// switch's cables lit while plugged in, cut and plugged back from there when
// the lab allows it.
const { t: tKind } = useMachineTemplateI18n()
const equipmentMachines = computed(() => machines.value.map(m => ({
  key: m.name, name: m.name, color: machineColor(m.order),
  // What it runs, or its kind when the run does not say (an older ocf-core).
  detail: runMachineDetail(m) || tKind(`machineTemplates.kind.${m.kind}`)
})))
const equipmentSwitches = computed(() => props.lab.switches.map(sw => ({
  key: sw.name,
  name: sw.name,
  cables: props.lab.cables.filter(c => c.switch === sw.name)
    .map(c => ({
      key: cableKey(c.machine, c.port),
      label: `${c.machine} ${c.port}`,
      up: !cut.has(cableKey(c.machine, c.port)),
      toggleable: rewirable.value.includes(c)
    }))
})))

const mapTab = ref('map-list')
// The drawing keeps its parts at full size: it gets the wide column; the list
// gives it back to the terminal.
watch(mapTab, tab => { mapView.value = tab === 'map-drawing' ? 'wide' : 'normal' })
const mapTabs = computed(() => [
  { key: 'map-list', label: t('labEquipment.list') },
  { key: 'map-drawing', label: t('labEquipment.drawing') }
])

// The drawing's column: folded away for wider terminals, or enlarged to read it.
// Under 1500 px it starts folded to a rail, so the terminal keeps 80 columns.
const NARROW_SCREEN_PX = 1500
const mapView = ref<'normal' | 'folded' | 'wide'>(window.innerWidth < NARROW_SCREEN_PX ? 'folded' : 'normal')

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

/* The list or the drawing: the whole column. */
.ocf-lab-run-map > .ocf-equipment {
  flex: 1;
}


.ocf-lab-run-status {
  min-height: 1.5em;
  margin: 0;
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: var(--font-size-sm);
}

.ocf-lab-run-bar {
  display: flex;
  flex-wrap: wrap-reverse;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--spacing-sm);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

/* One line of tools; on a narrow column they go above the tabs, whole. */
.ocf-lab-run-tools {
  display: flex;
  flex-wrap: nowrap;
  white-space: nowrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) 0;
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
