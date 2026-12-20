/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * How a lab's last run ended, in words: finished with its grade, or cut short,
 * or given up. For a lab row in "Mes labs" and a poster of the welcome page alike.
 */
import { publishedGrade } from './useMyLabs'
import { useFormatters } from './useFormatters'
import { useTranslations } from './useTranslations'
import type { MyScenarioSession } from '../services/domain/scenario'

export function useRunOutcome() {
  const { formatDate } = useFormatters()
  const { t } = useTranslations({
    en: {
      runOutcome: {
        finishedOn: 'Finished on {date}',
        handedIn: 'Handed in on {date}',
        gradeComes: 'your trainer will publish your grade',
        grade: 'grade {grade}%',
        bestGrade: 'best grade {grade}%',
        stopped: 'your last attempt was cut short',
        givenUp: 'you gave up your last attempt'
      }
    },
    fr: {
      runOutcome: {
        finishedOn: 'Terminé le {date}',
        handedIn: 'Rendu le {date}',
        gradeComes: 'votre formateur publiera votre note',
        grade: 'note {grade} %',
        bestGrade: 'meilleure note {grade} %',
        stopped: 'votre dernier essai a été interrompu',
        givenUp: 'vous avez abandonné votre dernier essai'
      }
    }
  })

  const gradeWords = (grade: number) => t('runOutcome.grade', { grade: Math.round(grade) })

  /** A completed run: when, and its grade, or that the trainer will publish it; the best grade when it beats this one. */
  function finishedWords(run: MyScenarioSession, bestGrade: number | null): string[] {
    const date = formatDate(run.completed_at, '')
    if (run.grade_withheld) return [date && t('runOutcome.handedIn', { date }), t('runOutcome.gradeComes')]
    const grade = publishedGrade(run)
    return [
      date && t('runOutcome.finishedOn', { date }),
      grade === null ? '' : gradeWords(grade),
      bestGrade !== null && Math.round(bestGrade) > Math.round(grade ?? -1) ? t('runOutcome.bestGrade', { grade: Math.round(bestGrade) }) : ''
    ]
  }

  /** A run that did not finish: given up, or cut short. */
  const unfinishedWords = (run: MyScenarioSession) => t(run.status === 'abandoned' ? 'runOutcome.givenUp' : 'runOutcome.stopped')

  return { gradeWords, finishedWords, unfinishedWords }
}
