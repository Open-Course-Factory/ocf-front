/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A lab's subject in words, for a poster and the lab editor alike. '' for a lab
 * without one, or with a subject this front does not know.
 */
import { LAB_SUBJECTS } from '../components/Showcase/posterPalette'
import { useTranslations } from './useTranslations'

export function useLabSubject() {
  const { t } = useTranslations({
    en: { labSubject: { linux: 'Linux and shell', sysadmin: 'System administration', network: 'Networking', containers: 'Containers', programming: 'Programming', security: 'Security' } },
    fr: { labSubject: { linux: 'Linux et shell', sysadmin: 'Administration système', network: 'Réseau', containers: 'Conteneurs', programming: 'Programmation', security: 'Sécurité' } }
  })
  return (subject?: string): string => (LAB_SUBJECTS as readonly string[]).includes(subject ?? '') ? t(`labSubject.${subject}`) : ''
}
