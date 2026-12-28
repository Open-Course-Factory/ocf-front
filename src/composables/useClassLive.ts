/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Where each learner of a class is right now, for the "En direct" page: one
 * state per learner, in the order the trainer should go round, and how the
 * class spreads over the steps of each lab.
 *
 * Pure functions of GET /teacher/groups/:id/live-progress. Who is present, who
 * waits and who needs help is ocf-core's verdict: nothing is re-derived from
 * timestamps here, so this page and the classes list cannot disagree.
 */
import { computed, type Ref } from 'vue'
import type { LearnerAssignmentProgress, LearnerLiveProgress } from '../services/domain/scenario/teacherService'

export const ALL_LABS = 'all'

/** In the order the trainer goes round: who to look at first comes first. */
export const LEARNER_STATES = ['help', 'waiting', 'away', 'elsewhere', 'working', 'done'] as const
export type LearnerState = typeof LEARNER_STATES[number]

export interface LiveLab {
  id: string
  scenarioId: string
  title: string
  /** The learning path it belongs to, by its title; absent for a lab on its own. */
  path?: string
  deadline?: string
  totalSteps: number
  /** The step (1-based) the class is held before; absent when all are open. */
  stepGate?: number
  /** How many learners are on it now. */
  present: number
}

export interface LiveRow {
  userId: string
  name: string
  state: LearnerState
  /** The lab the state is about; null for a learner who opened none, or is on something else. */
  lab: LearnerAssignmentProgress | null
  /** For a learner elsewhere, the lab they are on; absent on a machine without a lab. */
  elsewhereOn?: string
  lastActivityAt?: string
  /** The machine to look at: the lab's, or whatever they have running. */
  terminalId?: string
  /** The labs of the class they never opened: what can be started for them. */
  unopened: LearnerAssignmentProgress[]
}

export interface LabTrack {
  lab: LiveLab
  /** The steps somebody is on, in order. */
  stops: { step: number, count: number, needsHelp: boolean }[]
  done: number
}

function stateOn(lab: LearnerAssignmentProgress): LearnerState {
  if (lab.status === 'completed') return 'done'
  if (lab.session_status === 'setup_failed') return 'help'
  if (lab.session_status === 'provisioning') return 'working'
  if (!lab.present) return 'away'
  if (lab.needs_help) return 'help'
  return lab.waiting_at_gate ? 'waiting' : 'working'
}

const isOpened = (lab: LearnerAssignmentProgress) => lab.status !== 'not_started'

/** The lab a learner is on: the one whose machine they opened last, if they have two. */
function currentLab(learner: LearnerLiveProgress): LearnerAssignmentProgress | null {
  const underWay = learner.assignments.filter(lab => !['away', 'done'].includes(stateOn(lab)))
  return underWay.find(lab => lab.terminal_session_id && lab.terminal_session_id === learner.terminal_session_id)
    ?? underWay[0]
    ?? null
}

type Standing = Pick<LiveRow, 'state' | 'lab' | 'elsewhereOn'>

function standingOnAllLabs(learner: LearnerLiveProgress): Standing {
  const lab = currentLab(learner)
  if (lab) return { state: stateOn(lab), lab }
  // Still on a lab of the class they have finished.
  const finished = learner.assignments.find(entry => entry.status === 'completed' && entry.scenario_id === learner.current_lab?.scenario_id)
  if (finished) return { state: 'done', lab: finished }
  const last = [...learner.assignments].reverse().find(isOpened) ?? null
  const allDone = last !== null && learner.assignments.every(entry => entry.status === 'completed')
  if (allDone) return { state: 'done', lab: last }
  if (learner.connected) return { state: 'elsewhere', lab: null, elsewhereOn: learner.current_lab?.title }
  return { state: 'away', lab: last }
}

/** Off the chosen lab but at work on something else is not absent. */
function standingOnLab(learner: LearnerLiveProgress, lab: LearnerAssignmentProgress): Standing {
  const state = stateOn(lab)
  if (state !== 'away') return { state, lab }
  const other = currentLab(learner)
  return other || learner.connected
    ? { state: 'elsewhere', lab, elsewhereOn: other?.scenario_title ?? learner.current_lab?.title }
    : { state, lab }
}

export function useClassLive(learners: Ref<LearnerLiveProgress[]>, chosenLabId: Ref<string>) {
  // Every learner carries every lab of the class, so the first one names them all.
  const labs = computed<LiveLab[]>(() => (learners.value[0]?.assignments ?? []).map(lab => ({
    id: lab.assignment_id,
    scenarioId: lab.scenario_id,
    title: lab.scenario_title,
    path: lab.learning_path_title,
    deadline: lab.deadline,
    totalSteps: lab.total_steps,
    stepGate: lab.step_gate,
    present: entriesOf(lab.assignment_id).filter(entry => entry.present).length
  })))

  // A lab withdrawn between two refreshes must not leave an empty page.
  const chosenLab = computed(() => labs.value.find(lab => lab.id === chosenLabId.value) ?? null)

  function entriesOf(labId: string): LearnerAssignmentProgress[] {
    return learners.value.flatMap(learner => learner.assignments.filter(lab => lab.assignment_id === labId && isOpened(lab)))
  }

  function nameOf(learner: LearnerLiveProgress): string {
    return learner.user_name || learner.user_email || learner.user_id
  }

  const openedChosenLab = (learner: LearnerLiveProgress) =>
    learner.assignments.find(lab => lab.assignment_id === chosenLab.value?.id && isOpened(lab))

  const rows = computed<LiveRow[]>(() => learners.value
    .flatMap(learner => {
      const common = {
        userId: learner.user_id,
        name: nameOf(learner),
        lastActivityAt: learner.last_activity_at,
        unopened: learner.assignments.filter(lab => !isOpened(lab))
      }
      if (!chosenLab.value) {
        const standing = standingOnAllLabs(learner)
        return [{ ...common, ...standing, terminalId: standing.lab?.terminal_session_id ?? learner.terminal_session_id }]
      }
      const lab = openedChosenLab(learner)
      return lab ? [{ ...common, ...standingOnLab(learner, lab), terminalId: lab.terminal_session_id }] : []
    })
    .sort(inRoundOrder))

  /** With a lab chosen, the learners who have not opened it. */
  const missing = computed(() =>
    chosenLab.value ? learners.value.filter(learner => !openedChosenLab(learner)).map(nameOf).sort((a, b) => a.localeCompare(b)) : []
  )

  const counts = computed(() => Object.fromEntries(
    LEARNER_STATES.map(state => [state, rows.value.filter(row => row.state === state).length])
  ) as Record<LearnerState, number>)

  const tracks = computed<LabTrack[]>(() =>
    (chosenLab.value ? [chosenLab.value] : labs.value.filter(lab => lab.present > 0)).map(lab => {
      const entries = entriesOf(lab.id).filter(entry => entry.session_status !== 'abandoned')
      const onSteps = entries.filter(entry => entry.status !== 'completed')
      const steps = [...new Set(onSteps.map(entry => entry.current_step_number))].sort((a, b) => a - b)
      return {
        lab,
        stops: steps.map(step => {
          const here = onSteps.filter(entry => entry.current_step_number === step)
          return { step, count: here.length, needsHelp: here.some(entry => stateOn(entry) === 'help') }
        }),
        done: entries.length - onSteps.length
      }
    })
  )

  return { labs, chosenLab, rows, missing, counts, tracks }
}

/** By state, then the longest stuck first, then by name so equal rows keep their place. */
function inRoundOrder(a: LiveRow, b: LiveRow): number {
  const stuckFor = (row: LiveRow) => row.state === 'help' ? row.lab?.current_step_elapsed_seconds ?? 0 : 0
  return LEARNER_STATES.indexOf(a.state) - LEARNER_STATES.indexOf(b.state)
    || stuckFor(b) - stuckFor(a)
    || a.name.localeCompare(b.name)
}
