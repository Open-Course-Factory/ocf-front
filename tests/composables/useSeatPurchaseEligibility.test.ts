/**
 * Whether the user may buy places: the backend decides (can_purchase), a plan
 * provided by a batch or an organization never buys places, and the answer
 * follows the plan: a switch made inside the app (Solo → Formateur goes through
 * upgradePlan, with no Stripe redirect to reload the page) asks again.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reactive, nextTick, defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const getPurchasableSeatPlans = vi.fn()
vi.mock('../../src/services/domain/subscription/bulkLicenseService', () => ({ bulkLicenseService: { getPurchasableSeatPlans: (...a: unknown[]) => getPurchasableSeatPlans(...a) } }))
// A store of its own per test: the module copies of earlier tests keep following theirs.
let subscriptionsStore = reactive({ currentSubscription: null as any })
vi.mock('../../src/stores/subscriptions', () => ({ useSubscriptionsStore: () => subscriptionsStore }))

describe('useSeatPurchaseEligibility', () => {
  beforeEach(() => {
    vi.resetModules()
    getPurchasableSeatPlans.mockReset()
    subscriptionsStore = reactive({ currentSubscription: { subscription_plan_id: 'solo', status: 'active' } as any })
  })

  it('asks the backend once for several readers', async () => {
    getPurchasableSeatPlans.mockResolvedValue({ can_purchase: true, plans: [] })
    const { useSeatPurchaseEligibility } = await import('../../src/composables/useSeatPurchaseEligibility')
    const a = useSeatPurchaseEligibility()
    useSeatPurchaseEligibility()
    await flushPromises()

    expect(a.canBuyPlaces.value).toBe(true)
    expect(getPurchasableSeatPlans).toHaveBeenCalledTimes(1)
  })

  it('never lets a learner with a provided plan buy places', async () => {
    getPurchasableSeatPlans.mockResolvedValue({ can_purchase: true, plans: [] })
    subscriptionsStore.currentSubscription = { subscription_plan_id: 'seat', subscription_type: 'assigned' }
    const { useSeatPurchaseEligibility } = await import('../../src/composables/useSeatPurchaseEligibility')
    const { canBuyPlaces } = useSeatPurchaseEligibility()
    await flushPromises()

    expect(canBuyPlaces.value).toBe(false)
  })

  it('asks again when the plan changes inside the app', async () => {
    getPurchasableSeatPlans.mockResolvedValueOnce({ can_purchase: false, plans: [] })
    const { useSeatPurchaseEligibility } = await import('../../src/composables/useSeatPurchaseEligibility')
    const { canBuyPlaces } = useSeatPurchaseEligibility()
    await flushPromises()
    expect(canBuyPlaces.value).toBe(false)

    getPurchasableSeatPlans.mockResolvedValueOnce({ can_purchase: true, plans: [] })
    subscriptionsStore.currentSubscription = { subscription_plan_id: 'trainer', status: 'active' }
    await nextTick()
    await flushPromises()

    expect(getPurchasableSeatPlans).toHaveBeenCalledTimes(2)
    expect(canBuyPlaces.value).toBe(true)
  })

  it('keeps following the plan after the first component that asked is gone', async () => {
    // The main menu asks first, then unmounts when the account menu takes its place.
    getPurchasableSeatPlans.mockResolvedValue({ can_purchase: false, plans: [] })
    const { useSeatPurchaseEligibility } = await import('../../src/composables/useSeatPurchaseEligibility')
    const Host = defineComponent({ setup: () => { const { canBuyPlaces } = useSeatPurchaseEligibility(); return () => h('i', String(canBuyPlaces.value)) } })
    const first = mount(Host)
    const second = mount(Host)
    await flushPromises()
    first.unmount()

    getPurchasableSeatPlans.mockResolvedValue({ can_purchase: true, plans: [] })
    subscriptionsStore.currentSubscription = { subscription_plan_id: 'trainer', status: 'active' }
    await nextTick()
    await flushPromises()

    expect(getPurchasableSeatPlans).toHaveBeenCalledTimes(2)
    expect(second.text()).toBe('true')
  })
})
