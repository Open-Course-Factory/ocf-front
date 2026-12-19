<!-- Nettoyage des factures (board 460, InvoiceCleanup, decision 17): the list
     of invoices always comes first (Stripe's dry run), every one found is
     chosen, and nothing changes in Stripe until a confirmation that says how
     many invoices and how much. Changing the criteria drops the list. -->
<template>
  <PageFrame>
    <PageHeader :title="t('invoiceCleanup.title')" :intro="t('invoiceCleanup.subtitle')" />

    <section class="labinux-panel" aria-labelledby="invoice-cleanup-setup">
      <h2 id="invoice-cleanup-setup" class="labinux-panel-title">{{ t('invoiceCleanup.setupTitle') }}</h2>
      <div class="labinux-invoice-setup">
        <div class="labinux-field">
          <label for="invoice-cleanup-action" class="labinux-field-label">{{ t('invoiceCleanup.action') }}</label>
          <select id="invoice-cleanup-action" v-model="criteria.action" class="labinux-input">
            <option value="void">{{ t('invoiceCleanup.actions.void') }}</option>
            <option value="uncollectible">{{ t('invoiceCleanup.actions.uncollectible') }}</option>
          </select>
          <span class="labinux-field-help">{{ t(`invoiceCleanup.actionHints.${criteria.action}`) }}</span>
        </div>
        <div class="labinux-field">
          <label for="invoice-cleanup-days" class="labinux-field-label">{{ t('invoiceCleanup.olderThan') }}</label>
          <span class="labinux-invoice-days">
            <input id="invoice-cleanup-days" v-model.number="criteria.olderThanDays" type="number" min="0" class="labinux-input" />
            {{ t('invoiceCleanup.days') }}
          </span>
          <span v-if="criteria.olderThanDays < 0" class="labinux-field-help is-error">{{ t('invoiceCleanup.daysError') }}</span>
        </div>
        <div class="labinux-field">
          <label for="invoice-cleanup-status" class="labinux-field-label">{{ t('invoiceCleanup.status') }}</label>
          <select id="invoice-cleanup-status" v-model="criteria.status" class="labinux-input">
            <option v-for="status in STATUS_FILTERS" :key="status" :value="status">{{ t(`invoiceCleanup.statusFilters.${status}`) }}</option>
          </select>
        </div>
      </div>
      <div class="labinux-invoice-buttons">
        <button type="button" class="labinux-btn is-primary" :disabled="processing || criteria.olderThanDays < 0" data-testid="invoices-preview" @click="showInvoices">
          {{ t('invoiceCleanup.show') }}
        </button>
        <button type="button" class="labinux-btn is-quiet" :disabled="processing" @click="reset">{{ t('invoiceCleanup.reset') }}</button>
      </div>
    </section>

    <section v-if="results" class="labinux-panel" aria-labelledby="invoice-cleanup-results" data-testid="invoices-results">
      <h2 id="invoice-cleanup-results" class="labinux-panel-title">{{ t('invoiceCleanup.resultsTitle') }}</h2>
      <p v-if="!done" class="labinux-panel-intro">{{ t('invoiceCleanup.resultsIntro') }}</p>

      <!-- ponytail: plain tiles; they move to part B's Common/FigureTile.vue once !806 merges. -->
      <dl class="labinux-invoice-tiles">
        <div><dt>{{ t('invoiceCleanup.tiles.found') }}</dt><dd>{{ results.processed_invoices ?? rows.length }}</dd></div>
        <div><dt>{{ t('invoiceCleanup.tiles.kept') }}</dt><dd>{{ results.cleaned_invoices ?? rows.length }}</dd></div>
        <div><dt>{{ t('invoiceCleanup.tiles.skipped') }}</dt><dd>{{ results.skipped_invoices ?? skipped.length }}</dd></div>
        <div :class="{ 'is-alarm': failed.length }"><dt>{{ t('invoiceCleanup.tiles.failed') }}</dt><dd>{{ results.failed_invoices ?? failed.length }}</dd></div>
        <div><dt>{{ t('invoiceCleanup.tiles.total') }}</dt><dd>{{ money(results.total_amount_cleaned ?? 0) }}</dd></div>
      </dl>

      <p v-if="done" class="labinux-notice labinux-notice--success" role="status" data-testid="invoices-done">
        <CircleCheck :size="18" aria-hidden="true" />{{ doneSentence }}
      </p>

      <EntityTable
        :columns="columns"
        :rows="rows"
        row-key="invoice_id"
        searchable
        :search-filter="matchesInvoice"
        :search-placeholder="t('invoiceCleanup.searchPlaceholder')"
        :initial-sort="{ key: 'created_at', dir: 'desc' }"
        :empty-text="t('invoiceCleanup.empty')"
        :label="t('invoiceCleanup.resultsTitle')"
        :row-class="(row) => ({ 'is-chosen': !done && chosen.has(row.invoice_id) })"
      >
        <template #toolbar-extra>
          <button type="button" class="labinux-btn" data-testid="invoices-export" @click="exportCsv">{{ t('invoiceCleanup.export') }}</button>
        </template>
        <template #cell-pick="{ row }">
          <input
            v-if="!done"
            type="checkbox"
            :checked="chosen.has(row.invoice_id)"
            :aria-label="t('invoiceCleanup.pick', { number: row.invoice_number || row.invoice_id })"
            :data-testid="`invoice-pick-${row.invoice_id}`"
            @change="toggle(row.invoice_id)"
          />
        </template>
        <template #cell-invoice_number="{ row }">
          <span class="labinux-invoice-number">{{ row.invoice_number || '—' }}</span>
          <code>{{ row.invoice_id }}</code>
        </template>
        <template #cell-customer_id="{ row }"><code>{{ row.customer_id }}</code></template>
        <template #cell-amount="{ row }">{{ money(row.amount) }}</template>
        <template #cell-original_status="{ row }">{{ statusLabel(row.original_status) }}</template>
        <template #cell-created_at="{ row }">{{ formatDate(row.created_at) }}</template>
        <template #cell-result="{ row }">
          <StateLabel :tone="done ? 'success' : 'muted'">{{ resultLabel(row) }}</StateLabel>
        </template>
      </EntityTable>

      <div v-if="!done" class="labinux-invoice-selection" data-testid="invoices-selection">
        <span>
          <strong>{{ t(chosenCount === 1 ? 'invoiceCleanup.chosenOne' : 'invoiceCleanup.chosenMany', { count: chosenCount }) }}</strong>{{ t('invoiceCleanup.chosenTotal', { amount: money(chosenAmount) }) }}
        </span>
        <button type="button" class="labinux-btn is-quiet is-small" @click="chooseAll">{{ t('invoiceCleanup.chooseAll') }}</button>
        <button type="button" class="labinux-btn is-quiet is-small" data-testid="invoices-choose-none" @click="chosen.clear()">{{ t('invoiceCleanup.chooseNone') }}</button>
        <button type="button" class="labinux-btn is-danger" :disabled="chosenCount === 0 || processing" data-testid="invoices-execute" @click="confirming = true">
          {{ actionButton }}
        </button>
      </div>

      <p v-if="!done && chosenCount > LARGE_SELECTION" class="labinux-notice labinux-notice--warning" role="status">
        <TriangleAlert :size="18" aria-hidden="true" />{{ t('invoiceCleanup.largeSelection', { count: chosenCount }) }}
      </p>

      <details v-if="skipped.length">
        <summary>{{ t(skipped.length === 1 ? 'invoiceCleanup.skippedOne' : 'invoiceCleanup.skippedMany', { count: skipped.length }) }}</summary>
        <ul><li v-for="(reason, index) in skipped" :key="index">{{ reason }}</li></ul>
      </details>
      <details v-if="failed.length">
        <summary>{{ t(failed.length === 1 ? 'invoiceCleanup.failedOne' : 'invoiceCleanup.failedMany', { count: failed.length }) }}</summary>
        <ul><li v-for="(error, index) in failed" :key="index">{{ error }}</li></ul>
      </details>
    </section>

    <BaseModal :visible="confirming" :title="confirmTitle" size="small" :is-loading="processing" @close="confirming = false">
      <p class="labinux-invoice-confirm">{{ confirmMessage }}</p>
      <template #footer>
        <button type="button" class="labinux-btn" :disabled="processing" data-testid="invoices-keep" @click="confirming = false">{{ t('invoiceCleanup.keep') }}</button>
        <button type="button" class="labinux-btn is-danger" :disabled="processing" data-testid="invoices-confirm" @click="execute">{{ actionButton }}</button>
      </template>
    </BaseModal>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import axios from 'axios'
import { CircleCheck, TriangleAlert } from 'lucide-vue-next'
import { useTranslations } from '../../../composables/useTranslations'
import { useNotification } from '../../../composables/useNotification'
import { useFormatters } from '../../../composables/useFormatters'
import { sanitizeCSVField } from '../../../utils/csv'
import { downloadCsv } from '../../../utils/download'
import type { TableColumn } from '../../../utils/tableColumns'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'
import StateLabel from '../../Common/StateLabel.vue'
import EntityTable from '../../Generic/EntityTable.vue'
import BaseModal from '../../Modals/BaseModal.vue'

interface CleanedInvoice {
  invoice_id: string
  invoice_number?: string
  customer_id: string
  amount: number
  currency: string
  original_status: string
  action_taken: string
  created_at: string
}

interface CleanupResponse {
  dry_run: boolean
  currency?: string
  processed_invoices?: number
  cleaned_invoices?: number
  skipped_invoices?: number
  failed_invoices?: number
  total_amount_cleaned?: number
  cleaned_details?: CleanedInvoice[]
  skipped_details?: string[]
  failed_details?: string[]
}

type CleanupAction = 'void' | 'uncollectible'

const STATUS_FILTERS = ['all', 'draft', 'open', 'uncollectible'] as const
// Past this many chosen invoices, the page asks the admin to read the list again.
const LARGE_SELECTION = 50

const { t } = useTranslations({
  en: {
    invoiceCleanup: {
      title: 'Invoice cleanup',
      subtitle: 'Void old unpaid invoices or write them off. You always see the list of invoices before Stripe changes anything.',
      setupTitle: 'Choose the invoices',
      action: 'Action',
      actions: { void: 'Void the invoice', uncollectible: 'Write off as uncollectible' },
      actionHints: {
        void: 'Stripe cancels the invoice for good: it can never be reopened.',
        uncollectible: 'Stripe stops asking for payment and keeps the invoice in the history.'
      },
      olderThan: 'Invoices created more than',
      days: 'days ago',
      daysError: 'Enter 0 or more.',
      status: 'Status',
      statusFilters: { all: 'Drafts and open', draft: 'Drafts', open: 'Open', uncollectible: 'Uncollectible' },
      show: 'Show the invoices',
      reset: 'Reset',
      resultsTitle: 'Invoices to process',
      resultsIntro: 'Nothing changes in Stripe until you confirm.',
      tiles: { found: 'Invoices found', kept: 'Kept', skipped: 'Skipped', failed: 'Failed', total: 'Amount kept' },
      searchPlaceholder: 'Search by invoice number or customer',
      empty: 'No invoice matches these criteria.',
      export: 'Export to CSV',
      pick: 'Choose invoice {number}',
      colInvoice: 'Invoice',
      colCustomer: 'Customer',
      colAmount: 'Amount',
      colStatus: 'Status',
      colCreated: 'Created on',
      colResult: 'Result',
      csvInvoiceId: 'Invoice ID',
      csvCurrency: 'Currency',
      invoiceStatus: { draft: 'Draft', open: 'Open', uncollectible: 'Uncollectible', void: 'Void', paid: 'Paid' },
      result: {
        void: 'To void', uncollectible: 'To write off', notChosen: 'Not chosen',
        doneVoid: 'Voided', doneUncollectible: 'Written off'
      },
      chosenOne: '{count} invoice chosen',
      chosenMany: '{count} invoices chosen',
      chosenTotal: ', {amount} in total.',
      chooseAll: 'Choose all',
      chooseNone: 'Choose none',
      button: {
        voidOne: 'Void {count} invoice', voidMany: 'Void {count} invoices',
        uncollectibleOne: 'Write off {count} invoice', uncollectibleMany: 'Write off {count} invoices'
      },
      confirmTitle: {
        voidOne: 'Void {count} invoice?', voidMany: 'Void {count} invoices?',
        uncollectibleOne: 'Write off {count} invoice?', uncollectibleMany: 'Write off {count} invoices?'
      },
      confirmMessage: {
        void: 'Stripe will void {count} invoices, for {amount} in total. A voided invoice can never be reopened.',
        uncollectible: 'Stripe will write off {count} invoices, for {amount} in total. They stay in the history, with no reminder.'
      },
      doneSentence: {
        void: 'Stripe voided {count} invoices, for {amount} in total.',
        uncollectible: 'Stripe wrote off {count} invoices, for {amount} in total.'
      },
      keep: 'Keep the invoices',
      largeSelection: 'You chose {count} invoices. Read the list again before you go on.',
      skippedOne: '{count} invoice skipped',
      skippedMany: '{count} invoices skipped',
      failedOne: '{count} invoice failed',
      failedMany: '{count} invoices failed',
      error: 'Labinux could not reach Stripe. Try again in a moment.'
    }
  },
  fr: {
    invoiceCleanup: {
      title: 'Nettoyage des factures',
      subtitle: 'Annulez ou classez comme irrécouvrables les vieilles factures impayées. Vous voyez toujours la liste des factures avant que Stripe ne change quoi que ce soit.',
      setupTitle: 'Choisir les factures',
      action: 'Action',
      actions: { void: 'Annuler la facture', uncollectible: 'Classer comme irrécouvrable' },
      actionHints: {
        void: 'Stripe annule la facture pour de bon\u00a0: elle ne peut plus être rouverte.',
        uncollectible: 'Stripe arrête de réclamer le paiement et garde la facture dans l\'historique.'
      },
      olderThan: 'Factures créées il y a plus de',
      days: 'jours',
      daysError: 'Indiquez 0 ou plus.',
      status: 'Statut',
      statusFilters: { all: 'Brouillons et ouvertes', draft: 'Brouillons', open: 'Ouvertes', uncollectible: 'Irrécouvrables' },
      show: 'Afficher les factures',
      reset: 'Réinitialiser',
      resultsTitle: 'Factures à traiter',
      resultsIntro: 'Rien ne change dans Stripe tant que vous n\'avez pas confirmé.',
      tiles: { found: 'Factures trouvées', kept: 'Retenues', skipped: 'Ignorées', failed: 'En échec', total: 'Montant retenu' },
      searchPlaceholder: 'Chercher par numéro de facture ou client',
      empty: 'Aucune facture ne correspond à ces critères.',
      export: 'Exporter en CSV',
      pick: 'Choisir la facture {number}',
      colInvoice: 'Facture',
      colCustomer: 'Client',
      colAmount: 'Montant',
      colStatus: 'Statut',
      colCreated: 'Créée le',
      colResult: 'Résultat',
      csvInvoiceId: 'Identifiant de la facture',
      csvCurrency: 'Devise',
      invoiceStatus: { draft: 'Brouillon', open: 'Ouverte', uncollectible: 'Irrécouvrable', void: 'Annulée', paid: 'Payée' },
      result: {
        void: 'À annuler', uncollectible: 'À classer', notChosen: 'Non choisie',
        doneVoid: 'Annulée', doneUncollectible: 'Classée irrécouvrable'
      },
      chosenOne: '{count} facture choisie',
      chosenMany: '{count} factures choisies',
      chosenTotal: ', {amount} au total.',
      chooseAll: 'Tout choisir',
      chooseNone: 'Ne rien choisir',
      button: {
        voidOne: 'Annuler {count} facture', voidMany: 'Annuler {count} factures',
        uncollectibleOne: 'Classer {count} facture', uncollectibleMany: 'Classer {count} factures'
      },
      confirmTitle: {
        voidOne: 'Annuler {count} facture\u00a0?', voidMany: 'Annuler {count} factures\u00a0?',
        uncollectibleOne: 'Classer {count} facture comme irrécouvrable\u00a0?', uncollectibleMany: 'Classer {count} factures comme irrécouvrables\u00a0?'
      },
      confirmMessage: {
        void: 'Stripe va annuler {count} factures, pour {amount} au total. Une facture annulée ne peut plus être rouverte.',
        uncollectible: 'Stripe va classer {count} factures comme irrécouvrables, pour {amount} au total. Elles restent dans l\'historique, sans relance.'
      },
      doneSentence: {
        void: 'Stripe a annulé {count} factures, pour {amount} au total.',
        uncollectible: 'Stripe a classé {count} factures comme irrécouvrables, pour {amount} au total.'
      },
      keep: 'Garder les factures',
      largeSelection: 'Vous avez choisi {count} factures. Relisez la liste avant de continuer.',
      skippedOne: '{count} facture ignorée',
      skippedMany: '{count} factures ignorées',
      failedOne: '{count} facture en échec',
      failedMany: '{count} factures en échec',
      error: 'Labinux n\'a pas pu joindre Stripe. Réessayez dans un instant.'
    }
  }
})

const { showError } = useNotification()
const { formatDate, formatPrice } = useFormatters()

const criteria = reactive({ action: 'void' as CleanupAction, olderThanDays: 90, status: 'all' as (typeof STATUS_FILTERS)[number] })
const results = ref<CleanupResponse | null>(null)
const chosen = reactive(new Set<string>())
const processing = ref(false)
const confirming = ref(false)

// The list answers the criteria it was asked with: other criteria, no list.
watch(criteria, () => { results.value = null })

const done = computed(() => results.value?.dry_run === false)
const rows = computed(() => results.value?.cleaned_details ?? [])
const skipped = computed(() => results.value?.skipped_details ?? [])
const failed = computed(() => results.value?.failed_details ?? [])
const currency = computed(() => results.value?.currency ?? 'eur')

const money = (cents: number) => formatPrice(cents, currency.value)

const chosenCount = computed(() => chosen.size)
const chosenAmount = computed(() => rows.value.filter(row => chosen.has(row.invoice_id)).reduce((sum, row) => sum + row.amount, 0))

const countKey = (count: number) => (count === 1 ? 'One' : 'Many')
const actionButton = computed(() => t(`invoiceCleanup.button.${criteria.action}${countKey(chosenCount.value)}`, { count: chosenCount.value }))
const confirmTitle = computed(() => t(`invoiceCleanup.confirmTitle.${criteria.action}${countKey(chosenCount.value)}`, { count: chosenCount.value }))
const confirmMessage = computed(() => t(`invoiceCleanup.confirmMessage.${criteria.action}`, { count: chosenCount.value, amount: money(chosenAmount.value) }))
const doneSentence = computed(() => t(`invoiceCleanup.doneSentence.${criteria.action}`, {
  count: results.value?.cleaned_invoices ?? rows.value.length,
  amount: money(results.value?.total_amount_cleaned ?? 0)
}))

const columns = computed<TableColumn<CleanedInvoice>[]>(() => [
  { key: 'pick', label: '' },
  { key: 'invoice_number', label: t('invoiceCleanup.colInvoice'), sortable: true },
  { key: 'customer_id', label: t('invoiceCleanup.colCustomer') },
  { key: 'amount', label: t('invoiceCleanup.colAmount'), sortable: true, numeric: true, sortValue: row => row.amount },
  { key: 'original_status', label: t('invoiceCleanup.colStatus'), sortable: true },
  { key: 'created_at', label: t('invoiceCleanup.colCreated'), sortable: true, sortValue: row => Date.parse(row.created_at) || 0 },
  { key: 'result', label: t('invoiceCleanup.colResult') }
])

function matchesInvoice(row: CleanedInvoice, query: string): boolean {
  const q = query.toLowerCase()
  return [row.invoice_id, row.invoice_number, row.customer_id].some(value => value?.toLowerCase().includes(q))
}

const statusLabel = (status: string) => t(`invoiceCleanup.invoiceStatus.${status}`)

function resultLabel(row: CleanedInvoice): string {
  if (done.value) return t(row.action_taken === 'uncollectible' ? 'invoiceCleanup.result.doneUncollectible' : 'invoiceCleanup.result.doneVoid')
  return chosen.has(row.invoice_id) ? t(`invoiceCleanup.result.${criteria.action}`) : t('invoiceCleanup.result.notChosen')
}

function toggle(id: string) {
  if (chosen.has(id)) chosen.delete(id)
  else chosen.add(id)
}

function chooseAll() {
  for (const row of rows.value) chosen.add(row.invoice_id)
}

async function cleanup(body: Record<string, unknown>): Promise<CleanupResponse | null> {
  processing.value = true
  try {
    return (await axios.post('/invoices/admin/cleanup', body)).data
  } catch (err: any) {
    showError(err.response?.data?.error_message || err.response?.data?.message || t('invoiceCleanup.error'))
    return null
  } finally {
    processing.value = false
  }
}

// Always a dry run: the page shows the list before anything changes (decision 17).
async function showInvoices() {
  const body: Record<string, unknown> = { action: criteria.action, older_than_days: Number(criteria.olderThanDays), dry_run: true }
  if (criteria.status !== 'all') body.status = criteria.status
  const preview = await cleanup(body)
  if (!preview) return
  results.value = preview
  chosen.clear()
  chooseAll()
}

async function execute() {
  const outcome = await cleanup({ action: criteria.action, invoice_ids: [...chosen], dry_run: false })
  confirming.value = false
  if (!outcome) return
  results.value = outcome
  chosen.clear()
}

function reset() {
  Object.assign(criteria, { action: 'void', olderThanDays: 90, status: 'all' })
  results.value = null
  chosen.clear()
}

function exportCsv() {
  const headers = [
    t('invoiceCleanup.csvInvoiceId'), t('invoiceCleanup.colInvoice'), t('invoiceCleanup.colCustomer'), t('invoiceCleanup.colAmount'),
    t('invoiceCleanup.csvCurrency'), t('invoiceCleanup.colStatus'), t('invoiceCleanup.colResult'), t('invoiceCleanup.colCreated')
  ]
  const lines = rows.value.map(row => [
    sanitizeCSVField(row.invoice_id),
    sanitizeCSVField(row.invoice_number || ''),
    sanitizeCSVField(row.customer_id),
    // No formula guard on the amount: a negative amount must stay a number.
    `"${(row.amount / 100).toFixed(2)}"`,
    sanitizeCSVField(row.currency),
    sanitizeCSVField(statusLabel(row.original_status)),
    sanitizeCSVField(resultLabel(row)),
    sanitizeCSVField(row.created_at)
  ].join(','))
  downloadCsv([headers.join(','), ...lines].join('\n'), `invoice-cleanup-${new Date().toISOString().split('T')[0]}.csv`)
}
</script>

<style scoped>
.labinux-invoice-setup {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px 24px;
  align-items: start;
}

.labinux-invoice-days {
  display: flex;
  align-items: center;
  gap: 8px;
}

.labinux-invoice-days .labinux-input {
  width: 120px;
}

.labinux-invoice-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.labinux-invoice-tiles {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 0;
}

.labinux-invoice-tiles > div {
  display: flex;
  flex: 1 1 150px;
  flex-direction: column-reverse;
  padding: 12px 14px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
}

.labinux-invoice-tiles dt {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-normal);
}

.labinux-invoice-tiles dd {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
}

.labinux-invoice-tiles .is-alarm {
  border-color: var(--color-danger-border);
}

.labinux-invoice-tiles .is-alarm dd {
  color: var(--color-danger-text);
}

.labinux-invoice-number {
  display: block;
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

code {
  color: var(--color-text-muted);
}

/* The checkbox column is narrow, not a title column. */
:deep(.labinux-table td:first-child),
:deep(.labinux-table th:first-child) {
  width: 44px;
  min-width: 0;
}

:deep(tr.is-chosen td) {
  background: var(--color-primary-bg);
}

.labinux-invoice-selection {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 0 4px;
  border-top: var(--border-width-thin) solid var(--color-border-light);
  color: var(--color-text-primary);
}

.labinux-invoice-selection > .labinux-btn.is-danger {
  margin-left: auto;
}

.labinux-invoice-confirm {
  margin: 0;
  font-size: var(--font-size-base);
}

details {
  font-size: var(--font-size-control);
}

summary {
  min-height: 32px;
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

@media (max-width: 768px) {
  .labinux-invoice-setup {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
