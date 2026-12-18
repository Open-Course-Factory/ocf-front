/**
 * EntityCard — the generic list's title cell shows dates and prices in the app language.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import EntityCard from '../../src/components/Cards/EntityCard.vue'
import i18n from '../../src/i18n'
import { buildFieldList, field } from '../../src/utils/fieldBuilder'

const appLocale = i18n.global.locale.value
afterEach(() => {
  i18n.global.locale.value = appLocale
})

describe('EntityCard — dates and prices follow the app language', () => {
  it.each([
    ['en', /€19\.99/, '15/03/2026'],
    // Intl puts a non-breaking space before the euro sign.
    ['fr', /19,99\s€/, '15/03/2026'],
  ] as const)('shows a %s user %s and %s', async (locale, price, date) => {
    const pinia = createPinia()
    setActivePinia(pinia)
    i18n.global.locale.value = locale
    const fieldList = buildFieldList([
      field('name', 'Name'),
      field('price_amount', 'Price').listColumn(),
      field('paid_date', 'Paid'),
    ])

    const wrapper = mount(EntityCard, {
      props: {
        // Mid-morning UTC: the same calendar day in every zone from UTC-10 to UTC+13.
        entity: { name: 'Invoice', price_amount: 1999, paid_date: '2026-03-15T10:00:00Z' },
        entityStore: { $id: 'invoices', fieldList } as any,
      },
      global: { plugins: [i18n, pinia], stubs: { RouterLink: true } },
    })
    await wrapper.find('[data-testid="entity-fold"]').trigger('click')

    expect(wrapper.text()).toMatch(price)
    expect(wrapper.find('dl').text()).toContain(date)
  })
})
