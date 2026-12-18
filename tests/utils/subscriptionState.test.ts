/**
 * Mon abonnement shows one state per subscription. A past_due subscription
 * still entitles its holder (ocf-core subscriptionLiveness.go), so it must read
 * "paiement en retard", never "pas d'abonnement".
 */
import { describe, it, expect } from 'vitest'
import { subscriptionState } from '../../src/utils/subscriptionHelpers'

describe('subscriptionState', () => {
  it.each([
    ['no subscription', null, 'none'],
    // /user-subscriptions/current answers 200 with a zero value when nothing is active.
    ['the zero value', { status: '', subscription_type: '', subscription_plan: {} }, 'none'],
    ['active', { status: 'active' }, 'active'],
    ['trialing', { status: 'trialing' }, 'trial'],
    ['stopping at period end', { status: 'active', cancel_at_period_end: true }, 'cancel-pending'],
    ['past_due', { status: 'past_due' }, 'past-due'],
    ['past_due, also stopping', { status: 'past_due', cancel_at_period_end: true }, 'past-due'],
    ['unpaid', { status: 'unpaid' }, 'unpaid'],
    ['incomplete', { status: 'incomplete' }, 'unpaid'],
    ['cancelled', { status: 'cancelled' }, 'none'],
    ['from a batch of places', { status: 'active', subscription_type: 'assigned', subscription_batch_id: 'b1' }, 'provided'],
    // Paid to Labinux outside the platform (ocf-core #700), whatever its type.
    ['paid directly', { status: 'active', subscription_type: 'assigned', paid_directly: true }, 'direct'],
    ['a personal plan paid directly', { status: 'active', subscription_type: 'personal', paid_directly: true }, 'direct'],
    ['batch id without a type', { status: 'active', subscription_batch_id: 'b1' }, 'provided'],
    ['from the organization', { status: 'active', subscription_type: 'organization' }, 'provided'],
    ['an organization in arrears', { status: 'past_due', subscription_type: 'organization' }, 'provided'],
  ] as const)('%s → %s', (_label, sub, expected) => {
    expect(subscriptionState(sub)).toBe(expected)
  })
})
