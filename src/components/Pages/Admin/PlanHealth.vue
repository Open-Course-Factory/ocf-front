<script setup lang="ts">
/**
 * What a subscription plan promises, measured against what it can deliver.
 *
 * Every fault listed here is silent by nature: nothing errors, nothing logs,
 * and the plan looks correct in the admin form. A budget of zero reads as an
 * ordinary row right up until a class cannot start.
 *
 * The advisory is a different kind of entry. It reports nothing broken — a
 * plan whose two budgets afford different numbers of sessions may be priced
 * that way on purpose — but it is the number that makes "this plan affords six
 * terminals" visible before a class of eleven meets it.
 *
 * The page shows nothing when there is nothing wrong. A report that lists its
 * own good news is one people stop reading, and then stop believing.
 */
import axios from 'axios'
import { useTranslations } from '../../../composables/useTranslations'
import { formatMcpuAsVcpu } from '../../../utils/formatters'
import { formatMemoryMb } from '../../../utils/quotaFormatters'
import HealthReport from '../../Admin/HealthReport.vue'

// Mirrors the severity values in ocf-core src/payment/services/planHealth.go.
type Severity = 'blocking' | 'warning' | 'advisory'

// The numbers come as data, each set only by the finding that needs it. An
// older ocf-core leaves them out, and the sentence then goes without them.
// `detail` is ocf-core's English phrase for logs: never shown here.
interface Finding {
  code: string
  severity: Severity
  missing_axes?: ('max_cpu' | 'max_memory_mb')[]
  holders?: number
  size?: string
  sessions_by_cpu?: number
  sessions_by_memory?: number
}

interface PlanHealth {
  plan_id: string
  name: string
  is_active: boolean
  is_catalog: boolean
  is_deleted: boolean
  max_cpu: number
  max_memory_mb: number
  findings: Finding[]
}

const { t } = useTranslations({
  en: {
    planHealth: {
      title: 'Plan health',
      subtitle: 'This page lists what a plan promises and cannot deliver. Nobody is warned: it shows when a customer cannot start a machine.',
      refresh: 'Check again',
      allWell: 'Every plan keeps its promises.',
      allWellHint: 'No plan is without a budget, no deleted plan still gives rights, and every plan in the catalogue has a price.',
      loadError: 'The report could not be read. Click "Check again" in a moment.',
      deleted: 'Deleted',
      inactive: 'Inactive',
      catalogue: 'In catalogue',
      planName: 'Plan {name}',
      budget: 'Budget: {cpu} vCPU and {memory} of memory.',
      edit: 'Edit the plan',
      blocking: 'Blocking',
      warning: 'Warning',
      advisory: 'Worth knowing',
      count: {
        blocking: '{n} blocking problem | {n} blocking problems',
        warning: '{n} warning | {n} warnings'
      },
      codes: {
        zero_budget: {
          cpu: 'This plan has no CPU budget: nobody, not even an administrator, can start a machine with it.',
          memory: 'This plan has no memory budget: nobody, not even an administrator, can start a machine with it.',
          both: 'This plan has neither a CPU nor a memory budget: nobody, not even an administrator, can start a machine with it.',
          unnamed: 'This plan has no budget: nobody, not even an administrator, can start a machine with it.'
        },
        affords_no_size: 'The budget is too small for the smallest machine. The plan looks ready, but nobody can start a machine with it.',
        dangling_plan_reference: 'This plan is deleted, but {n} subscription or role still points to it and no longer gives any right. | This plan is deleted, but {n} subscriptions or roles still point to it and no longer give any right.',
        dangling_plan_reference_uncounted: 'This plan is deleted, but subscriptions or roles still point to it and no longer give any right.',
        catalog_without_price: 'This plan is in the catalogue but has no Stripe price: Labinux cannot charge for it, and a customer who picks it gets stuck at checkout.',
        axis_imbalance: 'The two budgets do not agree: at size {size}, the CPU budget is enough for {cpu} and the memory budget for {memory}. At most {least} machine can start. | The two budgets do not agree: at size {size}, the CPU budget is enough for {cpu} and the memory budget for {memory}. At most {least} machines can start.',
        axis_imbalance_uncounted: 'The two budgets do not agree. The smaller one decides how many machines can start.'
      }
    }
  },
  fr: {
    planHealth: {
      title: 'Santé des plans',
      subtitle: "Cette page liste ce qu'un plan promet sans pouvoir le tenir. Personne n'en est averti\u00a0: on le découvre quand un client ne peut pas démarrer de machine.",
      refresh: 'Vérifier à nouveau',
      allWell: 'Chaque plan tient ses promesses.',
      allWellHint: "Aucun plan n'est sans budget, aucun plan supprimé ne donne encore de droits, et chaque plan du catalogue a un prix.",
      loadError: 'Impossible de lire le rapport. Cliquez sur "Vérifier à nouveau" dans un instant.',
      deleted: 'Supprimé',
      inactive: 'Inactif',
      catalogue: 'En catalogue',
      planName: 'Plan {name}',
      budget: 'Budget\u00a0: {cpu} vCPU et {memory} de mémoire.',
      edit: 'Modifier le plan',
      blocking: 'Bloquant',
      warning: 'Avertissement',
      advisory: 'Bon à savoir',
      count: {
        blocking: '{n} problème bloquant | {n} problèmes bloquants',
        warning: '{n} avertissement | {n} avertissements'
      },
      codes: {
        zero_budget: {
          cpu: "Ce plan n'a pas de budget CPU\u00a0: personne, pas même un administrateur, ne peut démarrer de machine avec ce plan.",
          memory: "Ce plan n'a pas de budget mémoire\u00a0: personne, pas même un administrateur, ne peut démarrer de machine avec ce plan.",
          both: "Ce plan n'a ni budget CPU ni budget mémoire\u00a0: personne, pas même un administrateur, ne peut démarrer de machine avec ce plan.",
          unnamed: "Ce plan n'a pas de budget\u00a0: personne, pas même un administrateur, ne peut démarrer de machine avec ce plan."
        },
        affords_no_size: 'Le budget est trop petit pour la plus petite machine. Le plan semble prêt, mais personne ne peut démarrer de machine avec ce plan.',
        dangling_plan_reference: 'Ce plan est supprimé, mais {n} abonnement ou rôle y renvoie encore et ne donne plus aucun droit. | Ce plan est supprimé, mais {n} abonnements ou rôles y renvoient encore et ne donnent plus aucun droit.',
        dangling_plan_reference_uncounted: 'Ce plan est supprimé, mais des abonnements ou des rôles y renvoient encore et ne donnent plus aucun droit.',
        catalog_without_price: "Ce plan est au catalogue mais n'a pas de prix Stripe\u00a0: Labinux ne peut rien facturer, et le client qui le choisit reste bloqué au paiement.",
        axis_imbalance: 'Les deux budgets ne concordent pas\u00a0: en taille {size}, le budget CPU suffit pour {cpu} et le budget mémoire pour {memory}. Au plus {least} machine peut démarrer. | Les deux budgets ne concordent pas\u00a0: en taille {size}, le budget CPU suffit pour {cpu} et le budget mémoire pour {memory}. Au plus {least} machines peuvent démarrer.',
        axis_imbalance_uncounted: 'Les deux budgets ne concordent pas. Le plus petit décide du nombre de machines qui peuvent démarrer.'
      }
    }
  }
})

function zeroBudgetSentence(missing: Finding['missing_axes']): string {
  const noCpu = missing?.includes('max_cpu')
  const noMemory = missing?.includes('max_memory_mb')
  if (noCpu && noMemory) return t('planHealth.codes.zero_budget.both')
  if (noCpu) return t('planHealth.codes.zero_budget.cpu')
  if (noMemory) return t('planHealth.codes.zero_budget.memory')
  return t('planHealth.codes.zero_budget.unnamed')
}

function sentence(finding: Finding): string {
  switch (finding.code) {
    case 'zero_budget':
      return zeroBudgetSentence(finding.missing_axes)
    case 'dangling_plan_reference': {
      const n = finding.holders
      if (!n) return t('planHealth.codes.dangling_plan_reference_uncounted')
      return t('planHealth.codes.dangling_plan_reference', { n }, n)
    }
    case 'axis_imbalance': {
      const { size, sessions_by_cpu: cpu, sessions_by_memory: memory } = finding
      if (!size || !cpu || !memory) return t('planHealth.codes.axis_imbalance_uncounted')
      const least = Math.min(cpu, memory)
      return t('planHealth.codes.axis_imbalance', { size, cpu, memory, least }, least)
    }
    default:
      return t(`planHealth.codes.${finding.code}`)
  }
}

/** mCPU is the storage unit; vCPU is what an operator thinks in. */
function budgetLabel(plan: PlanHealth): string {
  return t('planHealth.budget', { cpu: formatMcpuAsVcpu(plan.max_cpu), memory: formatMemoryMb(plan.max_memory_mb) })
}

async function load(): Promise<PlanHealth[]> {
  const response = await axios.get('/subscription-plans/health')
  return response.data || []
}
</script>

<template>
  <HealthReport
    i18n-prefix="planHealth"
    :load="load"
    :item-key="(plan: PlanHealth) => plan.plan_id"
  >
    <template #card-header="{ item: plan }">
      <h2>{{ t('planHealth.planName', { name: plan.name }) }}</h2>
      <span v-if="plan.is_deleted" class="labinux-pill is-danger">{{ t('planHealth.deleted') }}</span>
      <span v-else-if="!plan.is_active" class="labinux-pill">{{ t('planHealth.inactive') }}</span>
      <span v-if="plan.is_catalog" class="labinux-pill is-info">{{ t('planHealth.catalogue') }}</span>
      <router-link
        v-if="!plan.is_deleted"
        class="labinux-planhealth-edit"
        :to="{ name: 'AdminSubscriptionPlans', query: { edit: plan.plan_id } }"
        data-testid="plan-edit-link"
      >{{ t('planHealth.edit') }}</router-link>
    </template>

    <template #card-meta="{ item: plan }">
      <p class="labinux-report-meta">{{ budgetLabel(plan) }}</p>
    </template>

    <template #finding="{ finding }">{{ sentence(finding) }}</template>
  </HealthReport>
</template>

<style scoped>
.labinux-planhealth-edit {
  margin-left: auto;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
}
</style>
