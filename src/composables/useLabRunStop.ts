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
        stopLabTitle: 'Stop the lab?',
        endLab: 'End the lab',
        endLabBody: 'The {n} machines of the lab ({names}) will be deleted. Your result is kept.',
        stopLabBodyRebuild: 'The {n} machines of the lab ({names}) and everything you did on them will be deleted. When you resume, the lab is rebuilt from the start.',
        stopLabBodyEnds: 'The {n} machines of the lab ({names}) and everything you did on them will be deleted. This run ends: it cannot be resumed.'
      }
    },
    fr: {
      labRunStop: {
        stopLab: 'Arrêter le lab ({n} machines)',
        stopLabTitle: 'Arrêter le lab ?',
        endLab: 'Terminer le lab',
        endLabBody: 'Les {n} machines du lab ({names}) seront supprimées. Votre résultat est conservé.',
        stopLabBodyRebuild: 'Les {n} machines du lab ({names}) et tout ce que vous y avez fait seront supprimés. Quand vous reprendrez, le lab sera reconstruit depuis le début.',
        stopLabBodyEnds: 'Les {n} machines du lab ({names}) et tout ce que vous y avez fait seront supprimés. Cette session prend fin : elle ne pourra pas être reprise.'
      }
    }
  })

  const machines = computed(() => {
    const names = toValue(run)?.machines ?? []
    return { n: names.length, names: names.join(', ') }
  })

  const actionLabel = computed(() =>
    toValue(run)?.completed ? t('labRunStop.endLab') : t('labRunStop.stopLab', { n: machines.value.n }))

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

  return { actionLabel, title, body, stop }
}
