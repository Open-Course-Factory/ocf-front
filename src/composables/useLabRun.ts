/**
 * What a page follows of the run it shows, whoever plays it: an account or a
 * visitor. The page reads the run its own way (by its terminal, or with a
 * visitor's token) and hands each answer to take(); the rest is the same:
 * the status, the lab, the console, the preparation and the machine's life.
 */
import { computed, onBeforeUnmount, reactive, ref, shallowRef, watch } from 'vue'
import { describeRun } from '../services/domain/terminal/runDescriptor'
import { orderedMachines } from '../utils/labRun'
import { useLabPreparation } from './useLabPreparation'
import { useRunRuntime, type RunPage } from './useRunRuntime'
import type { ScenarioSessionInfo } from '../services/domain/scenario/scenarioSessionService'
import type { ConsoleRoute, RunDescriptorFields } from '../types/runRuntime'

export interface LabRunOptions {
  /** The run's terminal this page opens on, '' until it knows it. */
  terminal: () => string
  page: RunPage
  /** What the terminal's own record says runs it, for a page that has it. */
  described?: () => RunDescriptorFields | null | undefined
  /** When this browser asked the run's launch: its preparation counts from there. */
  askedAt?: number
}

export type LabRun = ReturnType<typeof useLabRun>

export function useLabRun({ terminal, page, described, askedAt }: LabRunOptions) {
  const info = shallowRef<ScenarioSessionInfo | null>(null)
  const id = ref<string | null>(null)
  const status = ref<string | null>(null)
  const phase = ref('')

  // What runs the machine, as ocf-core says. Until the run is found,
  // describeRun answers from the terminal's id.
  const consoleRoute = ref<ConsoleRoute>()
  const descriptor = computed(() => {
    const said = described?.() ?? info.value
    return describeRun(terminal(), { runtime: said?.runtime, capabilities: said?.capabilities, console: consoleRoute.value })
  })
  // The machine's lifecycle, the same calls whatever runs it.
  const runtime = useRunRuntime(terminal, () => descriptor.value, page)
  watch(() => (terminal() ? id.value : null), runId => {
    if (runId) runtime.start(runId)
  }, { immediate: true })

  // A lab of several machines. A run that shows no machine (machine_display
  // "none", a lab of quizzes only) keeps its console mounted for the run's
  // lifecycle, hidden; of a lab of several, it describes the main one only.
  const lab = computed(() => info.value?.lab ?? null)
  const machineNames = computed(() => (lab.value ? orderedMachines(lab.value).map(m => m.name) : []))
  const machineHidden = computed(() => !!info.value && !lab.value && info.value.machine_display === 'none')

  // What the launch or the rebuild is doing on each machine, as ocf-core last
  // said; a launch that failed keeps it, with the machine that did.
  const preparation = useLabPreparation(info, askedAt)
  const isProvisioning = computed(() => status.value === 'provisioning')
  const isBuilding = computed(() => !!preparation.value || (isProvisioning.value && !!phase.value))
  // No console on a machine being built, nor on those of a launch that failed.
  const consoleHeld = computed(() => isProvisioning.value || !!preparation.value)

  // A step change made from the page is the panel's to show, with its own
  // "preparing the next step" state, and the console stays usable: once the
  // panel reports, the phase ocf-core gives no longer applies.
  let panelReportsStatus = false
  function follow(reported: string) {
    panelReportsStatus = true
    status.value = reported
    phase.value = ''
  }

  /** The run as ocf-core just answered it. */
  async function take(read: ScenarioSessionInfo) {
    info.value = read
    id.value = read.id
    status.value = read.status
    phase.value = panelReportsStatus ? '' : read.provisioning_phase || ''
    if (read.terminal_session_id === terminal()) consoleRoute.value = read.console
    await runtime.boot(read)
  }

  let nextRead: ReturnType<typeof setTimeout> | null = null
  function readAgainIn(ms: number, read: () => void) {
    if (nextRead) return
    nextRead = setTimeout(() => {
      nextRead = null
      read()
    }, ms)
  }
  onBeforeUnmount(() => { if (nextRead) clearTimeout(nextRead) })

  return reactive({
    info, id, status, phase, lab, machineNames, machineHidden, descriptor, preparation, isProvisioning, isBuilding, consoleHeld,
    /** The page's machine shows a desktop rather than a console. */
    desktop: runtime.desktop,
    /** What ended this page's part in the run: open in another tab, unable to boot, dead. */
    ended: runtime.ended,
    take, follow, readAgainIn
  })
}
