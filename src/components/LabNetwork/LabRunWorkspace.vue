<!--
  A learner's run of a lab with several machines: its network drawn on the
  left, one tab per machine on the right (its terminal, or its desktop), the
  main machine first.
  The page's own console (its overlays, its stop button) comes in through the
  slot, under the tab of the machine it belongs to; the other machines open
  their consoles when their tab is first opened.
-->
<template>
  <div class="labinux-lab-run" :class="{ 'is-map-away': mapAway }" data-testid="lab-run-workspace">
    <LabMapPanel v-if="!mapAway" v-model:folded="mapFolded">
      <template #list>
        <LabRunNetwork view="list" :network="network" @open="open" @toggle-cable="toggleCable" />
      </template>
      <template #drawing>
        <LabRunNetwork view="drawing" :network="network" @open="open" @toggle-cable="toggleCable" />
      </template>
      <template #footer>
        <!-- Reserved: what the last cable click did, or why it did not. -->
        <p class="labinux-lab-run-status" :class="status.tone" role="status" data-testid="lab-run-status">{{ status.text }}</p>
      </template>
    </LabMapPanel>

    <section class="labinux-lab-run-terminals">
      <!-- One bar for the terminals: a tab per machine, joined to its console
           like a window's, and the open console's tools on the right. -->
      <div class="labinux-lab-run-bar">
        <TabStrip variant="window" :model-value="tabKey(active)" :tabs="tabs" :aria-label="t('labRun.terminals')" @update:model-value="key => open(nameOf(key))" />
        <div
          v-for="machine in machines"
          :id="toolsId(machine.terminal_session_id)"
          :key="machine.name"
          v-show="active === machine.name"
          class="labinux-lab-run-tools"
        ></div>
      </div>
      <div v-show="covered || active === pageMachine" :id="`panel-${tabKey(pageMachine)}`" role="tabpanel" class="labinux-lab-run-console">
        <slot />
      </div>
      <template v-for="machine in otherMachines" :key="machine.name">
        <div v-if="opened.has(machine.name)" v-show="!covered && active === machine.name" :id="`panel-${tabKey(machine.name)}`" role="tabpanel" class="labinux-lab-run-console">
          <TerminalSessionPanel
            :ref="panel => consoles[machine.name] = panel as unknown as Console | null"
            :session-info="{ ...sessionInfo, session_id: machine.terminal_session_id }"
            :console-route="describeRun(machine.terminal_session_id, { console: machine.console }).console"
            :desktop="desktops.has(machine.name)"
            :show-history="!bareConsole && capabilities.command_history"
            :can-pop-out="!bareConsole"
            :show-session-line="!bareConsole"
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
import { Monitor } from 'lucide-vue-next'
import { computed, provide, reactive, ref, watch } from 'vue'
import { TERMINAL_TOOLS_TARGET } from '../Terminal/terminalToolsTarget'
import TabStrip from '../Common/TabStrip.vue'
import TerminalSessionPanel from '../Terminal/TerminalSessionPanel.vue'
import { labMachineWindowLabel } from '../../composables/useTerminalPopout'
import LabRunNetwork from './LabRunNetwork.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { scenarioSessionService } from '../../services/domain/scenario/scenarioSessionService'
import { cableKey, desktopMachines, orderedMachines, terminalMachineName } from '../../utils/labRun'
import { machineColor, machineTextColor } from '../../utils/labNetwork'
import LabMapPanel from './LabMapPanel.vue'
import type { LabRunNetworkState, RunLab } from '../../types/labRun'
import type { RunCapabilities } from '../../types/runRuntime'
import { describeRun } from '../../services/domain/terminal/runDescriptor'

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
  // The page's console carries something said of the whole lab (being prepared,
  // paused, to rebuild): it shows under every tab.
  covered: boolean
  /** What the run's runtime can do (describeRun). */
  capabilities: RunCapabilities
  /** The equipment and the drawing are shown elsewhere (the instructions' window). */
  mapAway?: boolean
  /** The consoles alone, without what needs an account (RunWorkspace's bareConsole). */
  bareConsole?: boolean
}>()

const { t } = useLabNetworkI18n()

const machines = computed(() => orderedMachines(props.lab))
const pageMachine = computed(() => terminalMachineName(props.lab, props.pageTerminalId))
const otherMachines = computed(() => machines.value.filter(m => m.name !== pageMachine.value))

const desktops = computed(() => desktopMachines(props.lab))

// TabStrip ids its tabs by key: a prefix keeps a machine named like a page tab apart.
const tabKey = (name: string) => `machine-${name}`
const nameOf = (key: string) => key.replace(/^machine-/, '')
// Each machine's tab: its colour, and a dot for its state (being set up, a
// cable cut, or on).
const tabs = computed(() => machines.value.map(m => {
  const status = props.consoleHeld ? 'starting' as const
    : props.lab.cables.some(c => c.machine === m.name && cut.has(cableKey(c.machine, c.port))) ? 'cut' as const : 'on' as const
  return {
    key: tabKey(m.name), label: m.name, icon: Monitor, color: machineColor(m), textColor: machineTextColor(m),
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

// The learner may cut the lab's cables, the internet's included: the lab lets
// them rewire, and the run's runtime can. A server that cannot cut a cable the
// way a real one is cut (Incus older than 6.21) says so: the cables stay
// listed, greyed, and a click says why.
const rewiring = computed<LabRunNetworkState['rewiring']>(() => {
  if (!props.lab.allow_rewiring || !props.capabilities.rewiring) return 'none'
  return props.lab.rewiring_supported === false ? 'unsupported' : 'allowed'
})
const network = computed<LabRunNetworkState>(() => ({ lab: props.lab, active: active.value, cut: [...cut], rewiring: rewiring.value }))

const status = ref({ tone: 'text-muted', text: '' })

// The drawing's column: folded away for wider terminals, or enlarged to read it.
// Under 1500 px it starts folded to a rail, so the terminal keeps 80 columns.
const NARROW_SCREEN_PX = 1500
const mapFolded = ref(window.innerWidth < NARROW_SCREEN_PX)

async function toggleCable(key: string) {
  if (rewiring.value === 'unsupported') {
    status.value = { tone: 'text-muted', text: t('labRun.rewiringUnsupported') }
    return
  }
  const [machine, port] = key.split(':')
  const connected = cut.has(key)
  const cable = `${machine} ${port}`
  try {
    await scenarioSessionService.setLabPort(props.scenarioSessionId, machine, port, connected)
    if (connected) cut.delete(key)
    else cut.add(key)
    status.value = { tone: 'text-muted', text: t(connected ? 'labRun.restored' : 'labRun.cut', { cable }) }
  } catch (err: any) {
    const { status: code, data } = err?.response ?? {}
    status.value = { tone: 'text-danger', text: t(REASONS[data?.reason] ?? `labRun.problem.${PROBLEMS[code] ?? 'failed'}`) }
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
defineExpose({ pasteText, network, cableStatus: status, open, toggleCable })

// ocf-core's refusals that say more than their status.
const REASONS: Record<string, string> = { cable_cut_unsupported: 'labRun.rewiringUnsupported', internet_cut: 'labRun.problem.internetCut' }
const PROBLEMS: Record<number, string> = { 400: 'invalid', 403: 'forbidden', 404: 'notFound', 409: 'conflict', 502: 'unavailable' }
</script>

<style scoped>
.labinux-lab-run {
  display: grid;
  /* The map column carries its own width. */
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--spacing-sm);
  /* Fills the page's terminal column, as the console alone does. */
  flex: 1;
  min-height: 0;
}

/* The terminals alone. */
.labinux-lab-run.is-map-away {
  grid-template-columns: minmax(0, 1fr);
}

.labinux-lab-run-status {
  min-height: 1.5em;
  margin: 0;
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: var(--font-size-sm);
}

.labinux-lab-run-bar {
  display: flex;
  flex-wrap: wrap-reverse;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--spacing-sm);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

/* One line of tools; on a narrow column they go above the tabs, whole. */
.labinux-lab-run-tools {
  display: flex;
  flex-wrap: nowrap;
  white-space: nowrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) 0;
  font-size: var(--font-size-sm);
}

.labinux-lab-run-terminals {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.labinux-lab-run-console {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}
</style>
