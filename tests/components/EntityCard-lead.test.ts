/**
 * EntityCard — the first cell of a row in the generic list: the title (a link
 * to the detail page when the store has one), the second line, the archived
 * badge in a reserved slot, and every other field folded under a chevron.
 */
import { describe, it, expect } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import EntityCard from '../../src/components/Cards/EntityCard.vue'
import i18n from '../../src/i18n'
import { buildFieldList, field } from '../../src/utils/fieldBuilder'

const fieldList = buildFieldList([
  field('id').hidden(),
  field('name', 'Nom'),
  field('description', 'Description').textarea(),
  field('price', 'Prix').listColumn(),
  field('role', 'Rôle requis'),
  field('stripe_id', 'Identifiant Stripe'),
])

function mountCard(entity: Record<string, any>, store: Record<string, any> = {}) {
  setActivePinia(createPinia())
  i18n.global.locale.value = 'fr'
  return mount(EntityCard, {
    props: { entity, entityStore: { $id: 'plans', fieldList, ...store } as any },
    global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } },
  })
}

describe('EntityCard — the title cell', () => {
  it('links the title to the detail page of a store that has one', () => {
    const wrapper = mountCard({ id: 'p2', name: 'Solo' }, { detailRouteName: 'PlanDetails' })
    const link = wrapper.findComponent(RouterLinkStub)
    expect(link.text()).toBe('Solo')
    expect(link.props('to')).toEqual({ name: 'PlanDetails', params: { id: 'p2' } })
  })

  it('shows the second line under the title', () => {
    const wrapper = mountCard({ id: 'p2', name: 'Solo', description: 'Un formateur indépendant.' })
    expect(wrapper.text()).toContain('Un formateur indépendant.')
  })

  it('folds open the other fields, saying which ones hold nothing', async () => {
    const wrapper = mountCard({ id: 'p2', name: 'Solo', role: 'Membre', stripe_id: '' })
    expect(wrapper.find('dl').exists()).toBe(false)

    await wrapper.find('[data-testid="entity-fold"]').trigger('click')

    const details = wrapper.find('dl').text()
    expect(details).toContain('Rôle requis')
    expect(details).toContain('Membre')
    expect(details).toContain('Non renseigné')
    expect(details).not.toContain('Prix')
  })

  it('keeps the archived badge in place, hidden, while the row is in service', () => {
    const live = mountCard({ id: 'p2', name: 'Solo' }, { archivable: true })
    const badge = live.find('[data-testid="entity-archived-badge"]')
    expect(badge.attributes('aria-hidden')).toBe('true')

    const archived = mountCard({ id: 'p7', name: 'Pro', archived_at: '2026-06-01' }, { archivable: true })
    expect(archived.find('[data-testid="entity-archived-badge"]').attributes('aria-hidden')).toBe('false')
  })

  it("reads a list value through the store's own formatter", async () => {
    setActivePinia(createPinia())
    const orgs = buildFieldList([
      field('name', 'Nom'),
      field('organization_ids', 'Organisations').checkboxGroup().withDisplayFormatter((ids: string[]) => ids.map(id => `org ${id}`).join(', ')),
    ])
    const wrapper = mount(EntityCard, {
      props: { entity: { id: 'p1', name: 'Pool', organization_ids: ['a', 'b'] }, entityStore: { $id: 'pools', fieldList: orgs } as any },
      global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } },
    })
    expect(wrapper.text()).toContain('org a, org b')
  })

  it('draws no FontAwesome icon', async () => {
    const wrapper = mountCard({ id: 'p2', name: 'Solo', role: 'Membre' }, { archivable: true })
    await wrapper.find('[data-testid="entity-fold"]').trigger('click')
    expect(wrapper.html()).not.toMatch(/\bfa-/)
  })
})
