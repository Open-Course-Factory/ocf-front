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

interface Finding {
  code: string
  severity: Severity
  detail?: string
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
        zero_budget: 'This plan has {detail}: nobody can start a machine with it, not even an administrator.',
        affords_no_size: 'The budget is too small for the smallest machine ({detail}). The plan looks ready, but it starts nothing.',
        dangling_plan_reference: 'This plan is deleted, and {detail}. Those subscriptions no longer give any right.',
        catalog_without_price: 'This plan is {detail}: checkout cannot charge for it, and a customer who picks it gets stuck.',
        axis_imbalance: 'The two budgets do not agree: {detail}. The smaller one sets the real number of machines.'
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
        zero_budget: "Ce plan n'a {detail}\u00a0: personne ne peut démarrer de machine avec, pas même un administrateur.",
        affords_no_size: 'Le budget est trop petit pour la plus petite machine ({detail}). Le plan semble prêt, mais il ne lance rien.',
        dangling_plan_reference: 'Ce plan est supprimé, et {detail}. Ces abonnements ne donnent plus aucun droit.',
        catalog_without_price: 'Ce plan est {detail}\u00a0: le paiement ne peut rien facturer, et un client qui le choisit reste bloqué.',
        axis_imbalance: 'Les deux budgets ne concordent pas\u00a0: {detail}. Le plus petit fixe le nombre réel de machines.'
      }
    }
  }
})

function sentence(finding: Finding): string {
  return t(`planHealth.codes.${finding.code}`, { detail: finding.detail || '' })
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
