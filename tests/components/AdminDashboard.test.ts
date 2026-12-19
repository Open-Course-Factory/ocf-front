/**
 * The admin dashboard is an index of the admin menu (#460, decision 3): the
 * same sections and pages, in the same order, with one sentence per page.
 */
import { describe, it, expect } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AdminDashboard from '../../src/components/Pages/Admin/AdminDashboard.vue'

function mountDashboard() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(AdminDashboard, { global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })
}

describe('AdminDashboard', () => {
  it('shows the menu\'s sections, in its order', () => {
    expect(mountDashboard().findAll('h2').map(title => title.text())).toEqual([
      'Facturation', 'Comptes', 'Machines', 'Labs', 'Défis', 'Plateforme', 'Surveillance'
    ])
  })

  it('links every page with one sentence, including the ones the old dashboard missed', () => {
    const wrapper = mountDashboard()
    const links = wrapper.findAllComponents(RouterLinkStub)

    expect(links.map(link => link.props('to'))).toContain('/admin/plan-health')
    expect(links.map(link => link.props('to'))).toContain('/admin/infrastructure')
    expect(links.map(link => link.props('to'))).not.toContain('/admin/bulk-import')
    const health = wrapper.find('[data-testid="admin-page-/admin/plan-health"]')
    expect(health.text()).toContain('Santé des plans')
    expect(health.text()).toContain('Repérer les plans qui ne peuvent lancer aucune machine.')
  })
})
