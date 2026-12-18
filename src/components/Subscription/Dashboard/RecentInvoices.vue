<!-- The last three invoices on Mon abonnement (board 458, Main), each one
     downloadable, and the way to all of them. -->
<template>
  <section class="labinux-panel labinux-recent-invoices" aria-labelledby="recent-invoices-title" data-testid="recent-invoices">
    <div class="labinux-recent-invoices-head">
      <h2 id="recent-invoices-title" class="labinux-panel-title">{{ t('recentInvoices.title') }}</h2>
      <router-link to="/account/invoices" class="labinux-recent-invoices-all">{{ t('recentInvoices.all') }}</router-link>
    </div>
    <p v-if="!invoices.length" class="labinux-panel-intro">
      {{ isLoading ? t('recentInvoices.loading') : t('recentInvoices.none') }}
    </p>
    <table v-else class="labinux-recent-invoices-table">
      <tbody>
        <tr v-for="invoice in invoices" :key="invoice.id" data-testid="recent-invoice">
          <td class="is-lead">{{ invoice.invoice_number || t('recentInvoices.invoice') }}</td>
          <td>{{ invoicesStore.formatDate(invoice.invoice_date) }}</td>
          <td class="is-number">{{ invoicesStore.formatAmount(invoice.amount, invoice.currency) }}</td>
          <td><span class="labinux-pill" :class="statusTone(invoice.status)">{{ invoicesStore.getStatusLabel(invoice.status) }}</span></td>
          <td class="is-action">
            <button
              v-if="invoice.download_url || invoice.stripe_hosted_url"
              type="button"
              class="labinux-btn is-small"
              @click="invoicesStore.downloadInvoice(invoice.id)"
            >
              {{ t('recentInvoices.download') }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useInvoicesStore } from '../../../stores/invoices'
import { useTranslations } from '../../../composables/useTranslations'

const { t } = useTranslations({
  en: {
    recentInvoices: {
      title: 'Latest invoices',
      all: 'All invoices',
      invoice: 'Invoice',
      download: 'Download',
      loading: 'Loading the invoices…',
      none: 'No invoice yet.'
    }
  },
  fr: {
    recentInvoices: {
      title: 'Dernières factures',
      all: 'Toutes les factures',
      invoice: 'Facture',
      download: 'Télécharger',
      loading: 'Chargement des factures…',
      none: "Pas encore de facture."
    }
  }
})

const invoicesStore = useInvoicesStore()
const isLoading = ref(true)
const invoices = computed(() => invoicesStore.entities.slice(0, 3))

function statusTone(status: string) {
  if (status === 'paid') return 'is-success'
  if (status === 'open') return 'is-warning'
  return ''
}

onMounted(async () => {
  await invoicesStore.syncAndLoadInvoices().catch(() => {})
  isLoading.value = false
})
</script>

<style scoped>
.labinux-recent-invoices {
  gap: 12px;
}

.labinux-recent-invoices-head {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.labinux-recent-invoices-head .labinux-panel-title {
  flex: 1;
}

.labinux-recent-invoices-all {
  color: var(--color-link);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
}

.labinux-recent-invoices-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--font-size-control);
}

.labinux-recent-invoices-table td {
  padding: 10px 12px;
  border-bottom: var(--border-width-thin) solid var(--color-bg-tertiary);
  color: var(--color-text-secondary);
}

.labinux-recent-invoices-table td:first-child {
  padding-left: 0;
}

.labinux-recent-invoices-table td.is-lead,
.labinux-recent-invoices-table td.is-number {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-recent-invoices-table td.is-number {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.labinux-recent-invoices-table td.is-action {
  padding: 6px 0 6px 12px;
  text-align: right;
}
</style>
