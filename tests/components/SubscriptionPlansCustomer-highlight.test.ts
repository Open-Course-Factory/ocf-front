/**
 * Links that send a person here to take a plan say what for: ?highlight=servers
 * from a lab a free plan cannot run (useLabAvailability paidPlanAction),
 * ?highlight=classes from what a trainer does. The page marks the cheapest
 * plan the person could take that has it, and says why, on its card and in
 * the comparison table.
 */

import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

vi.mock('../../src/composables/useSeatPurchaseEligibility', () => ({ useSeatPurchaseEligibility: () => ({ canBuyPlaces: ref(false) }) }))
const routeQuery: Record<string, string> = {}
vi.mock('vue-router', async (importOriginal) => ({ ...(await importOriginal<typeof import('vue-router')>()), useRoute: () => ({ query: routeQuery }) }))
vi.mock('axios', () => ({
  default: {
    get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
}))
vi.mock('../../src/composables/useAdminViewMode', () => ({
  useAdminViewMode: () => ({ isAdmin: { value: false }, shouldFilterAsStandardUser: { value: true }, shouldShowAllData: { value: false } }),
}))

const FREE = { id: 'plan-free', name: 'Free', price_amount: 0, currency: 'eur', billing_interval: 'month', is_active: true, priority: 0, local_machines: 'browser_only' }
vi.mock('../../src/stores/subscriptions', () => ({
  useSubscriptionsStore: () => ({
    currentSubscription: { id: 'sub-free', subscription_plan_id: 'plan-free', plan_name: 'Free', subscription_type: 'personal' },
    allSubscriptions: [],
    error: null,
    hasActiveSubscription: () => true,
    getCurrentSubscription: vi.fn().mockResolvedValue(undefined),
    getAllSubscriptions: vi.fn().mockResolvedValue(undefined),
  }),
}))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ emailVerified: true }) }))

const planEntities: any[] = []
vi.mock('../../src/stores/subscriptionPlans', () => ({
  useSubscriptionPlansStore: () => ({
    entities: planEntities,
    isLoading: false,
    error: null,
    formatPrice: (amount: number, currency: string) => `${amount} ${currency}`,
    canViewPlan: () => true,
    ensurePlansLoaded: vi.fn().mockResolvedValue(undefined),
  }),
}))
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showError: vi.fn(), showSuccess: vi.fn(), showConfirm: vi.fn() }),
}))

import SubscriptionPlansCustomer from '../../src/components/Pages/SubscriptionPlansCustomer.vue'

const plan = (id: string, price_amount: number, extra = {}) =>
  ({ id, name: id, price_amount, currency: 'eur', billing_interval: 'month', is_active: true, priority: price_amount, local_machines: 'allowed', ...extra })

async function mountPage(plans: any[]) {
  planEntities.splice(0, planEntities.length, ...plans)
  setActivePinia(createPinia())
  const wrapper = mount(SubscriptionPlansCustomer, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { AdminBadge: true, 'router-link': { props: ['to'], template: '<a><slot /></a>' } },
    },
  })
  await flushPromises()
  return wrapper
}

const highlighted = (wrapper: any) =>
  wrapper.findAll('[data-testid="plan-card"]').filter((card: any) => card.classes('is-highlighted')).map((card: any) => card.attributes('data-plan'))

describe('SubscriptionPlansCustomer — ?highlight', () => {
  it('marks the cheapest plan the person could take that runs labs on our servers', async () => {
    routeQuery.highlight = 'servers'
    const wrapper = await mountPage([
      FREE,
      plan('Pro', 3900),
      plan('Inactive', 500, { is_active: false }),
      plan('Browser', 800, { local_machines: 'browser_only' }),
      plan('Solo', 1200),
    ])
    expect(highlighted(wrapper)).toEqual(['Solo'])
  })

  it('marks nothing without the query', async () => {
    delete routeQuery.highlight
    const wrapper = await mountPage([FREE, plan('Solo', 1200)])
    expect(highlighted(wrapper)).toEqual([])
  })

  it('marks the cheapest plan with classes, and says why on its card', async () => {
    routeQuery.highlight = 'classes'
    const wrapper = await mountPage([FREE, plan('Solo', 1200), plan('Formateur', 2900, { group_management_enabled: true }), plan('Ecole', 9900, { group_management_enabled: true })])
    expect(highlighted(wrapper)).toEqual(['Formateur'])
    expect(wrapper.get('.is-highlighted [data-testid="plan-highlight-reason"]').text()).toBe('To run your classes')
  })

  it('marks the cheapest plan that lets its holder write labs, and says why', async () => {
    routeQuery.highlight = 'authoring'
    const wrapper = await mountPage([FREE, plan('Solo', 1200, { lab_authoring_enabled: true }), plan('Formateur', 2900, { lab_authoring_enabled: true }), plan('Cheap', 500)])
    expect(highlighted(wrapper)).toEqual(['Solo'])
    expect(wrapper.get('.is-highlighted [data-testid="plan-highlight-reason"]').text()).toBe('To write your labs')
  })

  it('says why a server plan is marked', async () => {
    routeQuery.highlight = 'servers'
    const wrapper = await mountPage([FREE, plan('Solo', 1200)])
    expect(wrapper.get('.is-highlighted [data-testid="plan-highlight-reason"]').text()).toBe('To run this lab')
  })

  it('marks the same plan, with its reason, in the comparison table', async () => {
    routeQuery.highlight = 'servers'
    const wrapper = await mountPage([FREE, plan('Solo', 1200)])
    await wrapper.findAll('.ocf-segmented-option')[1].trigger('click')
    const head = wrapper.get('th.is-highlighted')
    expect(head.text()).toContain('Solo')
    expect(head.get('[data-testid="plan-highlight-reason"]').text()).toBe('To run this lab')
  })
})

describe('SubscriptionPlansCustomer — what the free plan does not have', () => {
  it('compares classes and lab writing, so the free plan says it has neither', async () => {
    delete routeQuery.highlight
    const wrapper = await mountPage([FREE, plan('Formateur', 2900, { group_management_enabled: true, lab_authoring_enabled: true })])
    await wrapper.findAll('.ocf-segmented-option')[1].trigger('click')
    const cells = (key: string) => wrapper.get(`[data-test="compare-row-${key}"]`).findAll('td').map(td => td.text())
    expect(cells('classes')).toEqual(['No', 'Yes', 'Set with you'])
    expect(cells('lab-authoring')).toEqual(['No', 'Yes', 'Set with you'])
  })
})
