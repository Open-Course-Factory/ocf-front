/**
 * Stopping a lab run as one: every machine goes with it (ocf-core deletes the
 * whole run when any of its terminals is deleted). The run page and the
 * session list both offer it, with these words and this one decision.
 */
import { computed, type MaybeRefOrGetter, toValue } from 'vue'
import { useTranslations } from './useTranslations'
import { scenarioSessionService } from '../services/domain/scenario'
import { terminalService } from '../services/domain/terminal/terminalService'

export interface LabRunToStop {
  /** The scenario session of the run. */
  runId: string
  /** The run's main terminal, deleted when the run goes on after the stop. */
  terminalSessionId: string
  /** The machines' names, main one first. */
  machines: string[]
  completed: boolean
  /** Stopping ends the run (crash traps, an author's preview): it cannot be resumed. */
  endsHere: boolean
}

export function useLabRunStop(run: MaybeRefOrGetter<LabRunToStop | null>) {
  const { t } = useTranslations({
    en: {
      labRunStop: {
        stopLab: 'Stop the lab ({n} machines)',
        stopKeepingProgress: 'Stop the machines ({n}), keep my progress',
        stopLabTitle: 'Stop the lab?',
        endLab: 'End the lab',
        endLabBody: 'The {n} machines of the lab ({names}) will be deleted. Your result is kept.',
        stopLabBodyRebuild: 'The {n} machines of the lab ({names}) and everything you did on them will be deleted. Your progress is kept: when you resume, the machines are rebuilt at the step you reached.',
        stopLabBodyEnds: 'The {n} machines of the lab ({names}) and everything you did on them will be deleted. This run ends: it cannot be resumed.',
        hintKeeps: 'Your machines will be deleted. The steps you have validated will be kept, and the lab will be rebuilt at your step when you resume.',
        hintEnds: 'Your machines will be deleted and this run will end: it cannot be resumed.',
        hintCompleted: 'Your machines will be deleted. Your result will be kept.'
      }
    },
    fr: {
      labRunStop: {
        stopLab: 'Arrêter le lab ({n} machines)',
        stopKeepingProgress: 'Arrêter les machines ({n}), garder ma progression',
        stopLabTitle: 'Arrêter le lab ?',
        endLab: 'Terminer le lab',
        endLabBody: 'Les {n} machines du lab ({names}) seront supprimées. Votre résultat est conservé.',
        stopLabBodyRebuild: 'Les {n} machines du lab ({names}) et tout ce que vous y avez fait seront supprimés. Votre progression est conservée\u00a0: quand vous reprendrez, les machines seront recréées à l\'étape où vous en êtes.',
        stopLabBodyEnds: 'Les {n} machines du lab ({names}) et tout ce que vous y avez fait seront supprimés. Cette session prend fin\u00a0: elle ne pourra pas être reprise.',
        hintKeeps: 'Vos machines seront supprimées. Les étapes déjà validées seront conservées, et le lab sera reconstruit à votre étape quand vous reprendrez.',
        hintEnds: 'Vos machines seront supprimées et cette session prendra fin\u00a0: elle ne pourra pas être reprise.',
        hintCompleted: 'Vos machines seront supprimées. Votre résultat sera conservé.'
      }
    }
  })

  const machines = computed(() => {
    const names = toValue(run)?.machines ?? []
    return { n: names.length, names: names.join(', ') }
  })

  /** Stopping ends the attempt: the one case the page marks as dangerous. */
  const endsAttempt = computed(() => !!toValue(run)?.endsHere && !toValue(run)?.completed)

  const actionLabel = computed(() => {
    if (toValue(run)?.completed) return t('labRunStop.endLab')
    return t(endsAttempt.value ? 'labRunStop.stopLab' : 'labRunStop.stopKeepingProgress', { n: machines.value.n })
  })

  /** What the stop keeps and what it ends, for the button's tooltip. */
  const hint = computed(() => {
    if (toValue(run)?.completed) return t('labRunStop.hintCompleted')
    return t(endsAttempt.value ? 'labRunStop.hintEnds' : 'labRunStop.hintKeeps')
  })

  const title = computed(() => t('labRunStop.stopLabTitle'))

  const body = computed(() => {
    const current = toValue(run)
    if (current?.completed) return t('labRunStop.endLabBody', machines.value)
    return t(current?.endsHere ? 'labRunStop.stopLabBodyEnds' : 'labRunStop.stopLabBodyRebuild', machines.value)
  })

  /**
   * The abandon endpoint deletes the run's terminals itself, and keeps a
   * finished run's result; a run that goes on loses only its machines.
   */
  async function stop() {
    const current = toValue(run)
    if (!current) return
    if (current.endsHere || current.completed) {
      await scenarioSessionService.abandonSession(current.runId)
    } else {
      await terminalService.deleteSession(current.terminalSessionId)
    }
  }

  return { actionLabel, endsAttempt, hint, title, body, stop }
}
