/**
 * An organization's group and member limits are set by the platform
 * administrator (ocf-core drops them from anyone else's edit). Its owner sees
 * them, read only, and does not send them; an administrator edits them.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const viewer = vi.hoisted(() => ({ admin: false }))
vi.mock('../../src/composables/useAdminViewMode', () => ({
  useAdminViewMode: () => ({ isAdmin: ref(viewer.admin) })
}))

import OrganizationModal from '../../src/components/Organizations/OrganizationModal.vue'

const organization = {
  id: 'org-1', name: 'acme', display_name: 'Acme', description: '', owner_user_id: 'owner-1',
  organization_type: 'team', max_groups: 250, max_members: 100, is_active: true, member_count: 3
} as any

function mountModal(admin: boolean, org: any = organization) {
  viewer.admin = admin
  const i18n = createTestI18n()
  ;(i18n.global.locale as unknown as { value: string }).value = 'fr'
  return mount(OrganizationModal, {
    props: { isOpen: true, organization: org },
    global: { plugins: [i18n], stubs: { BaseModal: { template: '<div><slot /><slot name="footer" /></div>' }, AdminBadge: true } }
  })
}

describe('OrganizationModal — limits set by the platform', () => {
  it('shows an owner the limits read only, and leaves them out of the edit', async () => {
    const wrapper = mountModal(false)

    expect(wrapper.find('#org-max-groups').exists()).toBe(false)
    expect(wrapper.find('#org-max-members').exists()).toBe(false)
    const limits = wrapper.find('[data-testid="org-limits-readonly"]')
    expect(limits.text()).toContain('250')
    expect(limits.text()).toContain('100')
    expect(limits.text()).toContain('Fixé par l\'administrateur de la plateforme')

    await wrapper.find('.btn-primary').trigger('click')
    const sent = wrapper.emitted('submit')![0][0] as Record<string, unknown>
    expect(sent).not.toHaveProperty('max_groups')
    expect(sent).not.toHaveProperty('max_members')
    expect(sent.display_name).toBe('Acme')
  })

  it('offers no limits to a member creating an organization', async () => {
    const wrapper = mountModal(false, null)
    await wrapper.find('#org-name').setValue('mine')
    await wrapper.find('#org-display-name').setValue('Mine')

    expect(wrapper.find('#org-max-members').exists()).toBe(false)
    await wrapper.find('.btn-primary').trigger('click')
    expect(wrapper.emitted('submit')![0][0]).not.toHaveProperty('max_members')
  })

  it('lets a platform administrator edit the limits', async () => {
    const wrapper = mountModal(true)

    await wrapper.find('#org-max-members').setValue('500')
    await wrapper.find('.btn-primary').trigger('click')

    expect(wrapper.emitted('submit')![0][0]).toMatchObject({ max_groups: 250, max_members: 500 })
  })
})
