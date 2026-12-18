import { computed, ref } from 'vue'
import { bulkLicenseService, type PurchasableSeatPlansResponse } from '../services/domain/subscription/bulkLicenseService'
import { useSubscriptionsStore } from '../stores/subscriptions'
import { isAssignedSubscription } from '../utils/subscriptionHelpers'

// One answer per page load, shared by the account menu and the places page.
const seats = ref<PurchasableSeatPlansResponse | null>(null)
let pending: Promise<void> | null = null

/**
 * Whether the user may buy places for learners. The backend decides
 * (GET /subscription-batches/purchasable-plans → can_purchase); a learner whose
 * plan comes from a batch or an organization never buys places.
 */
export function useSeatPurchaseEligibility() {
  const subscriptionsStore = useSubscriptionsStore()

  if (!pending) {
    pending = bulkLicenseService.getPurchasableSeatPlans()
      .then(response => { seats.value = response })
      .catch(() => { seats.value = { can_purchase: false, plans: [] } })
  }

  const canBuyPlaces = computed(() =>
    !!seats.value?.can_purchase && !isAssignedSubscription(subscriptionsStore.currentSubscription)
  )

  return { canBuyPlaces }
}
