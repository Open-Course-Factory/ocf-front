/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Why a lab cannot start, in the learner's words, and whether this browser can
 * run the ones that run in it.
 */
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useTranslations } from './useTranslations'
import { computerGiBNeeded, localMachineUnavailable } from '../services/domain/terminal/localMachineFit'
import { useSubscriptionsStore } from '../stores/subscriptions'
import { plansFor } from '../router/accountRoutes'
import { isAssignedSubscription } from '../utils/subscriptionHelpers'
import { SUPPORT_EMAIL } from '../config/contact'
import type { AvailableScenario } from '../services/domain/scenario'

// A lab whose machine would run in this browser, judged by this browser
// (plan rule 7: never a silent fallback). Where the run goes when this browser
// cannot take it is ocf-core's call, sent as browser_fallback (ocf-core#708,
// next to ScenarioMachine in runMachine.go): to a container, and the card
// loses what it says of a machine in the browser, or nowhere, and the card
// gives the reason the launch would get.
export function withThisBrowser(scenario: AvailableScenario): AvailableScenario {
  if (!scenario.launchable || scenario.machine !== 'local') return scenario
  const unavailable = localMachineUnavailable(scenario.local_machine_memory_mib)
  if (!unavailable) return scenario
  if (browserFallback(scenario) === 'server') {
    return { ...scenario, machine: 'incus', machine_reason: undefined, local_machine_memory_mib: undefined, local_machine_unavailable: unavailable }
  }
  return { ...scenario, launchable: false, block_reason: refusalWithoutBrowser(scenario), local_machine_unavailable: unavailable }
}

// An older core sends no browser_fallback: a By account lab then always went
// to a container, and a card without machine_setting is taken for Local, the
// safe side.
function browserFallback(scenario: AvailableScenario): 'server' | 'none' {
  return scenario.browser_fallback ?? (scenario.machine_setting === 'by_account' ? 'server' : 'none')
}

// What ocf-core answers the launch (RunMachine): a By account lab with nowhere
// to go is one the plan keeps in the browser, so a paid plan would run it.
function refusalWithoutBrowser(scenario: AvailableScenario): string {
  return scenario.machine_setting === 'by_account' ? 'needs_paid_plan_or_device' : 'local_machine_unavailable'
}

/** What a person can do about a lab they cannot launch: a link to follow. */
export interface LabAction {
  label: string
  to: RouteLocationRaw
}

// ocf-core's reasons for a lab its own settings keep in the browser, though
// it can only run on a server (machineBlockReason, scenarioLaunchController).
// needs_container is what older cores send for all of them, and the reason
// left for a lab that tests crashes on purpose.
export const NEEDS_SERVER_REASONS = ['exam_needs_server', 'lab_too_big_for_browser', 'machine_needs_server', 'needs_container']

export function isNeedsServerReason(reason: string | undefined): boolean {
  return !!reason && NEEDS_SERVER_REASONS.includes(reason)
}

// A lab already running is not unavailable: it waits for its learner.
export function isBlocked(scenario: AvailableScenario): boolean {
  return !scenario.launchable && scenario.block_reason !== 'session_exists'
}

export function useLabAvailability() {
  const subscriptionsStore = useSubscriptionsStore()
  const isAssigned = computed(() => isAssignedSubscription(subscriptionsStore.currentSubscription))
  const { t } = useTranslations({
    en: {
      labAvailability: {
        labels: {
          budget_exhausted: 'Budget used up',
          size_over_plan: 'Plan too small',
          plan: 'Plan too small',
          no_distribution: 'No machine',
          server_not_allowed: 'Server not allowed',
          memory: 'Not enough memory',
          device: 'Computer needed',
          browser: 'Browser not supported',
          exam_needs_server: 'Exam',
          lab_too_big_for_browser: 'Too many machines',
          machine_needs_server: 'Virtual machine',
          needs_container: 'Server needed',
          servers_required: 'Servers only',
          needs_paid_plan: 'Paid plan',
          desktop_unavailable: 'No desktop',
          exam_already_submitted: 'Exam handed in',
          declared_image_unavailable: 'Image missing',
          offline: 'Offline'
        },
        unavailableNoDistribution: 'No compatible machine available for this lab.',
        unavailableOffline: 'The required server is currently offline.',
        unavailableExamSubmitted: 'You have already handed in this exam.',
        unavailableImage: 'The machine image this lab needs is not available.',
        unavailablePlan: 'The required machine size is not included in your current plan.',
        unavailablePlanHint: 'Upgrade your plan to access larger machines.',
        unavailableOfflineHint: 'The required machines may be temporarily offline. Try again later.',
        unavailableNoDistributionHint: 'Contact your administrator to configure compatible machines.',
        unavailableServerNotAllowed: 'The server chosen for this lab is not available to you.',
        unavailableServerNotAllowedHint: 'Ask your trainer to choose another server, or Automatic.',
        unavailableComputer: 'This lab runs in your browser and needs a computer with at least {gb} GB of RAM. Your computer has less.',
        unavailableComputerHint: 'Use a computer with more memory.',
        unavailableBrowser: 'This lab runs in your browser, which cannot start its machine.',
        unavailableBrowserHint: 'Use Chrome or Edge 137 or later, or Firefox 153 or later.',
        unavailableDevice: 'This lab runs in your browser, and the browser on this phone or tablet cannot start its machine.',
        unavailableDeviceHint: 'Use a computer.',
        needsServer: {
          exam_needs_server: 'This lab contains an exam, and an exam always runs on our servers so that the grade stays reliable.',
          lab_too_big_for_browser: 'This lab has too many machines, switches or cables to run in the browser.',
          machine_needs_server: 'One of this lab\'s machines is a virtual machine or has extra disks, and the browser cannot run it.',
          needs_container: 'This lab needs a server and cannot run in the browser.',
          tellTrainer: 'Tell your trainer: the lab must be set to run on our servers.',
          tellUs: 'Write to us at {email}: the lab must be set to run on our servers.'
        },
        unavailableServersRequired: 'Your organization runs its labs on the servers only, and this lab runs in the browser.',
        unavailablePaidPlan: 'With the free plan, your labs run in your browser. This lab needs a machine on our servers.',
        unavailablePaidPlanHint: 'Switch to a paid plan to run it.',
        unavailablePaidPlanOrDevice: 'This browser cannot start this lab\'s machine.',
        unavailablePaidPlanOrDeviceHint: 'Open it on a computer with more memory and Chrome, Edge or Firefox, or switch to a paid plan to run it on our servers.',
        unavailableDesktop: 'This lab needs its Linux desktop, which cannot open for you: the lab would run on a server, or desktops are switched off on this platform.',
        unavailableAskTrainer: 'Ask your trainer.',
        unavailableBudget: 'Your resource budget is fully used by your current sessions.',
        unavailableBudgetHint: 'Stop a running session to free capacity, or upgrade your plan.',
        unavailableSize: 'This lab\'s machines together need more than your plan allows.',
        unavailableSizeHint: 'Upgrade your plan to run it — stopping a session will not free enough capacity.',
        seePlans: 'See the plans'
      }
    },
    fr: {
      labAvailability: {
        labels: {
          budget_exhausted: 'Budget épuisé',
          size_over_plan: 'Dépasse votre offre',
          plan: 'Dépasse votre offre',
          no_distribution: 'Aucune machine',
          server_not_allowed: 'Serveur non autorisé',
          memory: 'Mémoire insuffisante',
          device: 'Ordinateur requis',
          browser: 'Navigateur non compatible',
          exam_needs_server: 'Examen',
          lab_too_big_for_browser: 'Trop de machines',
          machine_needs_server: 'Machine virtuelle',
          needs_container: 'Serveur requis',
          servers_required: 'Sur serveur uniquement',
          needs_paid_plan: 'Offre payante',
          desktop_unavailable: 'Bureau indisponible',
          exam_already_submitted: 'Examen rendu',
          declared_image_unavailable: 'Image manquante',
          offline: 'Hors ligne'
        },
        unavailableNoDistribution: 'Aucune machine compatible disponible pour ce lab.',
        unavailableOffline: 'Le serveur requis est actuellement hors ligne.',
        unavailableExamSubmitted: 'Vous avez déjà rendu cet examen.',
        unavailableImage: 'L\'image de machine dont ce lab a besoin n\'est pas disponible.',
        unavailablePlan: 'La taille de machine requise n\'est pas incluse dans votre offre actuelle.',
        unavailablePlanHint: 'Passez à une offre supérieure pour accéder à des machines plus puissantes.',
        unavailableOfflineHint: 'Les machines requises sont peut-être temporairement hors ligne. Réessayez plus tard.',
        unavailableNoDistributionHint: 'Contactez votre administrateur pour configurer des machines compatibles.',
        unavailableServerNotAllowed: 'Le serveur choisi pour ce lab ne vous est pas accessible.',
        unavailableServerNotAllowedHint: 'Demandez à votre formateur de choisir un autre serveur, ou le mode Automatique.',
        unavailableComputer: 'Ce lab tourne dans votre navigateur et demande un ordinateur avec au moins {gb} Go de mémoire vive. Votre ordinateur en a moins.',
        unavailableComputerHint: 'Utilisez un ordinateur qui a plus de mémoire.',
        unavailableBrowser: 'Ce lab tourne dans votre navigateur, qui ne peut pas lancer sa machine.',
        unavailableBrowserHint: 'Utilisez Chrome ou Edge 137 ou plus récent, ou Firefox 153 ou plus récent.',
        unavailableDevice: 'Ce lab tourne dans votre navigateur, et le navigateur de ce téléphone ou de cette tablette ne peut pas lancer sa machine.',
        unavailableDeviceHint: 'Utilisez un ordinateur.',
        needsServer: {
          exam_needs_server: 'Ce lab contient un examen, et un examen tourne toujours sur nos serveurs pour que la note reste fiable.',
          lab_too_big_for_browser: 'Ce lab a trop de machines, de switchs ou de câbles pour tourner dans le navigateur.',
          machine_needs_server: 'Une machine de ce lab est une machine virtuelle ou a des disques supplémentaires, et le navigateur ne peut pas la faire tourner.',
          needs_container: 'Ce lab a besoin d\'un serveur et ne peut pas tourner dans le navigateur.',
          tellTrainer: 'Prévenez votre formateur\u00a0: il faut régler le lab pour qu\'il tourne sur nos serveurs.',
          tellUs: 'Écrivez-nous à {email}\u00a0: il faut régler le lab pour qu\'il tourne sur nos serveurs.'
        },
        unavailableServersRequired: 'Votre organisation fait tourner ses labs sur les serveurs seulement, et ce lab tourne dans le navigateur.',
        unavailablePaidPlan: 'Avec l\'offre gratuite, vos labs tournent dans votre navigateur. Ce lab a besoin d\'une machine sur nos serveurs.',
        unavailablePaidPlanHint: 'Passez à une offre payante pour le lancer.',
        unavailablePaidPlanOrDevice: 'Ce navigateur ne peut pas lancer la machine de ce lab.',
        unavailablePaidPlanOrDeviceHint: 'Ouvrez-le sur un ordinateur avec plus de mémoire et Chrome, Edge ou Firefox, ou passez à une offre payante pour le lancer sur nos serveurs.',
        unavailableDesktop: 'Ce lab a besoin de son bureau Linux, qui ne peut pas s\'ouvrir pour vous\u00a0: le lab tournerait sur un serveur, ou les bureaux sont désactivés sur cette plateforme.',
        unavailableAskTrainer: 'Demandez à votre formateur.',
        unavailableBudget: 'Votre budget de ressources est entièrement utilisé par vos sessions en cours.',
        unavailableBudgetHint: 'Arrêtez une session en cours pour libérer de la capacité, ou passez à une offre supérieure.',
        unavailableSize: 'Les machines de ce lab demandent ensemble plus que ce que permet votre offre.',
        unavailableSizeHint: 'Passez à une offre supérieure pour le lancer — arrêter une session ne libérera pas assez de capacité.',
        seePlans: 'Voir les offres'
      }
    }
  })

  // The backend emits block_reason 'no_distribution', 'offline', 'exam_already_submitted', 'declared_image_unavailable',
  // 'server_not_allowed', 'budget_exhausted', 'size_over_plan', 'local_machine_unavailable',
  // 'servers_required', 'desktop_unavailable', the NEEDS_SERVER_REASONS, and on a
  // free plan 'needs_paid_plan' and 'needs_paid_plan_or_device'
  // (scenarioLaunchController). 'plan' is kept as a defensive fallback only —
  // without a budget branch, an out-of-budget student used to be told the server
  // was down.
  //
  // 'size_over_plan' exists because the budget message is a lie for it: a machine
  // bigger than the plan can ever host does not become available by stopping
  // something, and a learner running nothing was told their budget was "fully
  // used by your current sessions".
  function reasonOf(scenario: AvailableScenario): string {
    const reason = scenario.block_reason || 'offline'
    if (isNeedsServerReason(reason)) return t(`labAvailability.needsServer.${reason}`)
    switch (reason) {
      case 'budget_exhausted':
        return t('labAvailability.unavailableBudget')
      case 'size_over_plan':
        return t('labAvailability.unavailableSize')
      case 'plan':
        return t('labAvailability.unavailablePlan')
      case 'no_distribution':
        return t('labAvailability.unavailableNoDistribution')
      case 'server_not_allowed':
        return t('labAvailability.unavailableServerNotAllowed')
      case 'local_machine_unavailable':
        if (scenario.local_machine_unavailable === 'memory') {
          return t('labAvailability.unavailableComputer', { gb: computerGiBNeeded(scenario.local_machine_memory_mib) })
        }
        return t(scenario.local_machine_unavailable === 'device' ? 'labAvailability.unavailableDevice' : 'labAvailability.unavailableBrowser')
      case 'servers_required':
        return t('labAvailability.unavailableServersRequired')
      case 'needs_paid_plan':
        return t('labAvailability.unavailablePaidPlan')
      case 'needs_paid_plan_or_device':
        return t('labAvailability.unavailablePaidPlanOrDevice')
      case 'desktop_unavailable':
        return t('labAvailability.unavailableDesktop')
      case 'exam_already_submitted':
        return t('labAvailability.unavailableExamSubmitted')
      case 'declared_image_unavailable':
        return t('labAvailability.unavailableImage')
      case 'offline':
      default:
        return t('labAvailability.unavailableOffline')
    }
  }

  // The refusal in a few words, where the sentence has no room (a poster): the
  // sentence opens on a tap (LabRefusal). Unknown reasons read as offline, as
  // in reasonOf. A lab this browser cannot run on a free plan is named by what
  // it lacks, as when the plan is not the matter: another computer runs it.
  const LABELLED = ['budget_exhausted', 'size_over_plan', 'plan', 'no_distribution', 'server_not_allowed', ...NEEDS_SERVER_REASONS, 'servers_required',
    'needs_paid_plan', 'desktop_unavailable', 'exam_already_submitted', 'declared_image_unavailable']
  // A blocked card has not been through withThisBrowser: this browser is asked here.
  function whyNoLocalMachine(scenario: AvailableScenario) {
    const why = scenario.local_machine_unavailable ?? localMachineUnavailable(scenario.local_machine_memory_mib)
    return why === 'memory' || why === 'device' ? why : 'browser'
  }
  function labelOf(scenario: AvailableScenario): string {
    const reason = scenario.block_reason || 'offline'
    if (reason === 'local_machine_unavailable' || reason === 'needs_paid_plan_or_device') return t(`labAvailability.labels.${whyNoLocalMachine(scenario)}`)
    return t(`labAvailability.labels.${LABELLED.includes(reason) ? reason : 'offline'}`)
  }

  // The lab's settings keep it in the browser: only whoever runs the lab can
  // change them, its trainer, or us for a public lab.
  function needsServerHint(): string {
    return isAssigned.value
      ? t('labAvailability.needsServer.tellTrainer')
      : t('labAvailability.needsServer.tellUs', { email: SUPPORT_EMAIL })
  }

  function hintOf(scenario: AvailableScenario): string {
    const reason = scenario.block_reason || 'offline'
    if (isNeedsServerReason(reason)) return needsServerHint()
    switch (reason) {
      case 'budget_exhausted':
        // Org-managed subscribers can't upgrade — the stop-a-session half of
        // the hint still applies, so keep it either way.
        return t('labAvailability.unavailableBudgetHint')
      case 'size_over_plan':
        // Stopping a session cannot help here, so the hint must not suggest it.
        if (isAssigned.value) return ''
        return t('labAvailability.unavailableSizeHint')
      case 'plan':
        // Org-managed subscribers can't upgrade — show nothing
        if (isAssigned.value) return ''
        return t('labAvailability.unavailablePlanHint')
      case 'no_distribution':
        return t('labAvailability.unavailableNoDistributionHint')
      case 'server_not_allowed':
        return t('labAvailability.unavailableServerNotAllowedHint')
      case 'local_machine_unavailable':
        if (scenario.local_machine_unavailable === 'memory') return t('labAvailability.unavailableComputerHint')
        return t(scenario.local_machine_unavailable === 'device' ? 'labAvailability.unavailableDeviceHint' : 'labAvailability.unavailableBrowserHint')
      case 'desktop_unavailable':
      case 'servers_required':
      case 'declared_image_unavailable':
        return t('labAvailability.unavailableAskTrainer')
      case 'needs_paid_plan':
        return t('labAvailability.unavailablePaidPlanHint')
      case 'needs_paid_plan_or_device':
        return t('labAvailability.unavailablePaidPlanOrDeviceHint')
      case 'exam_already_submitted':
        return ''
      case 'offline':
      default:
        return t('labAvailability.unavailableOfflineHint')
    }
  }

  // A free plan refused the lab for want of servers: the plans page opens on
  // one that has them (SubscriptionPlansCustomer, highlight=servers). The
  // refused launch passes ocf-core's reason, a lab row its block_reason. A plan
  // an organization gives cannot be swapped by its holder.
  function paidPlanAction(reason?: string): LabAction | null {
    if (isAssigned.value) return null
    if (reason !== 'needs_paid_plan' && reason !== 'needs_paid_plan_or_device') return null
    return { label: t('labAvailability.seePlans'), to: plansFor('servers') }
  }

  const actionOf = (scenario: AvailableScenario) => paidPlanAction(scenario.block_reason)

  // A launch refused for one of the NEEDS_SERVER_REASONS, in the card's words.
  function needsServerRefusal(reason: string): string {
    return `${t(`labAvailability.needsServer.${reason}`)} ${needsServerHint()}`
  }

  return { reasonOf, hintOf, labelOf, actionOf, paidPlanAction, needsServerRefusal }
}
