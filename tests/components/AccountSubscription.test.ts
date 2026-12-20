/**
 * Mon abonnement (board 458, Main): one page per subscription state. The plan
 * card, a notice when something needs doing, what the user runs now, the last
 * invoices.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const PLAN = { id: 'plan-solo', name: 'Solo', price_amount: 900, currency: 'eur', billing_interval: 'month', max_cpu: 3000, max_memory_mb: 6144, max_session_duration_minutes: 480 }

const subscriptionsStore = {
  currentSubscription: null as any,
  allSubscriptions: [] as any[],
  getCurrentSubscription: vi.fn().mockResolvedValue(null),
  getAllSubscriptions: vi.fn().mockResolvedValue([]),
  createPortalSession: vi.fn(),
  cancelSubscription: vi.fn(),
  reactivateSubscription: vi.fn(),
}
vi.mock('../../src/stores/subscriptions', () => ({ useSubscriptionsStore: () => subscriptionsStore }))
vi.mock('../../src/stores/organizations', () => ({ useOrganizationsStore: () => ({ currentOrganization: { id: 'org-1', name: 'Perso' } }) }))
vi.mock('../../src/stores/permissions', () => ({ usePermissionsStore: () => ({ canManageOrganization: () => false }) }))
vi.mock('../../src/composables/useAdminViewMode', () => ({ useAdminViewMode: () => ({ isAdmin: { value: false } }) }))
const invoicesStore = { entities: [] as any[], syncAndLoadInvoices: vi.fn().mockResolvedValue([]), formatDate: (d: string) => d, formatAmount: (a: number) => String(a), downloadInvoice: vi.fn(), getStatusLabel: (s: string) => s }
vi.mock('../../src/stores/invoices', () => ({ useInvoicesStore: () => invoicesStore }))
vi.mock('../../src/services/domain/terminal', () => ({ terminalService: { getMyUsage: vi.fn().mockResolvedValue({ plan_name: 'Solo', plan_source: 'personal', plan_source_name: '', max_cpu: 3000, max_memory_mb: 6144, max_session_duration_minutes: 480, used_cpu: 0, used_memory_mb: 0, active_sessions: [] }) } }))

import i18n from '../../src/i18n'
import AccountSubscription from '../../src/components/Pages/AccountSubscription.vue'

async function mountPage(subscription: any, all: any[] = []) {
  subscriptionsStore.currentSubscription = subscription
  subscriptionsStore.allSubscriptions = all
  const w = mount(AccountSubscription, {
    global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub, OrgTerminalUsagePanel: true, AllSubscriptions: true } }
  })
  await flushPromises()
  return w
}

describe('AccountSubscription', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    i18n.global.locale.value = 'fr'
    vi.clearAllMocks()
  })

  it('shows a plan in arrears as a payment to fix, not as no subscription', async () => {
    const w = await mountPage({ id: 's1', status: 'past_due', subscription_type: 'personal', subscription_plan: PLAN, current_period_end: '2027-01-01T00:00:00Z' })

    expect(w.find('[data-testid="no-subscription"]').exists()).toBe(false)
    expect(w.get('[data-testid="subscription-plan"]').text()).toContain('Offre Solo')
    expect(w.get('[data-testid="subscription-state"]').text()).toBe('Paiement en retard')
    const notice = w.get('[data-testid="subscription-notice"]')
    expect(notice.text()).toContain('Mettre à jour la carte')
  })
  it('resumes a subscription that is stopping at the end of its period', async () => {
    subscriptionsStore.reactivateSubscription.mockResolvedValue(true)
    const w = await mountPage({ id: 's1', status: 'active', cancel_at_period_end: true, subscription_type: 'personal', subscription_plan: PLAN, current_period_end: '2026-12-31T00:00:00Z' })

    expect(w.get('[data-testid="subscription-state"]').text()).toContain("S'arrête le")
    expect(w.find('[data-testid="subscription-more"]').exists(), 'nothing left to stop').toBe(false)
    await w.get('[data-testid="subscription-notice-action"]').trigger('click')
    expect(subscriptionsStore.reactivateSubscription).toHaveBeenCalledWith('s1')
  })

  it('offers the plans when there is no subscription', async () => {
    const w = await mountPage(null)

    expect(w.find('[data-testid="subscription-plan"]').exists()).toBe(false)
    expect(w.find('[data-testid="subscription-notice"]').exists()).toBe(false)
    const link = w.get('[data-testid="no-subscription-plans"]')
    expect(link.text()).toBe('Voir les offres')
    expect(link.attributes('href') ?? w.getComponent<typeof RouterLinkStub>('[data-testid="no-subscription-plans"]').props('to')).toBe('/account/plans')
  })

  it('shows a plan from a batch of places as provided, with nothing to pay or change', async () => {
    const w = await mountPage({ id: 's1', status: 'active', subscription_type: 'assigned', subscription_batch_id: 'b1', batch_owner_name: 'Claire Martin', subscription_plan: PLAN })

    expect(w.get('[data-testid="subscription-state"]').text()).toBe('Fournie par votre organisation')
    expect(w.get('[data-testid="subscription-provided"]').text()).toContain('Claire Martin')
    expect(w.find('[data-testid="subscription-change-plan"]').exists()).toBe(false)
    expect(w.find('[data-testid="subscription-manage"]').exists()).toBe(false)
    expect(w.find('[data-testid="recent-invoices"]').exists()).toBe(false)
  })

  it('shows a plan an admin assigned as paid directly to Labinux, never as free', async () => {
    const w = await mountPage({ id: 's1', status: 'active', subscription_type: 'assigned', paid_directly: true, subscription_plan: { ...PLAN, name: 'Formateur', price_amount: 0 }, current_period_end: '2027-01-31T00:00:00Z' })

    expect(w.get('[data-testid="subscription-state"]').text()).toBe('Payée en direct')
    expect(w.get('[data-testid="subscription-price"]').text()).toMatch(/^Payée directement à Labinux, jusqu'au .*2027/)
    expect(w.get('[data-testid="subscription-direct"]').text()).toContain('directement auprès de Labinux')
    expect(w.get('[data-testid="subscription-direct-contact"]').attributes('href')).toMatch(/^mailto:/)
    expect(w.find('[data-testid="subscription-change-plan"]').exists()).toBe(false)
    expect(w.find('[data-testid="subscription-manage"]').exists()).toBe(false)
    expect(w.find('[data-testid="recent-invoices"]').exists()).toBe(false)
  })

  it('offers neither payment nor stop on a free plan', async () => {
    const w = await mountPage({ id: 's1', status: 'active', subscription_type: 'personal', subscription_plan: { ...PLAN, name: 'Découverte', price_amount: 0 } })

    expect(w.get('[data-testid="subscription-price"]').text()).toBe('Gratuit')
    expect(w.find('[data-testid="subscription-change-plan"]').exists()).toBe(true)
    expect(w.find('[data-testid="subscription-manage"]').exists()).toBe(false)
    expect(w.find('[data-testid="subscription-more"]').exists()).toBe(false)
  })

  it('stops the subscription now when the user chooses so', async () => {
    subscriptionsStore.cancelSubscription.mockResolvedValue(true)
    const w = await mountPage({ id: 's1', status: 'active', subscription_type: 'personal', subscription_plan: PLAN, current_period_end: '2026-12-31T00:00:00Z' })

    await w.get('[data-testid="subscription-more"]').trigger('click')
    await w.get('[data-testid="subscription-stop"]').trigger('click')
    await w.get('[data-testid="cancel-now"]').setValue(true)
    await w.get('[data-testid="cancel-confirm"]').trigger('click')
    await flushPromises()

    expect(subscriptionsStore.cancelSubscription).toHaveBeenCalledWith('s1', true)
    expect(w.find('[data-testid="cancel-confirm"]').exists(), 'the dialog closes').toBe(false)
  })

  // ocf-core #703: an admin-assigned plan leaves the card subscription running,
  // so the user must learn it is still charged and be able to stop it.
  it('warns that the card is still charged next to a plan paid directly, and stops that subscription', async () => {
    subscriptionsStore.cancelSubscription.mockResolvedValue(true)
    const direct = { id: 'direct-1', status: 'active', subscription_type: 'assigned', paid_directly: true, subscription_plan: { ...PLAN, name: 'Formateur', price_amount: 0 } }
    const card = { id: 'card-1', status: 'active', subscription_type: 'personal', stripe_subscription_id: 'sub_123', subscription_plan: PLAN, current_period_end: '2027-01-15T00:00:00Z' }
    const w = await mountPage(direct, [direct, card])

    const notice = w.get('[data-testid="subscription-notice"]')
    expect(notice.classes()).toContain('is-warning')
    expect(notice.text()).toContain('Vous payez l\'offre Formateur directement à Labinux.')
    expect(notice.text()).toContain("Labinux débite encore votre carte pour l'abonnement Solo.")
    await w.get('[data-testid="subscription-notice-action"]').trigger('click')
    await w.get('[data-testid="cancel-confirm"]').trigger('click')
    await flushPromises()

    expect(subscriptionsStore.cancelSubscription).toHaveBeenCalledWith('card-1', false)
  })

  it('says nothing more once the card subscription stops at the end of its period', async () => {
    const direct = { id: 'direct-1', status: 'active', subscription_type: 'assigned', paid_directly: true, subscription_plan: { ...PLAN, name: 'Formateur', price_amount: 0 } }
    const card = { id: 'card-1', status: 'active', cancel_at_period_end: true, subscription_type: 'personal', stripe_subscription_id: 'sub_123', subscription_plan: PLAN }
    const w = await mountPage(direct, [direct, card])

    expect(w.find('[data-testid="subscription-notice"]').exists()).toBe(false)
  })

  it('never takes the plan paid directly for the card subscription', async () => {
    const direct = { id: 'direct-1', status: 'active', subscription_type: 'personal', paid_directly: true, stripe_subscription_id: 'sub_old', subscription_plan: { ...PLAN, name: 'Formateur', price_amount: 0 } }
    const w = await mountPage(direct, [direct])

    expect(w.find('[data-testid="subscription-notice"]').exists()).toBe(false)
  })
})
