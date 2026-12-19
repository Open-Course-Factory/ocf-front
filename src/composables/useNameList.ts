import { useTranslations } from './useTranslations'

/** "a", "a et b", "a, b et c": names in a sentence (Intl.ListFormat is past our ES2020 lib). */
export function useNameList() {
  const { t } = useTranslations({
    en: { nameList: { and: 'and' } },
    fr: { nameList: { and: 'et' } },
  })

  function nameList(names: string[]): string {
    if (names.length < 2) return names.join('')
    return `${names.slice(0, -1).join(', ')} ${t('nameList.and')} ${names[names.length - 1]}`
  }

  return { nameList }
}
