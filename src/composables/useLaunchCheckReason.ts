/**
 * What ocf-core's launch check (GET /scenarios/:id/launch-check?user_id=)
 * says about a learner, in the words of the trainer who asked.
 *
 * The reason codes are ocf-core's, the same ones a launch refuses with
 * (judgeLaunch, launchGate.go), plus session_exists and budget_exhausted for
 * fits_now. The learner's own refusal messages (useScenarioRunRecovery, the
 * launcher card) speak to the learner ("Ask your trainer"); these speak about
 * them, to the trainer. A code this list does not know yet shows ocf-core's
 * own sentence.
 */
import { formatMcpuAsVcpu } from '../utils/formatters'
import { formatMemoryMb } from '../utils/quotaFormatters'
import { useTranslations } from './useTranslations'
import { NEEDS_SERVER_REASONS } from './useLabAvailability'
import type { LaunchCheckResult } from '../services/domain/scenario/scenarioSessionService'

export type { LaunchCheckResult }

const REASONS = [
  'scenario_archived', 'no_access', 'session_blocked', 'no_plan', 'subscription_past_due',
  'exam_already_submitted', 'server_conflict', 'local_machine_unavailable',
  ...NEEDS_SERVER_REASONS, 'needs_paid_plan', 'needs_paid_plan_or_device',
  'desktop_unavailable', 'servers_required', 'server_not_allowed', 'no_distribution', 'declared_image_unavailable',
  'multi_machine_labs_off', 'too_many_machines', 'not_in_plan', 'session_exists', 'budget_exhausted',
  'disk_quota_exceeded'
]

export function useLaunchCheckReason() {
  const { t } = useTranslations({
    en: {
      launchCheck: {
        reason: {
          scenario_archived: 'The lab is archived.',
          no_access: 'The lab is not assigned to this learner.',
          session_blocked: 'A trainer has blocked this learner\'s sessions.',
          no_plan: 'The learner has no plan in the organization where the lab would run.',
          subscription_past_due: 'The payment for the learner\'s plan is overdue.',
          exam_already_submitted: 'The learner has already handed in this exam.',
          server_conflict: 'The requested server is not the one the assignment names.',
          local_machine_unavailable: 'The learner\'s browser cannot run this lab\'s machine.',
          exam_needs_server: 'This lab contains an exam, and an exam always runs on our servers so that the grade stays reliable. Set the lab to run on our servers.',
          lab_too_big_for_browser: 'This lab has too many machines, switches or cables to run in the browser. Set the lab to run on our servers.',
          machine_needs_server: 'One of this lab\'s machines is a virtual machine or has extra disks, and the browser cannot run it. Set the lab to run on our servers.',
          needs_container: 'This lab needs a server and cannot run in the browser. Set the lab to run on our servers.',
          needs_paid_plan: 'With the learner\'s plan, labs run in their browser only, and this lab runs on our servers.',
          needs_paid_plan_or_device: 'With the learner\'s plan, labs run in their browser only, and their browser cannot start this lab\'s machine. They can open it on another computer, with enough memory and a recent browser.',
          desktop_unavailable: 'This lab needs its desktop, which cannot open for this learner: the lab would run on a server, or desktops are off on this platform.',
          servers_required: 'The organization runs its labs on the servers only, and this lab would run in the learner\'s browser.',
          server_not_allowed: 'The learner\'s plan or organization does not allow the server this lab runs on.',
          no_distribution: 'No image in the catalogue fits this lab.',
          declared_image_unavailable: 'The image this lab declares is not installed on its server.',
          multi_machine_labs_off: 'This lab has several machines, and labs with several machines are off on this platform.',
          too_many_machines: 'This lab has more than 16 machines, the most a lab may have.',
          not_in_plan: 'The learner\'s plan does not include the main machine\'s size, or a feature it needs.',
          size_over_plan: 'The lab needs {cpu} vCPU and {memory} in all; the learner\'s plan allows {planCpu} vCPU and {planMemory}.',
          size_over_plan_unsized: 'All the lab\'s machines together need more than the learner\'s plan allows.',
          session_exists: 'The learner already has a run of this lab in progress, which they can resume.',
          budget_exhausted: 'The learner\'s running sessions use too much of their plan right now.',
          disk_quota_exceeded: 'The lab needs more extra disk space than the organization has left in its disk quota.',
          unknown: 'The lab cannot start for this learner.'
        },
        needs: 'The lab needs {count} machine, {cpu} vCPU and {memory}. | The lab needs {count} machine, {cpu} vCPU and {memory}. | The lab needs {count} machines, {cpu} vCPU and {memory}.',
        plan: 'The plan {name} allows {cpu} vCPU and {memory}.'
      }
    },
    fr: {
      launchCheck: {
        reason: {
          scenario_archived: 'Le lab est archivé.',
          no_access: 'Le lab n\'est pas assigné à cet apprenant.',
          session_blocked: 'Un formateur a bloqué les sessions de cet apprenant.',
          no_plan: 'L\'apprenant n\'a pas d\'offre dans l\'organisation où le lab tournerait.',
          subscription_past_due: 'Le paiement de l\'offre de l\'apprenant est en retard.',
          exam_already_submitted: 'L\'apprenant a déjà rendu cet examen.',
          server_conflict: 'Le serveur demandé n\'est pas celui que nomme l\'assignation.',
          local_machine_unavailable: 'Le navigateur de l\'apprenant ne peut pas lancer la machine de ce lab.',
          exam_needs_server: 'Ce lab contient un examen, et un examen tourne toujours sur nos serveurs pour que la note reste fiable. Réglez le lab pour qu\'il tourne sur nos serveurs.',
          lab_too_big_for_browser: 'Ce lab a trop de machines, de switchs ou de câbles pour tourner dans le navigateur. Réglez le lab pour qu\'il tourne sur nos serveurs.',
          machine_needs_server: 'Une machine de ce lab est une machine virtuelle ou a des disques supplémentaires, et le navigateur ne peut pas la faire tourner. Réglez le lab pour qu\'il tourne sur nos serveurs.',
          needs_container: 'Ce lab a besoin d\'un serveur et ne peut pas tourner dans le navigateur. Réglez le lab pour qu\'il tourne sur nos serveurs.',
          needs_paid_plan: 'Avec l\'offre de l\'apprenant, les labs tournent dans son navigateur uniquement, et ce lab tourne sur nos serveurs.',
          needs_paid_plan_or_device: 'Avec l\'offre de l\'apprenant, les labs tournent dans son navigateur uniquement, et ce navigateur ne peut pas lancer la machine de ce lab. L\'apprenant peut l\'ouvrir sur un autre ordinateur, avec assez de mémoire et un navigateur récent.',
          desktop_unavailable: 'Ce lab a besoin de son bureau, qui ne peut pas s\'ouvrir pour cet apprenant\u00a0: le lab tournerait sur un serveur, ou les bureaux sont désactivés sur cette plateforme.',
          servers_required: 'L\'organisation fait tourner ses labs sur les serveurs seulement, et ce lab tournerait dans le navigateur de l\'apprenant.',
          server_not_allowed: 'L\'offre ou l\'organisation de l\'apprenant n\'autorise pas le serveur de ce lab.',
          no_distribution: 'Aucune image du catalogue ne convient à ce lab.',
          declared_image_unavailable: 'L\'image que déclare ce lab n\'est pas installée sur son serveur.',
          multi_machine_labs_off: 'Ce lab a plusieurs machines, et les labs à plusieurs machines sont désactivés sur cette plateforme.',
          too_many_machines: 'Ce lab a plus de 16 machines, le maximum pour un lab.',
          not_in_plan: 'L\'offre de l\'apprenant n\'inclut pas la taille de la machine principale, ou une fonction dont elle a besoin.',
          size_over_plan: 'Le lab demande {cpu} vCPU et {memory} au total ; l\'offre de l\'apprenant permet {planCpu} vCPU et {planMemory}.',
          size_over_plan_unsized: 'Les machines du lab demandent ensemble plus que ce que permet l\'offre de l\'apprenant.',
          session_exists: 'L\'apprenant a déjà une session de ce lab en cours : elle peut être reprise.',
          budget_exhausted: 'Les sessions en cours de l\'apprenant utilisent trop de son offre en ce moment.',
          disk_quota_exceeded: 'Le lab demande plus de disques supplémentaires qu\'il n\'en reste dans le quota de l\'organisation.',
          unknown: 'Le lab ne peut pas démarrer pour cet apprenant.'
        },
        needs: 'Le lab demande {count} machine, {cpu} vCPU et {memory}. | Le lab demande {count} machine, {cpu} vCPU et {memory}. | Le lab demande {count} machines, {cpu} vCPU et {memory}.',
        plan: 'L\'offre {name} permet {cpu} vCPU et {memory}.'
      }
    }
  })

  /**
   * The sentence for a refusal code (`reason`, or `now_reason` for fits_now);
   * `coreMessage` is ocf-core's own sentence for it, shown for a code not listed here.
   */
  function reasonSentence(reason: string | undefined, coreMessage: string | undefined, result: LaunchCheckResult): string {
    if (reason === 'size_over_plan') {
      const { needs, plan } = result
      if (!needs || !plan) return t('launchCheck.reason.size_over_plan_unsized')
      return t('launchCheck.reason.size_over_plan', {
        cpu: formatMcpuAsVcpu(needs.cpu), memory: formatMemoryMb(needs.memory_mb),
        planCpu: formatMcpuAsVcpu(plan.max_cpu), planMemory: formatMemoryMb(plan.max_memory_mb)
      })
    }
    if (reason && REASONS.includes(reason)) return t(`launchCheck.reason.${reason}`)
    return coreMessage || t('launchCheck.reason.unknown')
  }

  function needsLine(result: LaunchCheckResult): string {
    const needs = result.needs
    if (!needs) return ''
    return t('launchCheck.needs', { count: needs.machines, cpu: formatMcpuAsVcpu(needs.cpu), memory: formatMemoryMb(needs.memory_mb) }, needs.machines)
  }

  function planLine(result: LaunchCheckResult): string {
    const plan = result.plan
    if (!plan) return ''
    return t('launchCheck.plan', { name: plan.name, cpu: formatMcpuAsVcpu(plan.max_cpu), memory: formatMemoryMb(plan.max_memory_mb) })
  }

  return { reasonSentence, needsLine, planLine }
}
