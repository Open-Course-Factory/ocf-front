/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A lab's difficulty in words, for a lab row and a poster alike. '' for a lab
 * without one, or with a level this front does not know.
 */
import { useTranslations } from './useTranslations'

const LEVELS = ['beginner', 'intermediate', 'advanced']

export function useLabDifficulty() {
  const { t } = useTranslations({
    en: { labDifficulty: { beginner: 'beginner', intermediate: 'intermediate', advanced: 'advanced' } },
    fr: { labDifficulty: { beginner: 'débutant', intermediate: 'intermédiaire', advanced: 'avancé' } }
  })
  return (difficulty?: string): string => LEVELS.includes(difficulty ?? '') ? t(`labDifficulty.${difficulty}`) : ''
}
