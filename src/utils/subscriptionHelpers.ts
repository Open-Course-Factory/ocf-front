/**
 * Subscription-classification helpers.
 *
 * Keep this file free of Vue-specific imports so any component or store can
 * consume it — callers keep their own `computed` wrappers around these pure
 * predicates.
 */

/**
 * Minimal structural shape consumed by `isAssignedSubscription`. Both the full
 * `Subscription` type (from `../types/subscription`) and the looser object
 * shapes some call sites carry satisfy it — we only read the two fields the
 * assigned/managed-by-org rule depends on.
 */
interface AssignableSubscriptionLike {
  subscription_type?: string | null
  subscription_batch_id?: string | null
}

/**
 * Single source of truth for "is this an assigned (organization-managed)
 * subscription?".
 *
 * A subscription is assigned when either it is explicitly stamped
 * `subscription_type === 'assigned'` OR it carries a `subscription_batch_id`
 * (assigned via a bulk-license batch, even if `subscription_type` was never
 * stamped). Both halves matter: a batch-assigned learner without an explicit
 * type must still be treated as managed-by-org, or they see a self-service
 * purchase page they cannot use (issue #266).
 */
export function isAssignedSubscription(sub?: AssignableSubscriptionLike | null): boolean {
  return sub?.subscription_type === 'assigned' || !!sub?.subscription_batch_id
}

/** What Mon abonnement shows for a subscription. */
export type SubscriptionState = 'none' | 'active' | 'trial' | 'cancel-pending' | 'past-due' | 'unpaid' | 'provided' | 'direct'

interface SubscriptionStateLike extends AssignableSubscriptionLike {
  status?: string | null
  cancel_at_period_end?: boolean | null
  paid_directly?: boolean | null
}

/**
 * The one reading of a subscription's state. past_due still entitles its
 * holder, as in ocf-core's subscriptionLiveness.go: it is a payment to fix,
 * not the absence of a plan. A plan someone else pays for (a batch of places,
 * an organization) is "provided" whatever its billing state: its holder has
 * nothing to pay or fix. A plan its holder pays Labinux for outside the
 * platform is "direct" (ocf-core marks it paid_directly, #700).
 */
export function subscriptionState(sub?: SubscriptionStateLike | null): SubscriptionState {
  if (!sub) return 'none'
  if (sub.paid_directly) return 'direct'
  if (isAssignedSubscription(sub) || sub.subscription_type === 'organization') return 'provided'
  switch (sub.status) {
    case 'past_due': return 'past-due'
    case 'unpaid':
    case 'incomplete': return 'unpaid'
    case 'trialing': return sub.cancel_at_period_end ? 'cancel-pending' : 'trial'
    case 'active': return sub.cancel_at_period_end ? 'cancel-pending' : 'active'
    default: return 'none'
  }
}

/** The end of the billing period, or '' when Stripe never filled it in (Go's zero time). */
/** A plan paid off the platform: nothing to change, pay, stop or invoice here. */
export function isPaidElsewhere(state: SubscriptionState): boolean {
  return state === 'provided' || state === 'direct'
}

export function billingPeriodEnd(sub?: { current_period_end?: string | null } | null): string {
  const end = sub?.current_period_end
  return end && !end.startsWith('0001') ? end : ''
}
