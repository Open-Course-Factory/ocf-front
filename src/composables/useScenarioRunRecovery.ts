/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The ways back into a scenario run whose environment is gone — Rebuild and
 * resume, and Start over — for the launcher card, the scenario history and
 * the session view alike, and the one reading of a refused launch or resume,
 * so a refusal reads the same wherever the learner meets it.
 *
 * None of them waits for a build: the terminal is opened as soon as the
 * backend answers, and the session view shows the replay.
 */

import { labLaunchRefusalKey } from '../utils/labLaunchRefusal'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useTranslations } from './useTranslations'
import { useNotification } from './useNotification'
import { useDunningRejection } from './useDunningRejection'
import { isQuotaFullRejection, useBudgetRejection } from './useBudgetRejection'
import { isSessionBlockRejection, useSessionBlockRejection } from './useSessionBlockRejection'
import { scenarioSessionService } from '../services/domain/scenario'
import { runPageRoute } from '../utils/runPageRoute'
import { isNeedsServerReason, useLabAvailability } from './useLabAvailability'

// The backend's 409 on launching, relaunching or abandoning a run of an exam
// the learner already handed in.
export function isExamAlreadySubmitted(err: any): boolean {
  return err?.response?.data?.reason === 'exam_already_submitted'
}

type LaunchOptions = Parameters<typeof scenarioSessionService.launchScenario>[1]

export function useScenarioRunRecovery() {
  const router = useRouter()
  const { showError, showInfo, showConfirm } = useNotification()
  const { isDunningRejection, getDunningCopy } = useDunningRejection()
  const { getResumeQuotaFullMessage, budgetRefusalMessage } = useBudgetRejection()
  const { getSessionBlockMessage } = useSessionBlockRejection()
  const { paidPlanAction, needsServerRefusal } = useLabAvailability()
  const { t } = useTranslations({
    en: {
      runRecovery: {
        runOver: 'This run is over and can no longer be resumed. Start over to play the lab again.',
        retry: 'Your environment could not be rebuilt right now. Please try again in a moment.',
        notInPlan: 'Your plan no longer covers this machine. Ask your trainer.',
        cannotResume: 'This run can no longer be resumed. Abandon it to clear it from your list.',
        cannotLaunch: 'This lab can\'t be launched for you any more. Ask your trainer.',
        progressKept: 'Your progress is kept.',
        alreadyRunning: 'You are already running this lab. Resume it from its card.',
        examAlreadySubmitted: 'Exam already submitted',
        launchError: 'The lab could not be launched. Please try again.',
        localMachineUnavailable: 'This lab runs in your browser, and this browser or device cannot start its machine. Use a computer with Chrome or Edge 137 or later, or Firefox 153 or later.',
        browserOnly: 'This lab runs in the browser only: it cannot continue on the servers.',
        localMachineBusy: 'A lab is already running in your browser. Finish it before you launch another one.',
        multiMachineLabsOff: 'Labs with several machines are not available on this platform. Ask your trainer.',
        desktopUnavailable: 'This lab needs its Linux desktop, which cannot open for you: the lab would run on a server, or desktops are switched off on this platform. Ask your trainer.',
        serversRequired: 'Your organization runs its labs on the servers only, and this lab runs in the browser. Ask your trainer.',
        needsPaidPlan: 'With the free plan, your labs run in your browser. This lab needs a machine on our servers. Switch to a paid plan to run it.',
        needsPaidPlanOrDevice: 'This browser cannot start this lab\'s machine. Open it on a computer with more memory and Chrome, Edge or Firefox, or switch to a paid plan to run it on our servers.',
        needsPaidPlanTitle: 'A plan with servers',
        close: 'Close',
        pathLockedClass: 'This lab opens once you have finished the lab "{lab}", the one before it in this learning path.',
        pathLocked: 'This lab opens once you have finished the lab "{lab}", the one before it in your learning path. To do the labs in any order, click Stop following.',
        pathLockedTitle: 'Lab locked',
        tooManyMachines: 'This lab has more than 16 machines, the most a lab may have. Ask your trainer.',
        labStarting: 'A lab is already starting for you. Wait a moment, then try again.',
        cannotStart: 'This lab cannot start: {why}. Ask your trainer.',
        diskQuotaExceeded: 'This lab needs {requested} GB of extra disks, and your organization\'s labs already use {used} GB of its {quota} GB. Try again later, or ask your trainer.',
        startOverTitle: 'Start over',
        startOverConfirm: 'Abandon this run and start the lab again from the beginning? Your progress in this run will be lost.',
        abandonFailed: 'Failed to abandon the run.'
      }
    },
    fr: {
      runRecovery: {
        runOver: 'Cette session est terminée et ne peut plus être reprise. Recommencez pour rejouer le lab.',
        retry: 'Votre environnement n\'a pas pu être reconstruit pour le moment. Réessayez dans un instant.',
        notInPlan: 'Votre offre ne couvre plus cette machine. Demandez à votre formateur.',
        cannotResume: 'Cette session ne peut plus être reprise. Abandonnez-la pour la retirer de votre liste.',
        cannotLaunch: 'Ce lab ne peut plus être lancé pour vous. Demandez à votre formateur.',
        progressKept: 'Votre progression est conservée.',
        alreadyRunning: 'Vous avez déjà un lab en cours. Reprenez-le depuis sa carte.',
        examAlreadySubmitted: 'Examen déjà rendu',
        launchError: 'Le lab n\'a pas pu être lancé. Veuillez réessayer.',
        localMachineUnavailable: 'Ce lab tourne dans votre navigateur, et ce navigateur ou cet appareil ne peut pas lancer sa machine. Utilisez un ordinateur avec Chrome ou Edge 137 ou plus récent, ou Firefox 153 ou plus récent.',
        browserOnly: 'Ce lab tourne seulement dans le navigateur\u00a0: il ne peut pas continuer sur les serveurs.',
        localMachineBusy: 'Un lab tourne déjà dans votre navigateur. Terminez-le avant d\'en lancer un autre.',
        multiMachineLabsOff: 'Les labs à plusieurs machines ne sont pas disponibles sur cette plateforme. Demandez à votre formateur.',
        desktopUnavailable: 'Ce lab a besoin de son bureau Linux, qui ne peut pas s\'ouvrir pour vous\u00a0: le lab tournerait sur un serveur, ou les bureaux sont désactivés sur cette plateforme. Demandez à votre formateur.',
        serversRequired: 'Votre organisation fait tourner ses labs sur les serveurs seulement, et ce lab tourne dans le navigateur. Demandez à votre formateur.',
        needsPaidPlan: 'Avec l\'offre gratuite, vos labs tournent dans votre navigateur. Ce lab a besoin d\'une machine sur nos serveurs. Passez à une offre payante pour le lancer.',
        needsPaidPlanOrDevice: 'Ce navigateur ne peut pas lancer la machine de ce lab. Ouvrez-le sur un ordinateur avec plus de mémoire et Chrome, Edge ou Firefox, ou passez à une offre payante pour le lancer sur nos serveurs.',
        needsPaidPlanTitle: 'Une offre avec serveurs',
        close: 'Fermer',
        pathLockedClass: 'Ce lab s\'ouvre quand vous avez terminé le lab "{lab}", celui qui le précède dans ce parcours.',
        pathLocked: 'Ce lab s\'ouvre quand vous avez terminé le lab "{lab}", celui qui le précède dans votre parcours. Pour faire les labs dans l\'ordre de votre choix, cliquez sur Ne plus suivre.',
        pathLockedTitle: 'Lab verrouillé',
        tooManyMachines: 'Ce lab a plus de 16 machines, le maximum pour un lab. Demandez à votre formateur.',
        labStarting: 'Un lab est déjà en train de démarrer pour vous. Patientez un instant, puis réessayez.',
        cannotStart: 'Ce lab ne peut pas démarrer : {why}. Demandez à votre formateur.',
        diskQuotaExceeded: 'Ce lab a besoin de {requested} Go de disques supplémentaires, et les labs de votre organisation en utilisent déjà {used} Go sur {quota} Go. Réessayez plus tard, ou demandez à votre formateur.',
        startOverTitle: 'Recommencer',
        startOverConfirm: 'Abandonner cette session et recommencer le lab depuis le début ? Votre progression dans cette session sera perdue.',
        abandonFailed: 'Impossible d\'abandonner la session.'
      }
    }
  })

  // The learner's words for a refusal, by cause — never the backend's
  // English, and never an action that would be refused too.
  function refusalMessage(err: any, action: 'launch' | 'resume'): string {
    const status = err?.response?.status
    const data = err?.response?.data || {}
    const budget = budgetRefusalMessage(err)
    if (budget) return budget
    if (data.reason === 'not_in_plan') return t('runRecovery.notInPlan')
    if (isExamAlreadySubmitted(err)) return t('runRecovery.examAlreadySubmitted')
    // A Local lab this browser cannot run (plan rule 7): ocf-core's 422.
    if (data.reason === 'local_machine_unavailable') return t('runRecovery.localMachineUnavailable')
    // One machine in the browser at a time: ocf-core's 409.
    if (data.reason === 'local_machine_busy') return t('runRecovery.localMachineBusy')
    // The lab's settings keep it in the browser: ocf-core's 422.
    if (isNeedsServerReason(data.reason)) return needsServerRefusal(data.reason)
    const labKey = labLaunchRefusalKey(err)
    if (labKey) {
      return t(labKey, { why: data.error_message ?? '', requested: data.disk_requested_gb, used: data.disk_used_gb, quota: data.disk_quota_gb, lab: data.previous_scenario_title })
    }
    if (action === 'launch') {
      if (data.reason === 'session_exists') return t('runRecovery.alreadyRunning')
    } else if (data.reason === 'run_over') {
      return t('runRecovery.runOver')
    }
    // No access (or no longer a member of the org), the scenario archived, or
    // no environment for it: a retry cannot change it. For a run, a launch is
    // refused as well, so only Abandon clears the card.
    if (!data.reason && (status === 403 || status === 409)) {
      return t(action === 'resume' ? 'runRecovery.cannotResume' : 'runRecovery.cannotLaunch')
    }
    return t(action === 'resume' ? 'runRecovery.retry' : 'runRecovery.launchError')
  }

  // A resume already under way (a double click, a second tab) is not an error:
  // there is nothing to say, the caller just reloads.
  async function explainRefusal(err: any, action: 'launch' | 'resume'): Promise<void> {
    if (isDunningRejection(err)) {
      const copy = getDunningCopy()
      const confirmed = await showConfirm(copy.message, copy.title, {
        confirmButtonText: copy.action,
        cancelButtonText: copy.dismiss
      })
      if (confirmed) Promise.resolve(router.push('/account/subscription')).catch(() => {})
      return
    }
    if (err?.response?.data?.reason === 'resume_in_progress') return
    if (isSessionBlockRejection(err)) {
      showError(getSessionBlockMessage(err))
      return
    }
    if (action === 'resume' && isQuotaFullRejection(err)) {
      showError(`${await getResumeQuotaFullMessage()} ${t('runRecovery.progressKept')}`)
      return
    }
    const offer = paidPlanAction(err?.response?.data?.reason)
    if (offer) {
      const confirmed = await showConfirm(refusalMessage(err, action), t('runRecovery.needsPaidPlanTitle'), {
        confirmButtonText: offer.label,
        cancelButtonText: t('runRecovery.close')
      })
      if (confirmed) Promise.resolve(router.push(offer.to)).catch(() => {})
      return
    }
    // An order to keep is not a failure: said, not shown as an error.
    if (err?.response?.data?.reason === 'path_locked') {
      showInfo(refusalMessage(err, action), t('runRecovery.pathLockedTitle'))
      return
    }
    showError(refusalMessage(err, action))
  }

  // Resumes the run — on a new machine at the learner's step when its
  // container is gone — and opens its terminal. false when refused: the
  // refusal is explained, and the caller reloads what it shows.
  async function rebuild(runId: string, options: { replace?: boolean } = {}): Promise<boolean> {
    try {
      const { terminal_session_id: sessionId } = await scenarioSessionService.resumeSession(runId)
      const target = { name: 'TerminalSessionView', params: { sessionId } }
      options.replace ? router.replace(target) : router.push(target)
      return true
    } catch (err: any) {
      await explainRefusal(err, 'resume')
      return false
    }
  }

  // A launch is being asked: creating the machines takes a while. Over before
  // a refusal is explained, so the pages cover nothing of its dialog.
  const launchAskedAt = ref<number | null>(null)
  const isAskingLaunch = computed(() => launchAskedAt.value !== null)
  async function whileAsking(launchAndOpen: (askedAt: number) => Promise<unknown>) {
    const askedAt = launchAskedAt.value = Date.now()
    try {
      await launchAndOpen(askedAt)
    } finally {
      launchAskedAt.value = null
    }
  }

  // Nothing can stop ocf-core creating the machines once it is asked: a launch
  // cancelled meanwhile is abandoned when it answers.
  let launchCancelled = false
  function cancelLaunch() {
    launchCancelled = true
  }

  /** Opens the launched run; false when it was refused, or cancelled meanwhile. */
  async function launch(scenarioId: string, launchOptions: LaunchOptions): Promise<boolean> {
    launchCancelled = false
    try {
      await whileAsking(async askedAt => {
        const result = await scenarioSessionService.launchScenario(scenarioId, launchOptions)
        const abandon = () => scenarioSessionService.abandonSession(result.scenario_session_id).catch(() => {})
        if (launchCancelled) return abandon()
        await router.push(runPageRoute(result, {}, askedAt))
        // Cancelled while the run page was loading.
        if (launchCancelled) {
          await abandon()
          await router.push({ name: 'MyLabs' })
        }
      })
      return !launchCancelled
    } catch (err: any) {
      if (!launchCancelled) await explainRefusal(err, 'launch')
      return false
    }
  }

  // The run's launch failed: the whole lab starts again as it was launched, in
  // the failed run's place. Nothing was played, so nothing to confirm.
  async function relaunch(runId: string, query: Record<string, string> = {}): Promise<void> {
    try {
      await whileAsking(async askedAt => {
        const run = (await scenarioSessionService.getMyScenarioSessions()).find(r => r.id === runId)
        if (!run) throw new Error('the failed run is not listed')
        // Best effort: the launch replaces a run ocf-core has closed, but is
        // refused while the failed one still finishes its other machines.
        await scenarioSessionService.abandonSession(runId).catch(() => {})
        const result = run.is_preview
          ? await scenarioSessionService.previewScenario(run.scenario_id, { organization_id: run.organization_id, from_step_order: run.current_step })
          : await scenarioSessionService.launchScenario(run.scenario_id, { organization_id: run.organization_id, locale: run.locale })
        return router.replace(runPageRoute(result, query, askedAt))
      })
    } catch (err: any) {
      await explainRefusal(err, 'launch')
    }
  }

  // Abandons the run, then starts the scenario afresh with `restart` — once
  // the learner has confirmed, since the run's progress is lost.
  async function startOver(runId: string, restart: () => Promise<unknown>): Promise<void> {
    if (!await showConfirm(t('runRecovery.startOverConfirm'), t('runRecovery.startOverTitle'))) return
    try {
      await scenarioSessionService.abandonSession(runId)
    } catch (err: any) {
      // A submitted exam's run is kept: the backend refuses the abandon.
      showError(isExamAlreadySubmitted(err) ? t('runRecovery.examAlreadySubmitted') : t('runRecovery.abandonFailed'))
      return
    }
    await restart()
  }

  /**
   * Moves a browser run that cannot start here to the servers, in the same
   * attempt, and opens its new terminal. false when refused, and the refusal
   * is explained.
   */
  async function continueOnServers(runId: string, query: Record<string, string> = {}): Promise<boolean> {
    try {
      await router.replace(runPageRoute(await scenarioSessionService.continueOnServers(runId), query))
      return true
    } catch (err: any) {
      const budget = budgetRefusalMessage(err)
      if (budget) showError(budget)
      else if (err?.response?.data?.reason === 'local_machine_unavailable') showError(t('runRecovery.browserOnly'))
      else await explainRefusal(err, 'resume')
      return false
    }
  }

  return { rebuild, launch, cancelLaunch, relaunch, continueOnServers, launchAskedAt, isAskingLaunch, startOver }
}
