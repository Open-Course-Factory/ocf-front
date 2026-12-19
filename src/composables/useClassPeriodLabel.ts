import { useTranslations } from './useTranslations'
import { useFormatters } from './useFormatters'
import { classPeriod } from '../utils/classPhase'
import type { ClassGroup } from '../types/group'

/** "du 05/01/2027 au 09/01/2027": a class's first and last course days, or '' without them. */
export function useClassPeriodLabel() {
  const { t } = useTranslations({
    en: { classPeriod: { label: 'from {first} to {last}' } },
    fr: { classPeriod: { label: 'du {first} au {last}' } },
  })
  const { formatDate } = useFormatters()

  const periodLabel = (group: Pick<ClassGroup, 'course_days'>) => {
    const period = classPeriod(group)
    return period ? t('classPeriod.label', { first: formatDate(period.first), last: formatDate(period.last) }) : ''
  }

  return { periodLabel }
}
