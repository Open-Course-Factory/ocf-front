<!-- Places pour vos apprenants (board 458, Licences "list"): one table of the
     purchases, buying in a dialog, and the wait for a purchase coming back
     from Stripe. -->
<template>
  <PageFrame>
    <PageHeader :title="t('licenseDashboard.title')" :intro="intro">
      <button v-if="canBuyPlaces" type="button" class="labinux-btn is-primary" data-testid="places-buy" @click="showBuy = true">
        <Plus :size="18" aria-hidden="true" />{{ t('licenseDashboard.buy') }}
      </button>
    </PageHeader>

    <div v-if="isPurchaseProcessing" class="labinux-notice is-info" role="status" data-test="purchase-processing">
      <Clock :size="20" aria-hidden="true" />
      <p>{{ t('licenseDashboard.purchaseProcessing') }}</p>
    </div>
    <div v-else-if="purchaseStillProcessing" class="labinux-notice is-warning" role="status" data-test="purchase-still-processing">
      <Clock :size="20" aria-hidden="true" />
      <p>{{ t('licenseDashboard.purchaseStillProcessing') }}</p>
      <button type="button" class="labinux-btn" @click="loadBatches">{{ t('licenseDashboard.refresh') }}</button>
    </div>

    <p v-if="isLoading && batches.length === 0" class="labinux-panel-intro">{{ t('licenseDashboard.loadingBatches') }}</p>

    <section v-else-if="batches.length === 0 && !isPurchaseProcessing && !purchaseStillProcessing" class="labinux-panel" data-testid="places-empty">
      <h2 class="labinux-panel-title">{{ t('licenseDashboard.noBatches') }}</h2>
      <p class="labinux-panel-intro">{{ canBuyPlaces ? t('licenseDashboard.noBatchesDescription') : t('licenseDashboard.ineligible') }}</p>
    </section>

    <section v-else-if="batches.length > 0" class="labinux-table-box" :aria-label="t('licenseDashboard.tableLabel')">
      <div class="labinux-table-scroll">
        <table class="labinux-table">
          <thead>
            <tr>
              <th scope="col" class="labinux-places-col-lead">{{ t('licenseDashboard.columns.purchase') }}</th>
              <th scope="col">{{ t('licenseDashboard.columns.assigned') }}</th>
              <th scope="col">{{ t('licenseDashboard.columns.period') }}</th>
              <th scope="col">{{ t('licenseDashboard.columns.state') }}</th>
              <th scope="col" class="is-actions"><span class="ocf-sr-only">{{ t('licenseDashboard.columns.actions') }}</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="batch in batches" :key="batch.id" data-testid="places-row">
              <td>
                <router-link :to="`/account/places/${batch.id}`" class="labinux-places-name">{{ batchName(batch) }}</router-link>
                <span class="labinux-places-sub">{{ batchSub(batch) }}</span>
              </td>
              <td>
                <span class="labinux-places-used">{{ t('licenseDashboard.used', { assigned: batch.assigned_quantity, total: batch.total_quantity }) }}</span>
                <div class="labinux-places-bar" aria-hidden="true">
                  <div :class="{ 'is-ended': batchPhase(batch) !== 'running' && batchPhase(batch) !== 'upcoming' }" :style="{ width: `${usagePercentage(batch)}%` }"></div>
                </div>
              </td>
              <td>{{ t('licenseDashboard.period', { start: formatDate(batch.current_period_start), end: formatDate(batch.current_period_end) }) }}</td>
              <td><span class="labinux-pill" :class="PHASE_TONES[batchPhase(batch)]" data-testid="places-state">{{ t(`licenseDashboard.phases.${batchPhase(batch)}`) }}</span></td>
              <td>
                <div class="labinux-table-actions">
                  <router-link :to="`/account/places/${batch.id}`" class="labinux-btn is-small">{{ t('licenseDashboard.view') }}</router-link>
                  <DropdownMenu v-if="batch.status === 'active' || isCanceled(batch)" class="labinux-menu">
                    <template #trigger="{ open }">
                      <button type="button" class="labinux-icon-btn" aria-haspopup="menu" :aria-expanded="open" :aria-label="t('licenseDashboard.moreActions', { name: batchName(batch) })">
                        <EllipsisVertical :size="20" aria-hidden="true" />
                      </button>
                    </template>
                    <button v-if="batch.status === 'active'" type="button" role="menuitem" class="labinux-menu-item" @click="openAddLicensesModal(batch)">
                      {{ t('licenseDashboard.addMore') }}
                    </button>
                    <button v-if="isCanceled(batch)" type="button" role="menuitem" class="labinux-menu-item is-danger" @click="confirmDeleteBatch(batch)">
                      {{ t('licenseDashboard.deleteBatch') }}
                    </button>
                  </DropdownMenu>
                  <span v-else class="labinux-icon-btn is-placeholder" aria-hidden="true"></span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <AddLicensesModal
      ref="addLicensesModalRef"
      :visible="showAddLicensesModal"
      :batch="selectedBatch"
      @close="closeAddLicensesModal"
      @added="handleAddLicenses"
    />
    <BuyPlacesDialog :visible="showBuy" @close="closeBuy" />
  </PageFrame>
</template>

<script setup lang="ts">
import { useFormatters } from '../../composables/useFormatters'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useTranslations } from '../../composables/useTranslations'
import { useSubscriptionBatchesStore } from '../../stores/subscriptionBatches'
import { useNotification } from '../../composables/useNotification'
import { extractErrorMessage } from '../../utils/formatters'
import AddLicensesModal from '../Modals/AddLicensesModal.vue'
import BuyPlacesDialog from '../Places/BuyPlacesDialog.vue'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import DropdownMenu from '../Common/DropdownMenu.vue'
import { Clock, EllipsisVertical, Plus } from 'lucide-vue-next'
import { useSeatPurchaseEligibility } from '../../composables/useSeatPurchaseEligibility'
import { useClassGroupsStore } from '../../stores/classGroups'
import type { SubscriptionBatch } from '../../types/entities'

const { t } = useTranslations({
  en: {
    licenseDashboard: {
      title: 'Places for your learners',
      intro: 'Each place gives a learner access to the labs for the time bought.',
      summary: '{batches} purchases, {places} places of which {assigned} assigned.',
      buy: 'Buy places',
      refresh: 'Check again',
      loadingBatches: 'Loading your purchases…',
      noBatches: 'No place bought yet',
      noBatchesDescription: 'Buy places to give your learners access to the labs.',
      ineligible: 'Your plan does not let you buy places for learners.',
      tableLabel: 'Your purchases of places',
      columns: { purchase: 'Purchase', assigned: 'Places assigned', period: 'Period', state: 'State', actions: 'Actions' },
      name: '{name}, {n} places',
      bought: 'Bought on {date}',
      boughtForClass: 'Bought on {date}, linked to the class {group}',
      used: '{assigned} of {total}',
      period: '{start} to {end}',
      view: 'View',
      moreActions: 'More actions for {name}',
      addMore: 'Add places',
      deleteBatch: 'Delete',
      phases: { upcoming: 'Upcoming', running: 'Running', ended: 'Ended', canceled: 'Canceled', pending: 'Awaiting payment' },
      confirmDelete: 'Delete this canceled purchase for good? This cannot be undone.',
      addSuccess: 'Places added',
      addError: 'The places could not be added.',
      deleteSuccess: 'Purchase deleted',
      deleteError: 'The purchase could not be deleted.',
      batchCancelledExternally: 'This purchase was already canceled in Stripe. Its state is now up to date.',
      purchaseComplete: 'Your places are ready.',
      purchaseProcessing: 'Payment received. Your places reach the list within a minute. You can leave this page.',
      purchaseStillProcessing: 'Payment received, but your places take longer than usual to appear. You have nothing to redo: they will show up here shortly.'
    }
  },
  fr: {
    licenseDashboard: {
      title: 'Places pour vos apprenants',
      intro: "Chaque place donne à un apprenant l'accès aux labs pour la durée achetée.",
      summary: '{batches} achats, {places} places dont {assigned} attribuées.',
      buy: 'Acheter des places',
      refresh: 'Vérifier à nouveau',
      loadingBatches: 'Chargement de vos achats…',
      noBatches: "Pas encore de place achetée",
      noBatchesDescription: 'Achetez des places pour donner à vos apprenants l\'accès aux labs.',
      ineligible: "Votre plan ne permet pas d'acheter des places pour des apprenants.",
      tableLabel: 'Vos achats de places',
      columns: { purchase: 'Achat', assigned: 'Places attribuées', period: 'Période', state: 'État', actions: 'Actions' },
      name: '{name}, {n} places',
      bought: 'Achetées le {date}',
      boughtForClass: 'Achetées le {date}, liées à la classe {group}',
      used: '{assigned} sur {total}',
      period: '{start} au {end}',
      view: 'Voir',
      moreActions: 'Autres actions pour {name}',
      addMore: 'Ajouter des places',
      deleteBatch: 'Supprimer',
      phases: { upcoming: 'À venir', running: 'En cours', ended: 'Terminé', canceled: 'Annulé', pending: 'Paiement en attente' },
      confirmDelete: 'Supprimer définitivement cet achat annulé ? Cette action est définitive.',
      addSuccess: 'Places ajoutées',
      addError: "Les places n'ont pas pu être ajoutées.",
      deleteSuccess: 'Achat supprimé',
      deleteError: "L'achat n'a pas pu être supprimé.",
      batchCancelledExternally: 'Cet achat était déjà annulé dans Stripe. Son état est maintenant à jour.',
      purchaseComplete: 'Vos places sont prêtes.',
      purchaseProcessing: "Paiement reçu. Vos places arrivent dans la liste d'ici une minute. Vous pouvez quitter cette page.",
      purchaseStillProcessing: "Paiement reçu, mais vos places mettent plus de temps que d'habitude à arriver. Vous n'avez rien à refaire : elles apparaîtront ici d'ici quelques minutes."
    }
  }
})

const router = useRouter()
const route = useRoute()
const batchStore = useSubscriptionBatchesStore()
const { showError, showSuccess, showConfirm } = useNotification()

const isLoading = ref(false)
const showAddLicensesModal = ref(false)
const addLicensesModalRef = ref<InstanceType<typeof AddLicensesModal> | null>(null)
const selectedBatch = ref<SubscriptionBatch | null>(null)

// Webhook-lag handling for the return from a bulk Stripe checkout.
// isPurchaseProcessing: polling for the freshly-purchased batch to be
// provisioned. purchaseStillProcessing: the poll budget ran out without the
// batch appearing (graceful notice, not an error / not the empty state).
const isPurchaseProcessing = ref(false)
const purchaseStillProcessing = ref(false)

const batches = computed(() => {
  return batchStore.batches
})

// Methods
const loadBatches = async () => {
  isLoading.value = true

  try {
    await batchStore.loadBatches()
  } catch (err: any) {
    console.error('Error loading batches:', err)
    showError(extractErrorMessage(err, t('licenseDashboard.loadingBatches')))
  } finally {
    isLoading.value = false
  }
}




const openAddLicensesModal = (batch: SubscriptionBatch) => {
  selectedBatch.value = batch
  showAddLicensesModal.value = true
}

const closeAddLicensesModal = () => {
  showAddLicensesModal.value = false
  selectedBatch.value = null
}

const handleAddLicenses = async (newQuantity: number) => {
  if (!selectedBatch.value) return

  try {
    await batchStore.updateBatchQuantity(selectedBatch.value.id, newQuantity)

    // Reload batches to get updated quantities
    await loadBatches()

    showSuccess(t('licenseDashboard.addSuccess'))
    closeAddLicensesModal()
  } catch (err: any) {
    console.error('Error adding licenses:', err)
    // Clear the modal's stuck submit spinner so the user can retry.
    addLicensesModalRef.value?.resetSubmitting()
    showError(extractErrorMessage(err, t('licenseDashboard.addError')))
  }
}



const confirmDeleteBatch = async (batch: SubscriptionBatch) => {
  const confirmed = await showConfirm(t('licenseDashboard.confirmDelete'))
  if (!confirmed) {
    return
  }

  try {
    await batchStore.deleteBatch(batch.id)
    showSuccess(t('licenseDashboard.deleteSuccess'))
  } catch (err: any) {
    console.error('Error deleting batch:', err)
    const errorMessage = extractErrorMessage(err, '')

    // Check if this is a "cancelled externally" error
    if (errorMessage.includes('cancelled externally') || errorMessage.includes('cancelled locally')) {
      // Batch was already cancelled in Stripe, refresh data and stay on page
      showError(t('licenseDashboard.batchCancelledExternally'))
      await loadBatches() // Refresh to show updated status
      return
    }

    showError(errorMessage || t('licenseDashboard.deleteError'))
  }
}


const usagePercentage = (batch: SubscriptionBatch): number => {
  if (batch.total_quantity === 0) return 0
  return Math.round((batch.assigned_quantity / batch.total_quantity) * 100)
}

const { formatDate } = useFormatters()
const groupsStore = useClassGroupsStore()
const { canBuyPlaces } = useSeatPurchaseEligibility()

// /bulk-license-purchase lands here with ?buy=1.
const showBuy = ref(route.query.buy === '1')
function closeBuy() {
  showBuy.value = false
  if (route.query.buy) router.replace({ query: { ...route.query, buy: undefined } })
}

const intro = computed(() => {
  if (batches.value.length === 0) return t('licenseDashboard.intro')
  const places = batches.value.reduce((sum, b) => sum + b.total_quantity, 0)
  const assigned = batches.value.reduce((sum, b) => sum + b.assigned_quantity, 0)
  return `${t('licenseDashboard.intro')} ${t('licenseDashboard.summary', { batches: batches.value.length, places, assigned })}`
})

const groupName = (batch: SubscriptionBatch) => {
  const group: any = batch.group_id && groupsStore.entities.find((g: any) => g.id === batch.group_id)
  return group ? (group.display_name || group.name) : ''
}

const batchName = (batch: SubscriptionBatch) =>
  t('licenseDashboard.name', { name: groupName(batch) || batch.subscription_plan?.name || '', n: batch.total_quantity })

const batchSub = (batch: SubscriptionBatch) => {
  const group = groupName(batch)
  const date = formatDate(batch.created_at)
  return group ? t('licenseDashboard.boughtForClass', { date, group }) : t('licenseDashboard.bought', { date })
}

const isCanceled = (batch: SubscriptionBatch) => batch.status === 'cancelled' || batch.status === 'canceled'

type BatchPhase = 'upcoming' | 'running' | 'ended' | 'canceled' | 'pending'
const PHASE_TONES: Record<BatchPhase, string> = { upcoming: 'is-info', running: 'is-success', ended: '', canceled: '', pending: 'is-warning' }

// Where a purchase stands: its billing status first, then today against its period.
function batchPhase(batch: SubscriptionBatch, now = Date.now()): BatchPhase {
  if (isCanceled(batch)) return 'canceled'
  if (batch.status === 'pending_payment') return 'pending'
  if (Date.parse(batch.current_period_start) > now) return 'upcoming'
  if (Date.parse(batch.current_period_end) < now) return 'ended'
  return 'running'
}

// Set on unmount so a poll in flight stops cleanly (no more loads, no ref
// writes, no route replace against whatever page the user navigated to).
let pollCancelled = false

/**
 * Poll for the batch provisioned by a just-completed bulk Stripe checkout.
 *
 * The paid checkout redirects here with `?success=true&prior=<N>` on a full
 * page load, so the store starts empty and `GET /subscription-batches` may
 * return nothing until the Stripe webhook lands. `prior` is the buyer's
 * pre-purchase batch count (threaded by BulkLicensePurchase since a full reload
 * loses any in-memory snapshot); we poll until `batches.length` exceeds it, so
 * a repeat buyer waits for their NEW batch instead of settling on an existing
 * one. Absent/invalid `prior` → 0, i.e. the empty→present path. House style
 * mirrors CheckoutSuccess.vue's webhook-lag poll: up to 10 attempts, 1s apart.
 * Transient load errors are swallowed (like the subscription poll) so a brief
 * 502 during a webhook burst doesn't abort the wait.
 */
async function pollForPurchasedBatch() {
  const prior = parseInt(route.query.prior as string, 10) || 0

  isPurchaseProcessing.value = true
  purchaseStillProcessing.value = false

  const maxAttempts = 10
  const delayMs = 1000
  let attempts = 0
  let found = false

  while (attempts < maxAttempts) {
    if (pollCancelled) return

    try {
      await batchStore.loadBatches()
    } catch (err) {
      // Swallow transient errors — the payment already succeeded; the batch
      // sync may be briefly unavailable while the webhook is processed.
      console.warn('Batch provisioning poll attempt failed, retrying:', err)
    }

    if (pollCancelled) return

    if (batchStore.batches.length > prior) {
      found = true
      break
    }

    attempts++
    if (attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }

  if (pollCancelled) return

  isPurchaseProcessing.value = false

  if (found) {
    showSuccess(t('licenseDashboard.purchaseComplete'))
  } else {
    // Budget exhausted — settle gracefully, never the empty state or an error.
    purchaseStillProcessing.value = true
  }

  // Clean up the success flag so a refresh / back-navigation won't re-trigger.
  router.replace({ query: {} })
}

// Lifecycle
onMounted(async () => {
  // Returning from a bulk Stripe checkout: poll for the provisioned batch
  // instead of a single-shot load that would flash the empty state while the
  // webhook is still in flight. Normal visits keep the single load + no poll.
  groupsStore.loadEntities().catch(() => {})
  if (route.query.success === 'true') {
    await pollForPurchasedBatch()
  } else {
    await loadBatches()
  }
})

onUnmounted(() => {
  pollCancelled = true
})
</script>

<style scoped>
.labinux-places-col-lead {
  width: 34%;
}

.labinux-places-name {
  color: var(--color-text-primary);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.labinux-places-name:hover {
  text-decoration: underline;
}

.labinux-places-sub {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.labinux-places-used {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-places-bar {
  height: 6px;
  margin-top: 6px;
  overflow: hidden;
  border-radius: var(--border-radius-pill);
  background: var(--color-border-light);
}

.labinux-places-bar > div {
  height: 100%;
  background: var(--color-primary);
}

.labinux-places-bar > div.is-ended {
  background: var(--color-gray-400);
}

.labinux-table-actions .labinux-btn {
  text-decoration: none;
}
</style>
