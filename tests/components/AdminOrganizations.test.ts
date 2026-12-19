import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import axios from 'axios'

// ---- Mocks (must be before component imports) ----

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() }
    }
  }
}))

// Shared, test-controlled store state. The page consumes three stores; we mock
// them at the store boundary and drive the page's inputs directly. The method
// names below (loadOrganizations, updateOrganizationBackendConfig,
// fetchBackends, ensurePlansLoaded, formatPrice) and the read-only props
// (organizations, backends, entities) form the contract the rewrite must keep.
const shared = vi.hoisted(() => ({
  orgs: [] as any[],
  backends: [] as any[],
  plans: [] as any[],
  loadOrganizations: vi.fn(),
  updateOrganizationBackendConfig: vi.fn(),
  fetchBackends: vi.fn(),
  ensurePlansLoaded: vi.fn(),
  formatPrice: vi.fn((amount: number, currency: string) => `${(amount / 100).toFixed(2)} ${currency}`)
}))

vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({
    get organizations() {
      return shared.orgs
    },
    loadOrganizations: shared.loadOrganizations,
    updateOrganizationBackendConfig: shared.updateOrganizationBackendConfig
  })
}))

vi.mock('../../src/stores/terminalBackends', () => ({
  useTerminalBackendsStore: () => ({
    get backends() {
      return shared.backends
    },
    fetchBackends: shared.fetchBackends
  })
}))

vi.mock('../../src/stores/subscriptionPlans', () => ({
  useSubscriptionPlansStore: () => ({
    get entities() {
      return shared.plans
    },
    ensurePlansLoaded: shared.ensurePlansLoaded,
    formatPrice: shared.formatPrice
  })
}))

import AdminOrganizations from '../../src/components/Pages/Admin/AdminOrganizations.vue'

const mockedAxios = axios as unknown as {
  get: ReturnType<typeof vi.fn>
  patch: ReturnType<typeof vi.fn>
}

function createTestI18n() {
  return createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false
  })
}

function makeOrg(overrides: Partial<any> = {}): any {
  return {
    id: 'org1',
    name: 'acme',
    display_name: 'Acme Corp',
    organization_type: 'team',
    member_count: 5,
    max_members: 10,
    group_count: 1,
    max_groups: 5,
    allowed_backends: [],
    default_backend: '',
    incus_ui_enabled: false,
    ...overrides
  }
}

function mountPage() {
  const i18n = createTestI18n()
  setActivePinia(createPinia())

  return mount(AdminOrganizations, {
    global: {
      plugins: [i18n],
      stubs: {
        'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' },
        AdminOrgPlanModal: {
          name: 'AdminOrgPlanModal',
          props: [
            'visible',
            'organizationId',
            'organizationName',
            'currentPlanId',
            'currentSubscription'
          ],
          template:
            '<div class="plan-modal-stub" :data-visible="String(visible)" :data-org-id="organizationId" :data-org-name="organizationName"></div>'
        }
      }
    }
  })
}

const rowTexts = (wrapper: any) => wrapper.findAll('tbody tr').map((row: any) => row.text())

// Open a row's menu, then click one of its items by its label.
async function chooseInRowMenu(wrapper: any, label: string) {
  await wrapper.find('[data-testid="org-row-menu"]').trigger('click')
  await nextTick()
  const item = wrapper.findAll('[role="menuitem"]').find((i: any) => i.text().trim() === label)
  expect(item, `no menu item "${label}"`).toBeTruthy()
  await item.trigger('click')
  await nextTick()
}

describe('AdminOrganizations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    shared.orgs = []
    shared.backends = []
    shared.plans = []
    // Default: bulk subscriptions fetch returns nothing.
    mockedAxios.get.mockResolvedValue({ data: { data: [] } })
    mockedAxios.patch.mockResolvedValue({})
    // The real store actions return promises.
    shared.loadOrganizations.mockResolvedValue(undefined)
    shared.fetchBackends.mockResolvedValue(undefined)
    shared.ensurePlansLoaded.mockResolvedValue(undefined)
  })

  it('orchestrates the base loads and the bulk subscriptions fetch on mount', async () => {
    shared.orgs = [makeOrg()]
    mountPage()
    await flushPromises()

    expect(shared.loadOrganizations).toHaveBeenCalled()
    expect(shared.fetchBackends).toHaveBeenCalled()
    expect(shared.ensurePlansLoaded).toHaveBeenCalled()
    expect(mockedAxios.get).toHaveBeenCalledWith('/admin/organizations/subscriptions')
  })

  it('still lists the organizations when the terminal backends cannot be loaded', async () => {
    shared.orgs = [makeOrg({ display_name: 'Acme Corp' })]
    shared.fetchBackends.mockRejectedValueOnce(new Error('tt-backend down'))
    const wrapper = mountPage()
    await flushPromises()

    expect(rowTexts(wrapper).join()).toContain('Acme Corp')
  })

  it('counts the organizations of each type in the introduction', async () => {
    shared.orgs = [
      makeOrg({ id: 'p', organization_type: 'personal' }),
      makeOrg({ id: 't1' }),
      makeOrg({ id: 't2' })
    ]
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('header p').text()).toBe('The platform has 3 organizations: 2 teams and 1 personal spaces.')
  })

  // Decision 9: teams first; the chips show the personal spaces or everything.
  it('shows the teams first, then the personal spaces or all of them', async () => {
    shared.orgs = [
      makeOrg({ id: 'p', display_name: 'Personal Org', organization_type: 'personal' }),
      makeOrg({ id: 't', display_name: 'Team Org', organization_type: 'team' })
    ]
    const wrapper = mountPage()
    await flushPromises()

    expect(rowTexts(wrapper)).toHaveLength(1)
    expect(rowTexts(wrapper)[0]).toContain('Team Org')
    expect(rowTexts(wrapper)[0]).toContain('Team')

    await wrapper.find('[data-testid="filter-personal"]').trigger('click')
    expect(rowTexts(wrapper)).toHaveLength(1)
    expect(rowTexts(wrapper)[0]).toContain('Personal space')

    await wrapper.find('[data-testid="filter-all"]').trigger('click')
    expect(rowTexts(wrapper)).toHaveLength(2)
  })

  it('links each organization by name, with its slug under it', async () => {
    shared.orgs = [makeOrg({ id: 'org1', name: 'acme', display_name: 'Acme Corp' })]
    const wrapper = mountPage()
    await flushPromises()

    const link = wrapper.find('tbody a')
    expect(link.attributes('href')).toBe('/organizations/org1')
    expect(link.text()).toBe('Acme Corp')
    expect(wrapper.find('tbody code').text()).toBe('acme')
  })

  // Decision 9: the bulk import page's columns, members and classes against their maximum.
  it('counts members and classes against their maximum, or says there is no limit', async () => {
    shared.orgs = [
      makeOrg({ id: 'a', display_name: 'Acme', member_count: 14, max_members: 50, group_count: 3, max_groups: 10 }),
      makeOrg({ id: 'b', display_name: 'Beta', member_count: 88, max_members: 0, group_count: 12, max_groups: 0 })
    ]
    const wrapper = mountPage()
    await flushPromises()

    expect(rowTexts(wrapper)[0]).toContain('14 / 50')
    expect(rowTexts(wrapper)[0]).toContain('3 / 10')
    expect(rowTexts(wrapper)[1]).toContain('88 / no limit')
    expect(rowTexts(wrapper)[1]).toContain('12 / no limit')
  })

  it('resolves and renders the plan name for an organization with a subscription', async () => {
    shared.orgs = [makeOrg({ id: 'org1', display_name: 'Acme Corp' })]
    mockedAxios.get.mockResolvedValue({
      data: {
        data: [
          {
            organization_id: 'org1',
            subscription_plan_id: 'plan-pro',
            subscription_plan: {
              id: 'plan-pro',
              name: 'Pro Plan',
              price_amount: 3900,
              currency: 'EUR',
              billing_interval: 'month'
            }
          }
        ]
      }
    })
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('[data-testid="org-plan"]').text()).toBe('Pro Plan')
  })

  it('shows the no-plan fallback for an organization without a subscription', async () => {
    shared.orgs = [makeOrg({ id: 'org1', display_name: 'Acme Corp' })]
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.text()).toContain('No plan')
  })

  it('names the allowed backends, or the platform default', async () => {
    shared.backends = [
      { id: 'b1', name: 'Backend One', connected: true, is_default: false, is_active: true },
      { id: 'b2', name: 'Backend Two', connected: true, is_default: false, is_active: true }
    ]
    shared.orgs = [
      makeOrg({ id: 'withBackend', display_name: 'Has Backend', allowed_backends: ['b1', 'b2'] }),
      makeOrg({ id: 'noBackend', display_name: 'No Backend', allowed_backends: [] })
    ]
    const wrapper = mountPage()
    await flushPromises()

    expect(rowTexts(wrapper)[0]).toContain('Backend One, Backend Two')
    expect(rowTexts(wrapper)[1]).toContain('Platform default')
  })

  it('filters visible rows by search query', async () => {
    shared.orgs = [
      makeOrg({ id: 'org1', name: 'acme', display_name: 'Acme Corp' }),
      makeOrg({ id: 'org2', name: 'beta', display_name: 'Beta Inc' })
    ]
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('input[type="search"]').setValue('beta')
    await nextTick()

    expect(rowTexts(wrapper)).toHaveLength(1)
    expect(rowTexts(wrapper)[0]).toContain('Beta Inc')
  })

  it('sorts rows by the organization column when its header is toggled', async () => {
    shared.orgs = [
      makeOrg({ id: 'org1', display_name: 'Acme Corp' }),
      makeOrg({ id: 'org2', display_name: 'Beta Inc' })
    ]
    const wrapper = mountPage()
    await flushPromises()

    expect(rowTexts(wrapper)[0]).toContain('Acme Corp')
    const orgHeader = wrapper.findAll('th').find((th: any) => th.text().includes('Organization'))
    await orgHeader!.trigger('click')
    await nextTick()

    expect(rowTexts(wrapper)[0]).toContain('Beta Inc')
  })

  // Decision 4: the row menu replaces the bulk import page.
  it('offers to open the organization and to import a file into it', async () => {
    shared.orgs = [makeOrg({ id: 'org1', display_name: 'Acme Corp' })]
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.find('[data-testid="org-row-menu"]').trigger('click')
    await nextTick()

    const items = wrapper.findAll('[role="menuitem"]')
    expect(items.map((item: any) => item.text().trim())).toEqual(['Open the organization', 'Import a file', 'Set the backends', 'Change the plan'])
    expect(items[0].attributes('href')).toBe('/organizations/org1')
    expect(items[1].attributes('href')).toBe('/organizations/org1/import')
  })

  it('opens the backend-config modal prefilled with the org config', async () => {
    shared.backends = [
      { id: 'b1', name: 'Backend One', connected: true, is_default: false, is_active: true }
    ]
    shared.orgs = [makeOrg({ id: 'org1', display_name: 'Acme Corp', allowed_backends: ['b1'], incus_ui_enabled: true })]
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('.base-modal-overlay').exists()).toBe(false)
    await chooseInRowMenu(wrapper, 'Set the backends')

    expect(wrapper.find('.base-modal-title').text()).toContain('Acme Corp')
    const b1Checkbox = wrapper
      .findAll('input[type="checkbox"]')
      .find((c: any) => (c.element as HTMLInputElement).value === 'b1')
    expect((b1Checkbox!.element as HTMLInputElement).checked).toBe(true)
  })

  it('saves backend config via PATCH and the store update with the expected payloads', async () => {
    shared.backends = [
      { id: 'b1', name: 'Backend One', connected: true, is_default: false, is_active: true }
    ]
    shared.orgs = [makeOrg({ id: 'org1', display_name: 'Acme Corp', allowed_backends: ['b1'], default_backend: '', incus_ui_enabled: true })]
    const wrapper = mountPage()
    await flushPromises()

    await chooseInRowMenu(wrapper, 'Set the backends')
    await wrapper.find('[data-testid="org-backends-save"]').trigger('click')
    await flushPromises()

    expect(mockedAxios.patch).toHaveBeenCalledWith('/organizations/org1', {
      incus_ui_enabled: true,
      extra_disk_quota_gb: -1
    })
    expect(shared.updateOrganizationBackendConfig).toHaveBeenCalledWith('org1', {
      allowed_backends: ['b1'],
      default_backend: ''
    })
  })

  it('saves the organization\'s extra-disk quota, prefilled with its current one', async () => {
    shared.orgs = [makeOrg({ id: 'org1', display_name: 'Acme Corp', extra_disk_quota_gb: 32 })]
    const wrapper = mountPage()
    await flushPromises()

    await chooseInRowMenu(wrapper, 'Set the backends')
    const quota = wrapper.find('#admin-org-disk-quota')
    expect((quota.element as HTMLInputElement).value).toBe('32')
    await quota.setValue('0')
    await wrapper.find('[data-testid="org-backends-save"]').trigger('click')
    await flushPromises()

    expect(mockedAxios.patch).toHaveBeenCalledWith('/organizations/org1', {
      incus_ui_enabled: false,
      extra_disk_quota_gb: 0
    })
  })

  it('puts an emptied extra-disk quota back to the platform default', async () => {
    shared.orgs = [makeOrg({ id: 'org1', display_name: 'Acme Corp', extra_disk_quota_gb: 32 })]
    const wrapper = mountPage()
    await flushPromises()

    await chooseInRowMenu(wrapper, 'Set the backends')
    await wrapper.find('#admin-org-disk-quota').setValue('')
    await wrapper.find('[data-testid="org-backends-save"]').trigger('click')
    await flushPromises()

    expect(mockedAxios.patch).toHaveBeenCalledWith('/organizations/org1', {
      incus_ui_enabled: false,
      extra_disk_quota_gb: -1
    })
  })

  it('opens the plan modal for the chosen organization', async () => {
    shared.orgs = [makeOrg({ id: 'org1', display_name: 'Acme Corp' })]
    const wrapper = mountPage()
    await flushPromises()

    const stub = wrapper.find('.plan-modal-stub')
    expect(stub.attributes('data-visible')).toBe('false')
    await chooseInRowMenu(wrapper, 'Change the plan')

    expect(stub.attributes('data-visible')).toBe('true')
    expect(stub.attributes('data-org-id')).toBe('org1')
    expect(stub.attributes('data-org-name')).toBe('Acme Corp')
  })

  // The modal shows its own success message, then closes itself.
  it('leaves the plan modal open when a plan is assigned, and refreshes the row', async () => {
    shared.orgs = [makeOrg({ id: 'org1', display_name: 'Acme Corp' })]
    const wrapper = mountPage()
    await flushPromises()
    await chooseInRowMenu(wrapper, 'Change the plan')

    mockedAxios.get.mockResolvedValueOnce({ data: { subscription_plan: { name: 'Team Plan', price_amount: 8900, currency: 'EUR', billing_interval: 'month' } } })
    wrapper.findComponent({ name: 'AdminOrgPlanModal' }).vm.$emit('assigned')
    await flushPromises()

    expect(wrapper.find('.plan-modal-stub').attributes('data-visible')).toBe('true')
    expect(wrapper.find('[data-testid="org-plan"]').text()).toBe('Team Plan')
  })
})
