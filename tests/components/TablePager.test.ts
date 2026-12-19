/**
 * The footer of a long list (#449, reused by #460's admin lists): the range,
 * Précédent, "Page x sur y", Suivant, and the page size.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import TablePager from '../../src/components/Common/TablePager.vue'

function mountPager(props: Record<string, unknown>) {
  return mount(TablePager, {
    props: { range: 'Comptes 1 à 50 sur 1 248', page: 1, pages: 25, pageSize: 50, testid: 'users', ...props },
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', missingWarn: false, fallbackWarn: false })] }
  })
}

describe('TablePager', () => {
  it('says the range and the page', () => {
    const wrapper = mountPager({})

    expect(wrapper.find('[data-testid="users-pagination"]').text()).toContain('Comptes 1 à 50 sur 1 248')
    expect(wrapper.find('[data-testid="users-page-indicator"]').text()).toBe('Page 1 sur 25')
  })

  it('cannot go back from the first page nor on from the last', () => {
    expect(mountPager({}).find('[data-testid="users-page-previous"]').attributes('disabled')).toBeDefined()
    expect(mountPager({ page: 25 }).find('[data-testid="users-page-next"]').attributes('disabled')).toBeDefined()
  })

  it('asks for the next page, the previous one, and another size', async () => {
    const wrapper = mountPager({ page: 2 })

    await wrapper.find('[data-testid="users-page-next"]').trigger('click')
    await wrapper.find('[data-testid="users-page-previous"]').trigger('click')
    await wrapper.find('[data-testid="users-page-size"]').setValue('100')

    expect(wrapper.emitted('next')).toHaveLength(1)
    expect(wrapper.emitted('previous')).toHaveLength(1)
    expect(wrapper.emitted('update:pageSize')?.[0]).toEqual([100])
  })
})
