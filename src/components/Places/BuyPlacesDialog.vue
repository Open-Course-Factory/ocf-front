<!-- Buying places for learners (board 458, Licences "buy"): how many, for how
     long, for which class, and the total, before Stripe Checkout. The price is
     always quoted by the server; the cheapest seat product is picked. -->
<template>
  <BaseModal :visible="visible" :title="t('bulkPurchase.title')" size="medium" @close="$emit('close')">
    <p v-if="isLoadingPlans" class="labinux-panel-intro">{{ t('bulkPurchase.loadingPlans') }}</p>

    <!-- Not allowed to buy: explain instead of showing a form the purchase
         would refuse. The backend answers can_purchase for this. -->
    <div v-else-if="!canPurchase" class="labinux-notice" data-test="seat-purchase-ineligible">
      <Info :size="20" aria-hidden="true" />
      <p>{{ t('bulkPurchase.ineligible') }}</p>
    </div>

    <div v-else class="labinux-form">
      <div v-if="!emailVerified" class="labinux-notice is-warning" role="status">
        <Mail :size="20" aria-hidden="true" />
        <p>{{ t('bulkPurchase.verifyEmail') }}</p>
        <router-link :to="{ name: 'VerifyEmail' }" class="labinux-btn">{{ t('bulkPurchase.verifyEmailCta') }}</router-link>
      </div>

      <div class="labinux-buy-grid">
        <div class="labinux-field">
          <label for="bp-learners" class="labinux-field-label">{{ t('bulkPurchase.learnersLabel') }}<span class="labinux-required"> *</span></label>
          <input id="bp-learners" v-model.number="learners" data-test="seat-purchase-learners" type="number" min="1" max="200" class="labinux-input" aria-describedby="bp-learners-help" />
          <span id="bp-learners-help" class="labinux-field-help">{{ t('bulkPurchase.learnersHelp') }}</span>
        </div>
        <div class="labinux-field">
          <label for="bp-duration" class="labinux-field-label">{{ t('bulkPurchase.durationLabel') }}<span class="labinux-required"> *</span></label>
          <select id="bp-duration" v-model="duration" data-test="seat-purchase-duration" class="labinux-input">
            <option v-for="d in DAY_CHOICES" :key="d" :value="String(d)">{{ t(d === 1 ? 'bulkPurchase.oneDay' : 'bulkPurchase.days', { n: d }) }}</option>
            <option value="month">{{ t('bulkPurchase.oneMonth') }}</option>
          </select>
        </div>
      </div>

      <!-- Reserved height: the quote swapping states never moves the fields. -->
      <div class="labinux-buy-quote" data-test="seat-purchase-quotes">
        <template v-if="selectedQuote && !quoting">
          <span>{{ t('bulkPurchase.grants', { plan: selectedQuote.plan.name }) }}</span>
          <strong data-test="seat-purchase-quote">{{ t('bulkPurchase.perLearner', { amount: formatPrice(Math.round(selectedQuote.total / Math.max(learners, 1)), selectedQuote.plan.currency) }) }}</strong>
        </template>
        <span v-else>{{ quoting ? t('bulkPurchase.quoting') : quoteFailed ? t('bulkPurchase.quoteError') : t('bulkPurchase.noQuote') }}</span>
      </div>

      <div class="labinux-buy-grid">
        <div class="labinux-field">
          <label for="bp-group" class="labinux-field-label">{{ t('bulkPurchase.linkToGroup') }}</label>
          <select id="bp-group" v-model="selectedGroupId" class="labinux-input" aria-describedby="bp-group-help">
            <option value="">{{ t('bulkPurchase.noGroup') }}</option>
            <option v-for="group in groups" :key="group.id" :value="group.id">{{ group.display_name || group.name }}</option>
          </select>
          <span id="bp-group-help" class="labinux-field-help">{{ t('bulkPurchase.groupHelp') }}</span>
        </div>
        <div class="labinux-field">
          <label for="bp-coupon" class="labinux-field-label">{{ t('bulkPurchase.couponCode') }}</label>
          <input id="bp-coupon" v-model="couponCode" type="text" class="labinux-input" />
        </div>
      </div>

      <p v-if="error" class="labinux-field-help is-error" role="alert">{{ error }}</p>
    </div>

    <template #footer>
      <span v-if="canPurchase && selectedQuote" class="labinux-buy-total" data-test="seat-purchase-total">
        {{ t('bulkPurchase.total') }} <strong>{{ formatPrice(selectedQuote.total, selectedQuote.plan.currency) }}</strong>
      </span>
      <button type="button" class="labinux-btn" @click="$emit('close')">{{ t('bulkPurchase.cancel') }}</button>
      <button
        v-if="canPurchase"
        type="button"
        class="labinux-btn is-primary"
        :disabled="isPurchasing || !selectedQuote || quoting || !emailVerified"
        data-testid="seat-purchase-confirm"
        @click="handlePurchase"
      >
        {{ t('bulkPurchase.toPayment') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  bulkLicenseService,
  type PurchasableSeatPlan
} from '../../services/domain/subscription/bulkLicenseService'
import { useTranslations } from '../../composables/useTranslations'
import { useSubscriptionBatchesStore } from '../../stores/subscriptionBatches'
import { useClassGroupsStore } from '../../stores/classGroups'
import { extractErrorMessage } from '../../utils/formatters'
import { useFormatters } from '../../composables/useFormatters'
import { Info, Mail } from 'lucide-vue-next'
import BaseModal from '../Modals/BaseModal.vue'
import { useCurrentUserStore } from '../../stores/currentUser'

const props = defineProps<{ visible: boolean }>()
defineEmits<{ close: [] }>()

const { t } = useTranslations({
  en: {
    bulkPurchase: {
      title: 'Buy places',
      loadingPlans: 'Loading…',
      ineligible: 'Your plan does not let you buy places for learners.',
      verifyEmail: 'Verify your email address to buy places.',
      verifyEmailCta: 'Verify my email',
      learnersLabel: 'Number of learners',
      learnersHelp: 'From 1 to 200.',
      durationLabel: 'Duration',
      oneDay: '1 day',
      days: '{n} days',
      oneMonth: '1 month',
      grants: 'Your learners get the {plan} plan for the chosen duration.',
      perLearner: '{amount} per learner',
      quoting: 'Calculating the price…',
      quoteError: 'The price could not be calculated.',
      noQuote: 'No option fits this duration.',
      linkToGroup: 'Class',
      noGroup: 'None, I assign them myself',
      groupHelp: 'The members of the class get a place right away.',
      couponCode: 'Promo code',
      total: 'Total incl. VAT:',
      cancel: 'Cancel',
      toPayment: 'Continue to payment',
      purchaseError: 'The purchase could not start.'
    }
  },
  fr: {
    bulkPurchase: {
      title: 'Acheter des places',
      loadingPlans: 'Chargement…',
      ineligible: "Votre plan ne permet pas d'acheter des places pour des apprenants.",
      verifyEmail: 'Vérifiez votre adresse e-mail pour acheter des places.',
      verifyEmailCta: 'Vérifier mon e-mail',
      learnersLabel: "Nombre d'apprenants",
      learnersHelp: 'De 1 à 200.',
      durationLabel: 'Durée',
      oneDay: '1 jour',
      days: '{n} jours',
      oneMonth: '1 mois',
      grants: 'Vos apprenants ont le plan {plan} pendant la durée choisie.',
      perLearner: '{amount} par apprenant',
      quoting: 'Calcul du prix…',
      quoteError: "Le prix n'a pas pu être calculé.",
      noQuote: 'Aucune offre ne correspond à cette durée.',
      linkToGroup: 'Classe',
      noGroup: 'Aucune, je les attribue moi-même',
      groupHelp: 'Les membres de la classe reçoivent une place tout de suite.',
      couponCode: 'Code promo',
      total: 'Total TTC :',
      cancel: 'Annuler',
      toPayment: 'Continuer vers le paiement',
      purchaseError: "L'achat n'a pas pu commencer."
    }
  }
})

const batchStore = useSubscriptionBatchesStore()
const groupsStore = useClassGroupsStore()

// State
const isLoadingPlans = ref(true)
const isPurchasing = ref(false)
const error = ref('')

const selectedPlanId = ref('')
const quantity = ref(10)
const selectedGroupId = ref('')
const couponCode = ref('')

// Seat products come from their OWN endpoint, not from the plan catalogue.
// Seat plans are is_catalog=false so they are never offered in the plan catalogue —
// which also means plansStore.entities does not contain them for a non-admin.
// Reading the catalogue here showed a trainer an empty page: the purchase screen
// could not see the only products it exists to sell.
const seatPlans = ref<PurchasableSeatPlan[]>([])
const canPurchase = ref(true)

const DAY_CHOICES = [1, 2, 3, 4, 5, 6, 7, 10]

const learners = ref(10)
const duration = ref<string>('3')

type Quote = { plan: PurchasableSeatPlan; quantity: number; total: number }
const quotes = ref<Quote[]>([])
const quoting = ref(false)
const quoteFailed = ref(false)

const selectedPlan = computed(() => seatPlans.value.find(p => p.id === selectedPlanId.value))
const selectedQuote = computed(() => quotes.value.find(q => q.plan.id === selectedPlanId.value))
const emailVerified = computed(() => useCurrentUserStore().emailVerified)

// How many units this order represents for a given product. The whole reason
// seat_unit exists: a day pack is priced per learner-day, so ten learners for
// three days is thirty units, while a monthly seat is priced per seat and the
// same order is ten. Nothing else distinguishes the two products.
function quantityFor(plan: PurchasableSeatPlan): number | null {
  const n = Math.max(1, Math.floor(learners.value || 0))
  if (plan.seat_unit === 'learner_day') {
    if (duration.value === 'month') return null // a day pack cannot express a month
    return n * Number(duration.value)
  }
  return n
}

function chooseQuote(q: Quote) {
  selectedPlanId.value = q.plan.id
  quantity.value = q.quantity
}

// What the PURCHASE sends, which is not what the quote prices.
//
// A quote is priced in billing units — ten learners for three days is thirty
// learner-days. The purchase must instead say who it covers and for how long, and
// let the backend derive the billing units, because sending the product made the
// backend create thirty month-long seats instead of ten three-day ones
// (ocf-core#455). Only one place may do that multiplication, and it is the
// backend's ResolvePackTerms.
function purchaseTermsFor(plan: PurchasableSeatPlan): { learners: number; durationDays: number } {
  const n = Math.max(1, Math.floor(learners.value || 0))
  if (plan.seat_unit === 'learner_day' && duration.value !== 'month') {
    return { learners: n, durationDays: Number(duration.value) }
  }
  return { learners: n, durationDays: 0 }
}

let quoteToken = 0

// Prices are fetched, never computed here: graduated pricing lives in exactly one
// place server-side, and a local implementation would quote a figure the invoice
// then contradicts.
async function refreshQuotes() {
  const token = ++quoteToken
  quoting.value = true
  quoteFailed.value = false
  try {
    const results: Quote[] = []
    for (const plan of seatPlans.value) {
      const qty = quantityFor(plan)
      if (!qty || qty < 1) continue
      const preview = await bulkLicenseService.getPricingPreview({
        subscriptionPlanId: plan.id,
        quantity: qty
      })
      results.push({ plan, quantity: qty, total: Number((preview as any)?.total_monthly_cost ?? 0) })
    }
    if (token !== quoteToken) return
    // Cheapest first: the recommendation is a sort, not a hard-coded rule, so it
    // stays correct when the ladders change.
    results.sort((a, b) => a.total - b.total)
    quotes.value = results
    if (results.length > 0) chooseQuote(results[0])
    else {
      selectedPlanId.value = ''
      quantity.value = 0
    }
  } catch {
    if (token !== quoteToken) return
    quotes.value = []
    quoteFailed.value = true
  } finally {
    if (token === quoteToken) quoting.value = false
  }
}

let quoteDebounce: ReturnType<typeof setTimeout> | undefined
watch([learners, duration], () => {
  if (quoteDebounce) clearTimeout(quoteDebounce)
  quoteDebounce = setTimeout(refreshQuotes, 300)
})

const groups = computed(() => {
  return groupsStore.entities.filter((g: any) => !g.archived_at && !g.is_expired)
})

// Methods
const { formatPrice } = useFormatters()

const handlePurchase = async () => {
  if (!selectedPlanId.value || quantity.value < 1) {
    error.value = t('bulkPurchase.purchaseError')
    return
  }

  isPurchasing.value = true
  error.value = ''

  try {
    // Capture the buyer's current batch count so the landing page can poll
    // until a NEW batch is provisioned. Stripe returns via a full page load, so
    // the landing page's store starts empty and can't know the pre-purchase
    // count itself — we thread it through the success URL as `prior=<N>`. A
    // repeat buyer already owns batches; a first-time buyer sends prior=0.
    try {
      await batchStore.loadBatches()
    } catch {
      // Non-fatal: fall back to whatever the store already holds.
    }
    const priorBatchCount = batchStore.batches.length

    // Create checkout URLs
    const successUrl = `${window.location.origin}/account/places?success=true&prior=${priorBatchCount}`
    const cancelUrl = `${window.location.origin}/account/places`

    // Create Stripe checkout session (will redirect to Stripe).
    //
    // Sends learners + duration, not the pre-multiplied figure the quote used.
    const terms = purchaseTermsFor(selectedPlan.value!)
    await batchStore.createBulkCheckoutSession(
      selectedPlanId.value,
      terms.learners,
      successUrl,
      cancelUrl,
      selectedGroupId.value || undefined,
      couponCode.value || undefined,
      terms.durationDays || undefined
    )

  } catch (err: any) {
    console.error('Purchase error:', err)
    error.value = extractErrorMessage(err, t('bulkPurchase.purchaseError'))
    isPurchasing.value = false
  }
  // Don't set isPurchasing to false here - redirect will happen
}


// Each opening reads the products and the classes afresh.
watch(() => props.visible, async open => {
  if (!open) return
  error.value = ''
  try {
    isLoadingPlans.value = true
    const [seats] = await Promise.all([
      bulkLicenseService.getPurchasableSeatPlans(),
      groupsStore.loadEntities()
    ])

    canPurchase.value = !!seats?.can_purchase
    seatPlans.value = seats?.plans || []

    if (canPurchase.value && seatPlans.value.length > 0) {
      await refreshQuotes()
    }
  } catch (err) {
    console.error('Error loading data:', err)
    error.value = t('bulkPurchase.purchaseError')
  } finally {
    isLoadingPlans.value = false
  }
}, { immediate: true })
</script>

<style scoped>
.labinux-buy-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.labinux-buy-quote {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 16px;
  min-height: 52px;
  box-sizing: border-box;
  padding: 14px 16px;
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-secondary);
  color: var(--color-text-secondary);
}

.labinux-buy-quote strong {
  color: var(--color-text-primary);
}

.labinux-buy-total {
  flex: 1 1 200px;
  color: var(--color-text-primary);
  font-size: var(--font-size-base);
}

@media (max-width: 640px) {
  .labinux-buy-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
