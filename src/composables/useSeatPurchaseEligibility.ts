import { computed, effectScope, ref, watch } from 'vue'
import { bulkLicenseService, type PurchasableSeatPlansResponse } from '../services/domain/subscription/bulkLicenseService'
import { useSubscriptionsStore } from '../stores/subscriptions'
import { isAssignedSubscription } from '../utils/subscriptionHelpers'

// One answer per plan, shared by the account menu, the plans page and the places page.
const seats = ref<PurchasableSeatPlansResponse | null>(null)
let askedForPlan: string | null = null
let following = false

function ask(planId: string) {
  if (askedForPlan === planId) return
  askedForPlan = planId
  bulkLicenseService.getPurchasableSeatPlans()
    .then(response => { seats.value = response })
    .catch(() => { seats.value = { can_purchase: false, plans: [] } })
}

/**
 * Whether the user may buy places for learners. The backend decides
 * (GET /subscription-batches/purchasable-plans → can_purchase); a learner whose
 * plan comes from a batch or an organization never buys places. The answer is
 * asked again when the plan changes: a switch between paid plans happens inside
 * the app, with no page load to refresh it.
 */
export function useSeatPurchaseEligibility() {
  const subscriptionsStore = useSubscriptionsStore()

  // One watcher for the whole app, in a scope of its own: the component that
  // asked first (the main menu) unmounts when the account menu replaces it.
  if (!following) {
    following = true
    effectScope(true).run(() => {
      watch(() => subscriptionsStore.currentSubscription?.subscription_plan_id ?? '', ask, { immediate: true })
    })
  }

  const canBuyPlaces = computed(() =>
    !!seats.value?.can_purchase && !isAssignedSubscription(subscriptionsStore.currentSubscription)
  )

  return { canBuyPlaces }
}
