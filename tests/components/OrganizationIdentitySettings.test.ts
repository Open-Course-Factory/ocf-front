/**
 * L'organisation (board 457, Settings): the name, the description and the
 * details printed on the training reports, saved together. The limits are the
 * platform's: only an administrator sees and changes them (ocf-core drops them
 * from anyone else's edit).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

const updateOrganization = vi.fn()
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ updateOrganization: (...a: unknown[]) => updateOrganization(...a) }),
}))
const toastError = vi.fn()
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: (...a: unknown[]) => toastError(...a) }) }))
const isAdmin = ref(false)
vi.mock('../../src/composables/useAdminViewMode', () => ({ useAdminViewMode: () => ({ isAdmin }) }))

import OrganizationIdentitySettings from '../../src/components/Organizations/OrganizationIdentitySettings.vue'

const organization = {
  id: 'org-1', name: 'solution-exemple', display_name: 'Solution Exemple', description: 'Formations Linux',
  siret: '10299352400010', training_declaration_number: '11755555575', max_members: 50, max_groups: 20,
}

function mountSection() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(OrganizationIdentitySettings, { props: { organization: organization as never }, global: { plugins: [i18n] } })
}

describe("the organisation's identity settings", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isAdmin.value = false
    updateOrganization.mockResolvedValue({})
  })

  it('shows the saved details', () => {
    const w = mountSection()

    expect((w.get('[data-test="organization-name"]').element as HTMLInputElement).value).toBe('Solution Exemple')
    expect((w.get('[data-test="organization-siret"]').element as HTMLInputElement).value).toBe('10299352400010')
    expect((w.get('[data-test="organization-declaration-number"]').element as HTMLInputElement).value).toBe('11755555575')
  })

  it('saves them together, trimmed, without the limits', async () => {
    const w = mountSection()
    await w.get('[data-test="organization-siret"]').setValue(' 10299352400011 ')
    await w.get('[data-test="identity-save"]').trigger('click')
    await flushPromises()

    expect(updateOrganization).toHaveBeenCalledWith('org-1', {
      display_name: 'Solution Exemple', description: 'Formations Linux', siret: '10299352400011', training_declaration_number: '11755555575',
    })
    expect(w.find('[data-test="organization-max-members"]').exists()).toBe(false)
    expect(w.emitted('updated')).toHaveLength(1)
  })

  it('lets an administrator change the limits', async () => {
    isAdmin.value = true
    const w = mountSection()
    await w.get('[data-test="organization-max-members"]').setValue(80)
    await w.get('[data-test="identity-save"]').trigger('click')
    await flushPromises()

    expect(updateOrganization).toHaveBeenCalledWith('org-1', expect.objectContaining({ max_members: 80, max_groups: 20 }))
  })

  it('reports a refused save in the backend words', async () => {
    updateOrganization.mockRejectedValue(new Error('refused'))
    const w = mountSection()
    await w.get('[data-test="identity-save"]').trigger('click')
    await flushPromises()

    expect(toastError).toHaveBeenCalledWith('refused')
    expect(w.emitted('updated')).toBeUndefined()
  })
})
