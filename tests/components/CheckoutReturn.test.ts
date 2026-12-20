/**
 * The return from Stripe Checkout (board 458, Checkout), one page for every
 * outcome.
 *
 * - Success: it polls the subscription while the webhook is in flight, says
 *   "activating" meanwhile, stops as soon as the subscription lands, and settles
 *   on a reassuring "slow" state (never an error) when the budget drains; the
 *   user can check again from there.
 * - Activated: the plan, its amount, the next payment, a link to the invoices,
 *   and one next step that follows the plan bought: an organization for a plan
 *   that allows teaching, a machine otherwise. No dead link (/courses is
 *   administrators' only).
 * - Canceled: no polling; "Revenir aux plans" carries the plan picked (?planId).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'

const h = vi.hoisted(() => ({
  getCurrentSubscription: vi.fn(),
  push: vi.fn(),
  sub: { current: null as any },
  route: { params: { result: 'success' } as Record<string, string>, query: {} as Record<string, string> },
}))
const teaching = ref<boolean | null>(null)

vi.mock('vue-router', () => ({ useRoute: () => h.route, useRouter: () => ({ push: h.push }) }))
vi.mock('../../src/stores/subscriptions', () => ({
  useSubscriptionsStore: () => ({ get currentSubscription() { return h.sub.current }, getCurrentSubscription: h.getCurrentSubscription }),
}))
vi.mock('../../src/stores/permissions', () => ({ usePermissionsStore: () => ({ refreshEntitlements: vi.fn(async () => {}) }) }))
vi.mock('../../src/composables/useClassroomEntitlement', () => ({ useClassroomEntitlement: () => ({ planAllowsClassrooms: teaching }) }))

import i18n from '../../src/i18n'
import CheckoutReturn from '../../src/components/Flows/CheckoutReturn.vue'

const SOLO = { current_period_end: '2027-01-18T10:00:00Z', subscription_plan: { name: 'Solo', price_amount: 1200, currency: 'eur', billing_interval: 'month' } }

function mountPage() {
  i18n.global.locale.value = 'fr'
  return mount(CheckoutReturn, { global: { plugins: [i18n], stubs: { 'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' } } } })
}

async function tick(ms = 0) {
  await vi.advanceTimersByTimeAsync(ms)
  await nextTick()
}

const hrefs = (w: ReturnType<typeof mountPage>) => w.findAll('a').map(a => a.attributes('href'))

describe('CheckoutReturn', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    h.getCurrentSubscription.mockReset().mockResolvedValue(undefined)
    h.push.mockReset()
    h.sub.current = null
    h.route.params = { result: 'success' }
    h.route.query = {}
    teaching.value = null
  })

  afterEach(() => vi.useRealTimers())

  it('says the plan is being activated while the webhook is in flight, and keeps asking', async () => {
    const w = mountPage()
    await tick()
    expect(w.get('h1').text()).toBe('Paiement reçu')
    expect(w.text()).toContain('Nous activons votre offre')

    await tick(3000)
    expect(h.getCurrentSubscription.mock.calls.length).toBeGreaterThan(1)
  })

  it('stops asking as soon as the subscription lands, and shows what was bought', async () => {
    const w = mountPage()
    await tick()
    h.sub.current = SOLO
    await tick(1000)
    const calls = h.getCurrentSubscription.mock.calls.length
    await tick(5000)

    expect(h.getCurrentSubscription.mock.calls.length).toBe(calls)
    expect(w.get('h1').text()).toBe('Votre offre Solo est active')
    const details = w.get('[data-test="subscription-details"]').text()
    expect(details).toContain('12,00')
    expect(details).toContain('18/01/2027')
    expect(hrefs(w)).toContain('/account/invoices')
    expect(hrefs(w)).toContain('/account/subscription')
  })

  it('waits for the plan bought, not the free plan the buyer already held', async () => {
    h.route.query = { planId: 'plan-solo' }
    h.sub.current = { subscription_plan_id: 'plan-free', subscription_plan: { name: 'Découverte', price_amount: 0 } }
    const w = mountPage()
    await tick(3000)
    expect(w.get('h1').text()).toBe('Paiement reçu')

    h.sub.current = { ...SOLO, subscription_plan_id: 'plan-solo' }
    await tick(1000)
    expect(w.get('h1').text()).toBe('Votre offre Solo est active')
  })

  it('settles on a reassuring slow state, not an error, and checks again on demand', async () => {
    const w = mountPage()
    await tick(15000)

    expect(w.get('h1').text()).toBe('Paiement reçu, activation en cours')
    const before = h.getCurrentSubscription.mock.calls.length
    await w.get('[data-testid="checkout-recheck"]').trigger('click')
    await tick()
    expect(h.getCurrentSubscription.mock.calls.length).toBeGreaterThan(before)
  })

  it.each([[true, '/organizations?create=1'], [false, '/my-machines']] as const)('with a plan that allows teaching: %s, leads to %s and never to /courses', async (allows, target) => {
    teaching.value = allows
    h.sub.current = SOLO
    const w = mountPage()
    await tick()

    expect(w.get('[data-test="primary-next-step"]').attributes('href')).toBe(target)
    expect(hrefs(w)).not.toContain('/courses')
  })

  it('after a canceled payment, asks nothing and goes back to the plan picked', async () => {
    h.route.params = { result: 'canceled' }
    h.route.query = { planId: 'plan-solo' }
    const w = mountPage()
    await tick()

    expect(h.getCurrentSubscription).not.toHaveBeenCalled()
    expect(w.get('h1').text()).toBe('Paiement annulé')
    await w.get('[data-testid="checkout-retry"]').trigger('click')
    expect(h.push).toHaveBeenCalledWith({ name: 'AccountPlans', query: { planId: 'plan-solo' } })
  })
})
