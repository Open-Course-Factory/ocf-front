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

export interface LaunchCheckResult {
  user_id: string
  scenario_id: string
  organization_id?: string | null
  can_launch: boolean
  /** Present only when can_launch is false. */
  reason?: string
  message?: string
  fits_now?: boolean
  now_reason?: string
  now_message?: string
  /** Absent when the check refused before sizing the machines, or for a lab in the browser. */
  needs?: { machines: number, cpu: number, memory_mb: number }
  /** Absent when the learner has no plan. */
  plan?: { name: string, max_cpu: number, max_memory_mb: number }
}

const REASONS = [
  'scenario_archived', 'no_access', 'session_blocked', 'no_plan', 'subscription_past_due',
  'exam_already_submitted', 'server_conflict', 'local_machine_unavailable', 'needs_container',
  'desktop_unavailable', 'server_not_allowed', 'no_distribution', 'declared_image_unavailable',
  'multi_machine_labs_off', 'too_many_machines', 'not_in_plan', 'session_exists', 'budget_exhausted'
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
          needs_container: 'This lab needs a container, and none is available for this learner.',
          desktop_unavailable: 'This lab needs a desktop, and desktops are off on this platform.',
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
          needs_container: 'Ce lab a besoin d\'un conteneur, et aucun n\'est disponible pour cet apprenant.',
          desktop_unavailable: 'Ce lab a besoin d\'un bureau graphique, et les bureaux sont désactivés sur cette plateforme.',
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
