/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Shared composable for end-of-session state configurations.
 * Used by TerminalViewer (overlay) and TerminalSessionView (banner).
 */

import { hasInjectionContext, inject, type Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { Ban, CircleStop, Copy, DoorOpen, Hourglass, Laptop, MemoryStick, Power, Skull, SquareTerminal, TriangleAlert, Trophy, Unplug } from 'lucide-vue-next'
import { useTranslations } from './useTranslations'
import { BACK_LINK, type BackLink } from './useBackTarget'

const endStateTranslations = {
  en: {
    endState: {
      completed: {
        title: 'Session Complete',
        body: 'You have successfully completed this lab. Well done!',
        primary: 'View My Labs',
        continue: 'Continue experimenting'
      },
      abandoned: {
        title: 'Lab Abandoned',
        body: 'You left this lab. You can retry it anytime from your lab list.',
        primary: 'View My Labs'
      },
      expired: {
        title: 'Session Expired',
        body: 'Your terminal session has reached its time limit. Start a new session to continue working.',
        primary: 'Start New Session'
      },
      stopped: {
        title: 'Session Stopped',
        body: 'This terminal session has been stopped. You can start a new one from your sessions page.'
      },
      revoked: {
        title: 'Session ended',
        body: 'Your session was stopped because your subscription or license is no longer active. Contact your trainer or check your subscription to continue.',
        primary: 'Check my subscription'
      },
      setup_failed: {
        title: 'Setup Failed',
        body: 'The lab environment could not be prepared. This is usually a temporary issue. Please try again.',
        primary: 'Back to Labs'
      },
      disconnected: {
        title: 'Terminal Disconnected',
        body: 'Your terminal connection was lost, but your environment is still running. Reconnect to pick up where you left off.',
        primary: 'Reconnect',
        secondary: 'End Session'
      },
      shell_exited: {
        title: 'The terminal closed',
        body: 'You left the shell with exit.',
        primary: 'Reopen the terminal'
      },
      run_over: {
        title: 'Run Over',
        body: 'A fatal mistake ended this run — that is part of the challenge, not a bug. This machine is closed and its progress is gone. Relaunch the lab for a fresh attempt with new flags.',
        primary: 'Relaunch the lab'
      },
      open_elsewhere: {
        title: 'Open in another tab',
        body: 'This lab\'s machine is open in another tab of your browser. Continue in that tab.'
      },
      machine_failed: {
        title: 'The machine could not start',
        body: 'This lab runs in your browser, which could not start its machine ({detail}). Use a computer with Chrome or Edge 137 or later, or Firefox 153 or later. Your progress is kept.'
      },
      machine_too_slow: {
        title: 'The machine could not start',
        body: 'Your computer took too long to start this lab\'s machines. Close the applications and tabs you do not need, then try again.',
        primary: 'Try again'
      },
      machine_crashed: {
        title: 'The machine stopped',
        body: 'The machine stopped: not enough memory. Close other tabs and reload the page.'
      },
      machine_halted: {
        title: 'The machine is shut down',
        body: 'The machine was shut down. Reload the page: it is rebuilt at your current step.'
      },
      backToSessions: 'Back to Sessions',
      backToScenarios: 'Back to Labs',
      continueOnServers: 'Continue on the servers',
      expiredScenario: 'Your terminal session has reached its time limit. You can relaunch the lab from the lab list.',
      stoppedScenario: 'This terminal session has been stopped. You can relaunch the lab from the lab list.'
    }
  },
  fr: {
    endState: {
      completed: {
        title: 'Session terminée',
        body: 'Vous avez terminé ce lab avec succès. Bravo !',
        primary: 'Voir mes labs',
        continue: 'Continuer à expérimenter'
      },
      abandoned: {
        title: 'Lab abandonné',
        body: 'Vous avez quitté ce lab. Vous pouvez le retenter à tout moment depuis votre liste de labs.',
        primary: 'Voir mes labs'
      },
      expired: {
        title: 'Session expirée',
        body: 'Votre session terminal a atteint sa limite de temps. Démarrez une nouvelle session pour continuer.',
        primary: 'Démarrer une nouvelle session'
      },
      stopped: {
        title: 'Session arrêtée',
        body: 'Cette session terminal a été arrêtée. Vous pouvez en démarrer une nouvelle depuis votre page de sessions.'
      },
      revoked: {
        title: 'Session interrompue',
        body: "Votre session a été arrêtée car votre abonnement ou votre licence n'est plus actif. Contactez votre formateur ou vérifiez votre abonnement pour continuer.",
        primary: 'Vérifier mon abonnement'
      },
      setup_failed: {
        title: 'Échec de la préparation',
        body: 'L\'environnement du lab n\'a pas pu être préparé. Il s\'agit généralement d\'un problème temporaire. Veuillez réessayer.',
        primary: 'Retour aux labs'
      },
      disconnected: {
        title: 'Terminal déconnecté',
        body: 'La connexion à votre terminal a été perdue, mais votre environnement est toujours actif. Reconnectez-vous pour reprendre où vous en étiez.',
        primary: 'Se reconnecter',
        secondary: 'Terminer la session'
      },
      shell_exited: {
        title: 'Le terminal s\'est fermé',
        body: 'Vous avez quitté le shell avec exit.',
        primary: 'Rouvrir le terminal'
      },
      run_over: {
        title: 'Partie terminée',
        body: "Une erreur fatale a mis fin à cette partie — cela fait partie du défi, ce n'est pas un bug. Cette machine est fermée et sa progression est perdue. Relancez le lab pour une nouvelle tentative avec de nouveaux flags.",
        primary: 'Relancer le lab'
      },
      open_elsewhere: {
        title: 'Ouvert dans un autre onglet',
        body: 'La machine de ce lab est ouverte dans un autre onglet de votre navigateur. Continuez dans cet onglet.'
      },
      machine_failed: {
        title: 'La machine n\'a pas pu démarrer',
        body: 'Ce lab tourne dans votre navigateur, qui n\'a pas pu lancer sa machine ({detail}). Utilisez un ordinateur avec Chrome ou Edge 137 ou plus récent, ou Firefox 153 ou plus récent. Votre progression est conservée.'
      },
      machine_too_slow: {
        title: 'La machine n\'a pas pu démarrer',
        body: 'Votre ordinateur a mis trop de temps à démarrer les machines de ce lab. Fermez les applications et les onglets dont vous n\'avez pas besoin, puis réessayez.',
        primary: 'Réessayer'
      },
      machine_crashed: {
        title: 'La machine s\'est arrêtée',
        body: 'La machine s\'est arrêtée : mémoire insuffisante. Fermez d\'autres onglets et rechargez la page.'
      },
      machine_halted: {
        title: 'La machine est éteinte',
        body: 'La machine a été éteinte. Rechargez la page : elle est reconstruite à l\'étape en cours.'
      },
      backToSessions: 'Retour aux sessions',
      backToScenarios: 'Retour aux labs',
      continueOnServers: 'Continuer sur les serveurs',
      expiredScenario: 'Votre session terminal a atteint sa limite de temps. Vous pouvez relancer le lab depuis la liste des labs.',
      stoppedScenario: 'Cette session terminal a été arrêtée. Vous pouvez relancer le lab depuis la liste des labs.'
    }
  }
}

export type EndStateReason = 'completed' | 'abandoned' | 'expired' | 'stopped' | 'revoked' | 'setup_failed' | 'disconnected' | 'shell_exited' | 'run_over'
  | 'open_elsewhere' | 'machine_failed' | 'machine_too_slow' | 'machine_crashed' | 'machine_halted'

// Action buttons trigger an in-place handler (emitted by the overlay) instead of
// navigating. The consumer wires the concrete handler for each key.
export type EndStateActionKey = 'reconnect' | 'endSession' | 'continue' | 'retry' | 'continueOnServers'

// A single end-state button. Discriminated on `kind`: a 'route' button
// navigates via <router-link>; an 'action' button emits its actionKey for the
// consumer to handle in place. This makes invalid combinations (both a route
// and an action, or neither) unrepresentable.
export type EndStateButton =
  | { kind: 'route'; label: string; route: RouteLocationRaw }
  | { kind: 'action'; label: string; actionKey: EndStateActionKey }

export interface EndStateConfig {
  icon: Component
  tone: string
  title: string
  body: string
  primary: EndStateButton
  secondary?: EndStateButton
}

export interface EndStateOptions {
  hasScenario?: boolean
  // The session's machine still runs, so the learner can go back to it.
  canContinue?: boolean
  // What the browser said when a machine in it could not start.
  machineDetail?: string
  // A browser run that could not start may go on on the servers, in the same attempt.
  canContinueOnServers?: boolean
}

/**
 * `back` is where the page's own back link leads; the lab page passes it, and
 * the end screens inside it find it injected. Without one, "back" is My Sessions.
 */
export function useEndStateConfig(back: BackLink | null = hasInjectionContext() ? inject(BACK_LINK, null) : null) {
  const { t } = useTranslations(endStateTranslations)

  const backButton = (): EndStateButton => back
    ? { kind: 'route', label: back.label.value, route: back.target.value }
    : { kind: 'route', label: t('endState.backToSessions'), route: { name: 'TerminalSessions' } }

  // The route name a button leads to; the back link's target may be a bare path.
  function pageOf(button?: EndStateButton): string | undefined {
    if (button?.kind !== 'route') return undefined
    if (back && button.route === back.target.value) return back.pageName.value
    return typeof button.route === 'object' && 'name' in button.route ? String(button.route.name) : undefined
  }

  const onServers = (): EndStateButton => ({ kind: 'action', label: t('endState.continueOnServers'), actionKey: 'continueOnServers' })

  const configs: Record<EndStateReason, (options: EndStateOptions) => EndStateConfig> = {
    // Completing a run does not stop its machine: while it runs, the learner
    // may dismiss the overlay and keep experimenting in the console.
    completed: ({ canContinue }) => ({
      icon: Trophy,
      tone: 'success',
      title: t('endState.completed.title'),
      body: t('endState.completed.body'),
      primary: canContinue
        ? { kind: 'action', label: t('endState.completed.continue'), actionKey: 'continue' }
        : { kind: 'route', label: t('endState.completed.primary'), route: { name: 'MyLabs' } },
      secondary: canContinue
        ? { kind: 'route', label: t('endState.completed.primary'), route: { name: 'MyLabs' } }
        : backButton()
    }),
    abandoned: () => ({
      icon: DoorOpen,
      tone: 'info',
      title: t('endState.abandoned.title'),
      body: t('endState.abandoned.body'),
      primary: { kind: 'route', label: t('endState.abandoned.primary'), route: { name: 'MyLabs' } },
      secondary: backButton()
    }),
    expired: ({ hasScenario }) => ({
      icon: Hourglass,
      tone: 'warning',
      title: t('endState.expired.title'),
      body: hasScenario ? t('endState.expiredScenario') : t('endState.expired.body'),
      primary: {
        kind: 'route',
        label: hasScenario ? t('endState.backToScenarios') : t('endState.expired.primary'),
        route: { name: hasScenario ? 'MyLabs' : 'TerminalSessions' }
      },
      secondary: hasScenario
        ? backButton()
        : undefined
    }),
    stopped: ({ hasScenario }) => ({
      icon: CircleStop,
      tone: 'info',
      title: t('endState.stopped.title'),
      body: hasScenario ? t('endState.stoppedScenario') : t('endState.stopped.body'),
      primary: hasScenario
        ? { kind: 'route', label: t('endState.backToScenarios'), route: { name: 'MyLabs' } }
        : backButton(),
      secondary: hasScenario
        ? backButton()
        : undefined
    }),
    revoked: () => ({
      icon: Ban,
      tone: 'warning',
      title: t('endState.revoked.title'),
      body: t('endState.revoked.body'),
      primary: { kind: 'route', label: t('endState.revoked.primary'), route: { name: 'AccountPlans' } },
      secondary: backButton()
    }),
    setup_failed: () => ({
      icon: TriangleAlert,
      tone: 'danger',
      title: t('endState.setup_failed.title'),
      body: t('endState.setup_failed.body'),
      primary: { kind: 'route', label: t('endState.setup_failed.primary'), route: { name: 'MyLabs' } },
      secondary: backButton()
    }),
    disconnected: () => ({
      icon: Unplug,
      tone: 'warning',
      title: t('endState.disconnected.title'),
      body: t('endState.disconnected.body'),
      // Both buttons are in-place actions: Reconnect resumes the still-running
      // environment, End Session stops it.
      primary: { kind: 'action', label: t('endState.disconnected.primary'), actionKey: 'reconnect' },
      secondary: { kind: 'action', label: t('endState.disconnected.secondary'), actionKey: 'endSession' }
    }),
    // The learner typed `exit` in the top shell: the machine still runs, and
    // reopening gives a fresh shell on it. Never done for them: they may have
    // meant it.
    shell_exited: () => ({
      icon: SquareTerminal,
      tone: 'info',
      title: t('endState.shell_exited.title'),
      body: t('endState.shell_exited.body'),
      primary: { kind: 'action', label: t('endState.shell_exited.primary'), actionKey: 'reconnect' }
    }),
    // A crash-trap run that ended in permadeath. Both buttons navigate: there
    // is deliberately no reconnect action, because ocf-core has already
    // abandoned the scenario session and stopped the terminal — offering
    // Reconnect would only produce a refusal. Relaunching is the intended
    // rogue-lite loop, not a fallback, so it is the primary.
    run_over: () => ({
      icon: Skull,
      tone: 'info',
      title: t('endState.run_over.title'),
      body: t('endState.run_over.body'),
      primary: { kind: 'route', label: t('endState.run_over.primary'), route: { name: 'MyLabs' } },
      secondary: backButton()
    }),
    // A run's machine in the browser serves one tab: this one stands aside.
    open_elsewhere: () => ({
      icon: Copy,
      tone: 'info',
      title: t('endState.open_elsewhere.title'),
      body: t('endState.open_elsewhere.body'),
      primary: { kind: 'route', label: t('endState.backToScenarios'), route: { name: 'MyLabs' } }
    }),
    // A machine in this browser that could not boot (plan rule 7): the
    // browser's own reason, and the run's terminal is given back.
    machine_failed: ({ machineDetail, canContinueOnServers }) => ({
      icon: Laptop,
      tone: 'danger',
      title: t('endState.machine_failed.title'),
      body: t('endState.machine_failed.body', { detail: machineDetail ?? '' }),
      primary: { kind: 'route', label: t('endState.backToScenarios'), route: { name: 'MyLabs' } },
      secondary: canContinueOnServers ? onServers() : undefined
    }),
    // A slow or busy computer: the same machine may start once it has room.
    machine_too_slow: ({ canContinueOnServers }) => ({
      icon: Laptop,
      tone: 'warning',
      title: t('endState.machine_too_slow.title'),
      body: t('endState.machine_too_slow.body'),
      primary: { kind: 'action', label: t('endState.machine_too_slow.primary'), actionKey: 'retry' },
      secondary: canContinueOnServers ? onServers() : undefined
    }),
    // A machine in this browser that died: its worker ran out of memory, or
    // its kernel failed. A reload rebuilds the run at its step.
    machine_crashed: () => ({
      icon: MemoryStick,
      tone: 'danger',
      title: t('endState.machine_crashed.title'),
      body: t('endState.machine_crashed.body'),
      primary: { kind: 'route', label: t('endState.backToScenarios'), route: { name: 'MyLabs' } }
    }),
    machine_halted: () => ({
      icon: Power,
      tone: 'info',
      title: t('endState.machine_halted.title'),
      body: t('endState.machine_halted.body'),
      primary: { kind: 'route', label: t('endState.backToScenarios'), route: { name: 'MyLabs' } }
    })
  }

  function getEndStateConfig(reason: EndStateReason, options: EndStateOptions = {}): EndStateConfig {
    const config = configs[reason](options)
    // Coming from My Labs, "back" and "View my labs" are the same button.
    return pageOf(config.primary) && pageOf(config.primary) === pageOf(config.secondary) ? { ...config, secondary: undefined } : config
  }

  return { getEndStateConfig }
}
