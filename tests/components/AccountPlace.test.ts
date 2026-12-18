/**
 * One purchase of places (board 458, Licences "detail"): its period in one line
 * in the app language, its places assigned or free, a search by name or email,
 * and an answer when the purchase cannot be found instead of a blank page.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 'batch-1' }, query: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showSuccess: vi.fn(), showError: vi.fn(), showConfirm: vi.fn() }),
}))
vi.mock('../../src/services/domain/user', () => ({
  userService: { getUsersByIds: vi.fn().mockResolvedValue([{ id: 'u-ines', display_name: 'Inès Moreau', email: 'ines@example.com' }, { id: 'u-karim', display_name: 'Karim Benali', email: 'karim@example.com' }]) },
}))
vi.mock('../../src/stores/classGroups', () => ({
  useClassGroupsStore: () => ({ entities: [{ id: 'g1', display_name: 'BTS SIO 1' }], loadEntities: vi.fn().mockResolvedValue(undefined) }),
}))

const BATCH = {
  id: 'batch-1',
  status: 'active',
  group_id: 'g1',
  subscription_plan: { name: 'Formateur' },
  total_quantity: 3,
  assigned_quantity: 2,
  available_quantity: 1,
  current_period_start: '2027-01-05T10:00:00Z',
  current_period_end: '2027-02-05T10:00:00Z',
}
const store = {
  batches: [] as any[],
  currentBatch: null as any,
  currentBatchLicenses: [
    { id: 'l1', status: 'active', user_id: 'u-ines' },
    { id: 'l2', status: 'active', user_id: 'u-karim' },
    { id: 'l3', status: 'unassigned' },
  ],
  loadBatches: vi.fn(),
  loadBatch: vi.fn(),
  loadBatchLicenses: vi.fn(),
}
vi.mock('../../src/stores/subscriptionBatches', () => ({ useSubscriptionBatchesStore: () => store }))

import AccountPlace from '../../src/components/Pages/AccountPlace.vue'
import i18n from '../../src/i18n'

async function mountDetails(locale: 'en' | 'fr' = 'fr') {
  setActivePinia(createPinia())
  i18n.global.locale.value = locale
  const wrapper = mount(AccountPlace, {
    global: { plugins: [i18n], stubs: { LicenseAssignmentModal: true, AddLicensesModal: true, RouterLink: RouterLinkStub } },
  })
  await flushPromises()
  return wrapper
}

describe('AccountPlace', () => {
  beforeEach(() => {
    store.batches = [BATCH]
    store.currentBatch = null
  })

  it.each(['en', 'fr'] as const)('says the period and how many places are taken in one line (%s)', async locale => {
    const wrapper = await mountDetails(locale)

    expect(wrapper.get('h1').text()).toBe('BTS SIO 1, 3 places')
    const intro = wrapper.get('.labinux-page-header p').text()
    expect(intro).toContain('05/01/2027')
    expect(intro).toContain('05/02/2027')
    expect(intro).toContain(locale === 'fr' ? '2 places attribuées, 1 libres' : '2 places assigned, 1 free')
  })

  it('lists each learner with their email, and the free place', async () => {
    const wrapper = await mountDetails()

    const rows = wrapper.findAll('[data-testid="place-row"]').map(r => r.text())
    expect(rows[0]).toContain('Inès Moreau')
    expect(rows[0]).toContain('ines@example.com')
    expect(rows[0]).toContain('Retirer')
    expect(rows[2]).toContain('Place libre')
    expect(rows[2]).toContain('Attribuer')
  })

  it('finds a learner by email', async () => {
    const wrapper = await mountDetails()

    await wrapper.get('[data-testid="place-search"]').setValue('karim@')
    const rows = wrapper.findAll('[data-testid="place-row"]')
    expect(rows.map(r => r.text())).toEqual([expect.stringContaining('Karim Benali')])
  })

  it.each([404, 403])('says the purchase cannot be found when the server answers %s, instead of a blank page', async status => {
    store.batches = []
    store.loadBatch.mockRejectedValueOnce({ response: { status } })
    const wrapper = await mountDetails()

    expect(wrapper.get('[data-testid="place-not-found"]').text()).toContain('Cet achat est introuvable')
    expect(wrapper.find('[data-testid="place-row"]').exists()).toBe(false)
  })

  it('says the purchase could not be loaded when the server fails', async () => {
    store.batches = []
    store.loadBatch.mockRejectedValueOnce({ response: { status: 500 } })
    const wrapper = await mountDetails()

    expect(wrapper.get('[data-testid="place-not-found"]').text()).toContain("Cet achat n'a pas pu être chargé")
  })
})
