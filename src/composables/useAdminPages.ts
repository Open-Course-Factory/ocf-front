/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

import { computed } from 'vue'
import {
  Activity, Boxes, BrushCleaning, Building2, CalendarDays, ChartColumn, CirclePlay, Cpu, CreditCard, FileCode, Flag,
  FlaskConical, FolderTree, HeartPulse, Layers, Lightbulb, ListOrdered, Mail, MailCheck, MessageSquareMore, Network,
  Palette, Receipt, Route, ScrollText, Server, ShieldUser, SlidersHorizontal, Tag, Tags, Trophy, UserCog, Users, Waypoints
} from 'lucide-vue-next'
import { useTranslations } from './useTranslations'
import type { MenuCategory } from './useMenuCategories'

// [route, key, icon], in the board's order (#460, decision 2).
const SECTIONS = [
  ['billing', CreditCard, [
    ['/admin/subscription-plans', 'plans', Tags],
    ['/admin/plan-health', 'planHealth', HeartPulse],
    ['/admin/invoices', 'invoices', Receipt],
    ['/admin/invoice-cleanup', 'invoiceCleanup', BrushCleaning]
  ]],
  ['accounts', UserCog, [
    ['/admin/users', 'users', UserCog],
    ['/admin/organizations', 'organizations', Building2],
    ['/admin/security', 'security', ShieldUser]
  ]],
  ['machines', Server, [
    ['/admin/terminal-metrics', 'terminalBackends', Server],
    ['/admin/infrastructure', 'infrastructure', Network],
    ['/admin/distribution-catalog', 'distributions', Layers],
    ['/admin/machine-template-categories', 'templateCategories', FolderTree],
    ['/admin/unkernel', 'unkernel', Cpu],
    ['/admin/local-machine-relay-pools', 'relayPools', Boxes],
    ['/admin/local-machine-relays', 'relays', Waypoints],
    ['/admin/local-machine-relay-connections', 'relayConnections', ScrollText]
  ]],
  // The labs keep the code's word for them as their key (`scenarios`), like the main menu.
  ['scenarios', FlaskConical, [
    ['/admin/labs', 'labs', FlaskConical],
    ['/admin/lab-tags', 'labTags', Tag],
    ['/admin/learning-paths', 'learningPaths', Route],
    ['/admin/lab-health', 'labHealth', HeartPulse],
    ['/admin/lab-steps', 'labSteps', ListOrdered],
    ['/admin/lab-step-hints', 'labHints', Lightbulb],
    ['/admin/lab-sessions', 'labSessions', CirclePlay],
    ['/admin/project-files', 'projectFiles', FileCode]
  ]],
  ['challenges', Trophy, [
    ['/admin/challenges', 'challengeSchedule', CalendarDays],
    ['/admin/challenge-labs', 'challengeLabs', FlaskConical],
    ['/admin/challenge-subscribers', 'challengeSubscribers', Users],
    ['/admin/challenge-mailings', 'challengeMailings', MailCheck],
    ['/admin/challenge-stats', 'challengeStats', ChartColumn]
  ]],
  ['platform', SlidersHorizontal, [
    ['/admin/branding', 'branding', Palette],
    ['/admin/platform-settings', 'platformSettings', SlidersHorizontal],
    ['/admin/feedback-settings', 'feedbackSettings', MessageSquareMore],
    ['/admin/email-templates', 'emailTemplates', Mail]
  ]],
  ['monitoring', Activity, [
    ['/admin/observability', 'observability', HeartPulse],
    ['/debug/feature-flags', 'featureFlags', Flag],
    ['/debug/design-system', 'designSystem', Palette]
  ]]
] as const

/**
 * Every admin page, in sections, with one sentence each: the admin menu lists
 * them, and the dashboard shows the same list with the sentences (#460,
 * decision 3). Add a page here and both follow.
 */
export function useAdminPages() {
  const { t } = useTranslations({
    en: {
      adminPages: {
        sections: {
          billing: 'Billing', accounts: 'Accounts', machines: 'Machines', scenarios: 'Labs',
          challenges: 'Challenges', platform: 'Platform', monitoring: 'Monitoring'
        },
        pages: {
          plans: { name: 'Plans', about: 'Create and edit the plans offered to customers.' },
          planHealth: { name: 'Plan health', about: 'Spot the plans that cannot start any machine.' },
          invoices: { name: 'Invoices', about: 'Read every invoice of the platform.' },
          invoiceCleanup: { name: 'Invoice cleanup', about: 'Void or write off old unpaid invoices.' },
          users: { name: 'Users', about: 'Manage accounts and act on behalf of a user.' },
          organizations: { name: 'Organizations', about: 'Set the plan and the backends of each organization.' },
          security: { name: 'Security', about: 'Read the access rules and the rights of a user.' },
          terminalBackends: { name: 'Terminal backends', about: 'Follow the servers\' load and choose the default one.' },
          infrastructure: { name: 'Infrastructure', about: 'Open the Incus interface of a backend.' },
          distributions: { name: 'Distributions', about: 'Choose the systems offered when a machine starts.' },
          templateCategories: { name: 'Template categories', about: 'Sort the machine templates into categories.' },
          unkernel: { name: 'unkernel integration', about: 'Set how machines start in the browser.' },
          relayPools: { name: 'Relay pools', about: 'Group the relays of the local machines.' },
          relays: { name: 'Relays', about: 'Manage the relays of the local machines.' },
          relayConnections: { name: 'Relay connections', about: 'Follow the connections the relays open.' },
          labs: { name: 'Labs', about: 'Manage every lab of the platform.' },
          labTags: { name: 'Lab tags', about: 'Choose the tags authors give their labs, and their colours.' },
          learningPaths: { name: 'Learning paths', about: 'Put labs in the order learners play them.' },
          labHealth: { name: 'Lab health', about: 'Spot the labs that cannot start.' },
          labSteps: { name: 'Steps', about: 'Edit the steps of the labs.' },
          labHints: { name: 'Hints', about: 'Edit the hints of the steps.' },
          labSessions: { name: 'Sessions', about: 'Follow the lab sessions.' },
          projectFiles: { name: 'Project files', about: 'Manage the files attached to the labs.' },
          challengeSchedule: { name: 'Schedule', about: 'Schedule the public challenges.' },
          challengeLabs: { name: 'Challenge labs', about: 'Choose the labs offered as challenges.' },
          challengeSubscribers: { name: 'Subscribers', about: 'Read who signed up for the challenges.' },
          challengeMailings: { name: 'Mails sent', about: 'Read the challenges\' mails again.' },
          challengeStats: { name: 'Statistics', about: 'Follow how many people play the challenges.' },
          branding: { name: 'Identity', about: 'Change the name, the logo and the colours.' },
          platformSettings: { name: 'Settings', about: 'Turn on or set the platform\'s options.' },
          feedbackSettings: { name: 'User feedback', about: 'Set the feedback form.' },
          emailTemplates: { name: 'Mail templates', about: 'Edit the mails Labinux sends.' },
          observability: { name: 'Observability', about: 'Count the failures of Stripe, the labs and the hooks.' },
          featureFlags: { name: 'Feature flags', about: 'Turn a feature on for some accounts.' },
          designSystem: { name: 'Design system', about: 'Check the colours and the components.' }
        }
      }
    },
    fr: {
      adminPages: {
        sections: {
          billing: 'Facturation', accounts: 'Comptes', machines: 'Machines', scenarios: 'Labs',
          challenges: 'Défis', platform: 'Plateforme', monitoring: 'Surveillance'
        },
        pages: {
          plans: { name: 'Plans', about: 'Créer et modifier les plans proposés aux clients.' },
          planHealth: { name: 'Santé des plans', about: 'Repérer les plans qui ne peuvent lancer aucune machine.' },
          invoices: { name: 'Factures', about: 'Consulter toutes les factures de la plateforme.' },
          invoiceCleanup: { name: 'Nettoyage des factures', about: 'Annuler ou classer les vieilles factures impayées.' },
          users: { name: 'Utilisateurs', about: 'Gérer les comptes et agir au nom d\'un utilisateur.' },
          organizations: { name: 'Organisations', about: 'Régler le plan et les backends de chaque organisation.' },
          security: { name: 'Sécurité', about: 'Lire les règles d\'accès et les droits d\'un utilisateur.' },
          terminalBackends: { name: 'Backends de terminaux', about: 'Suivre la charge des serveurs et choisir celui par défaut.' },
          infrastructure: { name: 'Infrastructure', about: 'Ouvrir l\'interface Incus d\'un backend.' },
          distributions: { name: 'Distributions', about: 'Choisir les systèmes proposés au démarrage d\'une machine.' },
          templateCategories: { name: 'Catégories de templates', about: 'Ranger les templates de machines par catégorie.' },
          unkernel: { name: 'Intégration unkernel', about: 'Régler le démarrage des machines dans le navigateur.' },
          relayPools: { name: 'Groupes de relais', about: 'Regrouper les relais des machines locales.' },
          relays: { name: 'Relais', about: 'Gérer les relais des machines locales.' },
          relayConnections: { name: 'Connexions des relais', about: 'Suivre les connexions ouvertes par les relais.' },
          labs: { name: 'Labs', about: 'Gérer tous les labs de la plateforme.' },
          labTags: { name: 'Tags des labs', about: 'Choisir les tags que les auteurs donnent à leurs labs, et leurs couleurs.' },
          learningPaths: { name: 'Parcours', about: 'Ranger des labs dans l\'ordre où les apprenants les font.' },
          labHealth: { name: 'Santé des labs', about: 'Repérer les labs qui ne peuvent pas démarrer.' },
          labSteps: { name: 'Étapes', about: 'Modifier les étapes des labs.' },
          labHints: { name: 'Indices', about: 'Modifier les indices des étapes.' },
          labSessions: { name: 'Sessions', about: 'Suivre les sessions de lab.' },
          projectFiles: { name: 'Fichiers de projet', about: 'Gérer les fichiers joints aux labs.' },
          challengeSchedule: { name: 'Calendrier', about: 'Programmer les défis publics.' },
          challengeLabs: { name: 'Labs de défi', about: 'Choisir les labs proposés en défi.' },
          challengeSubscribers: { name: 'Abonnés', about: 'Consulter les personnes inscrites aux défis.' },
          challengeMailings: { name: 'Mails envoyés', about: 'Relire les mails des défis.' },
          challengeStats: { name: 'Statistiques', about: 'Suivre la participation aux défis.' },
          branding: { name: 'Identité', about: 'Changer le nom, le logo et les couleurs.' },
          platformSettings: { name: 'Réglages', about: 'Activer ou régler les options de la plateforme.' },
          feedbackSettings: { name: 'Avis des utilisateurs', about: 'Régler le formulaire d\'avis.' },
          emailTemplates: { name: 'Modèles de mail', about: 'Modifier les mails envoyés par Labinux.' },
          observability: { name: 'Observabilité', about: 'Compter les échecs de Stripe, des labs et des hooks.' },
          featureFlags: { name: 'Feature flags', about: 'Activer une fonction pour certains comptes.' },
          designSystem: { name: 'Design system', about: 'Vérifier les couleurs et les composants.' }
        }
      }
    }
  })

  const sections = computed<MenuCategory[]>(() => SECTIONS.map(([key, icon, pages]) => ({
    key,
    label: t(`adminPages.sections.${key}`),
    icon,
    items: pages.map(([route, page, pageIcon]) => ({
      route,
      label: t(`adminPages.pages.${page}.name`),
      description: t(`adminPages.pages.${page}.about`),
      icon: pageIcon
    }))
  })))

  return { sections }
}
