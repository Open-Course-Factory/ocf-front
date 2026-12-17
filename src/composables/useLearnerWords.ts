/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * How the "En direct" page says where a learner is: the word and tone of their
 * state, why they are in it, and their step. Shared by the list, the screens
 * and the panel, which must say the same thing of the same learner.
 */
import { useTranslations } from './useTranslations'
import type { LearnerState, LiveRow } from './useClassLive'
import type { LearnerAssignmentProgress } from '../services/domain/scenario/teacherService'

/** From this many failed checks, the reason names them (ocf-core's LearnerStuckAttempts). */
const NAMED_ATTEMPTS = 3

const TONES = { help: 'danger', waiting: 'warning', away: 'muted', elsewhere: 'muted', working: 'success', done: 'success' } as const

/** "14 min", "1 h 05". */
export function spokenMinutes(seconds: number): string {
  const minutes = Math.max(0, Math.floor(seconds / 60))
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
}

const secondsBetween = (from?: string, to?: string) => (Date.parse(to ?? '') - Date.parse(from ?? '')) / 1000

export function useLearnerWords() {
  const { t } = useTranslations({
    en: {
      learnerWords: {
        state: { help: 'To help', waiting: 'Waiting', away: 'Absent', elsewhere: 'Elsewhere', working: 'Working', done: 'Finished' },
        stuck: '{time} on the step, {n} failed checks',
        silent: 'Nothing for {time}',
        setupFailed: 'The machine could not start',
        waits: 'Waits for step {step} to open',
        preparing: 'The machine is getting ready',
        justArrived: 'Just reached the step',
        onStep: '{time} on the step',
        finished: 'Finished',
        finishedIn: 'Finished in {time}',
        grade: 'grade {grade}%',
        noLab: 'On no lab of the class',
        onOtherLab: 'On the lab "{title}"',
        onMachine: 'On a machine, without a lab',
        leftAt: 'Left the lab at step {step}',
        gaveUp: 'Gave up the lab at step {step}',
        step: 'Step {step}/{total}',
        stepDone: 'Finished',
        stepNone: 'No step'
      }
    },
    fr: {
      learnerWords: {
        state: { help: 'À aider', waiting: 'En attente', away: 'Absent', elsewhere: 'Ailleurs', working: 'Avance', done: 'Terminé' },
        stuck: '{time} sur l\'étape, {n} essais ratés',
        silent: 'Rien depuis {time}',
        setupFailed: 'La machine n\'a pas pu démarrer',
        waits: 'Attend l\'ouverture de l\'étape {step}',
        preparing: 'La machine se prépare',
        justArrived: 'Vient d\'arriver sur l\'étape',
        onStep: '{time} sur l\'étape',
        finished: 'A fini le lab',
        finishedIn: 'A fini en {time}',
        grade: 'note {grade} %',
        noLab: 'N\'est sur aucun lab de la classe',
        onOtherLab: 'Sur le lab «\u00a0{title}\u00a0»',
        onMachine: 'Sur une machine, sans lab',
        leftAt: 'A quitté le lab à l\'étape {step}',
        gaveUp: 'A abandonné le lab à l\'étape {step}',
        step: 'Étape {step}/{total}',
        stepDone: 'Terminé',
        stepNone: 'Aucune étape'
      }
    }
  })

  const w = (key: string, params?: Record<string, unknown>) => t(`learnerWords.${key}`, params)

  const stateWord = (state: LearnerState) => w(`state.${state}`)
  const toneOf = (state: LearnerState) => TONES[state]
  /** Absent and finished: nothing is going on there. */
  const isOver = (state: LearnerState) => state === 'away' || state === 'done'

  function finished(lab: LearnerAssignmentProgress): string {
    const took = secondsBetween(lab.started_at, lab.completed_at)
    const how = took >= 0 ? w('finishedIn', { time: spokenMinutes(took) }) : w('finished')
    return lab.grade == null ? how : `${how}, ${w('grade', { grade: Math.round(lab.grade) })}`
  }

  function stuck(lab: LearnerAssignmentProgress, lastActivityAt: string | undefined, now: number): string {
    if (lab.session_status === 'setup_failed') return w('setupFailed')
    const onStep = spokenMinutes(lab.current_step_elapsed_seconds ?? 0)
    if (lab.failed_attempts >= NAMED_ATTEMPTS) return w('stuck', { time: onStep, n: lab.failed_attempts })
    const silence = (now - Date.parse(lastActivityAt ?? '')) / 1000
    return w('silent', { time: Number.isFinite(silence) ? spokenMinutes(silence) : onStep })
  }

  /** Why the learner is in their state. `now` is when the rows were read. */
  function reason(row: LiveRow, now: number): string {
    const lab = row.lab
    if (row.state === 'elsewhere') return row.elsewhereOn ? w('onOtherLab', { title: row.elsewhereOn }) : w('onMachine')
    if (!lab) return w('noLab')
    switch (row.state) {
      case 'help': return stuck(lab, row.lastActivityAt, now)
      case 'waiting': return w('waits', { step: lab.current_step_number + 1 })
      case 'done': return finished(lab)
      case 'away':
        if (lab.status === 'completed') return w('noLab')
        return w(lab.session_status === 'abandoned' ? 'gaveUp' : 'leftAt', { step: lab.current_step_number })
      default: {
        if (lab.session_status === 'provisioning') return w('preparing')
        const seconds = lab.current_step_elapsed_seconds ?? 0
        return seconds < 60 ? w('justArrived') : w('onStep', { time: spokenMinutes(seconds) })
      }
    }
  }

  function stepWord(row: LiveRow): string {
    if (row.state === 'done') return w('stepDone')
    if (!row.lab || row.lab.status === 'completed') return stateWord(row.state)
    if (row.lab.total_steps === 0) return w('stepNone')
    return w('step', { step: row.lab.current_step_number, total: row.lab.total_steps })
  }

  /** How much of the lab is behind them, in percent. */
  function percent(row: LiveRow): number {
    if (row.state === 'done') return 100
    if (!row.lab || row.lab.status === 'completed' || row.lab.total_steps === 0) return 0
    return Math.round(100 * Math.max(0, row.lab.current_step_number - 1) / row.lab.total_steps)
  }

  return { stateWord, toneOf, isOver, reason, stepWord, percent }
}
