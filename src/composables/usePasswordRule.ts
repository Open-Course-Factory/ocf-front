import { useTranslations } from './useTranslations'
import type { PasswordRuleKey } from '../utils/passwordConfirmation'

/**
 * The words of the one password rule (PASSWORD_RULES): each part, as the
 * checklist lists it, and the whole rule in one sentence, as an error says it
 * (ocf-core's `password_too_weak`). Every page reads the rule from here.
 * Call it in setup.
 */
export function usePasswordRule() {
  const { t } = useTranslations({
    en: {
      passwordRule: {
        length: 'at least 8 characters',
        uppercase: 'an uppercase letter',
        digit: 'a digit',
        sentence: 'The password needs at least 8 characters, an uppercase letter and a digit.'
      }
    },
    fr: {
      passwordRule: {
        length: '8 caractères au moins',
        uppercase: 'une majuscule',
        digit: 'un chiffre',
        sentence: 'Le mot de passe doit contenir 8 caractères au moins, une majuscule et un chiffre.'
      }
    }
  })

  return {
    rulePart: (key: PasswordRuleKey) => t(`passwordRule.${key}`),
    ruleSentence: () => t('passwordRule.sentence')
  }
}
