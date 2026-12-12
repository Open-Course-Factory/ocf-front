/**
 * An organization that keeps its learners' labs on the servers
 * (require_server_runs): a manager sets it, and a lab in the browser is then
 * refused at launch (422 servers_required).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

const updateRetentionDays = vi.fn()
const updateRequireServerRuns = vi.fn()
const updateTrainingIdentity = vi.fn()
const toastSuccess = vi.fn()
const toastError = vi.fn()

// The AI assistant section (src/services/domain/organization/organizationService.ts)
// fetches its config on mount — stub axios so these retention-focused tests
// never make a real HTTP call.
const getMock = vi.fn()
const putMock = vi.fn()
vi.mock('axios', () => ({
  default: {
    get: (...args: any[]) => getMock(...args),
    put: (...args: any[]) => putMock(...args),
    post: vi.fn(),
    delete: vi.fn()
  }
}))

vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({
    updateRetentionDays: (...args: any[]) => updateRetentionDays(...args),
    updateTrainingIdentity: (...args: any[]) => updateTrainingIdentity(...args),
    updateRequireServerRuns: (...args: any[]) => updateRequireServerRuns(...args),
    convertToTeamOrganization: vi.fn(),
    deleteOrganization: vi.fn()
  })
}))

vi.mock('../../src/composables/useToast', () => ({
  useToast: () => ({ success: (...a: any[]) => toastSuccess(...a), error: (...a: any[]) => toastError(...a) })
}))

vi.mock('../../src/composables/useAdminViewMode', () => ({
  useAdminViewMode: () => ({ isAdmin: ref(false) })
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() })
}))

import OrganizationSettingsTab from '../../src/components/Organizations/OrganizationSettingsTab.vue'

const organization = {
  id: 'org-1',
  name: 'esitech',
  display_name: 'ESITECH',
  owner_user_id: 'owner-1',
  organization_type: 'team',
  is_personal: false,
  max_groups: 20,
  max_members: 100,
  is_active: true,
  member_count: 3,
  retention_days: null
}

function mountTab(props: Record<string, any> = {}) {
  return mount(OrganizationSettingsTab, {
    props: { organization, organizationId: 'org-1', isOwner: true, canDelete: true, ...props },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: {
        BaseModal: { template: '<div v-if="visible"><slot /></div>', props: ['visible'] },
        AdminBadge: { template: '<span />', props: ['iconOnly'] }
      }
    }
  })
}

describe('OrganizationSettingsTab, labs on the servers only', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getMock.mockResolvedValue({ data: {} })
  })

  it('shows the setting as the organization has it, and saves a change at once', async () => {
    updateRequireServerRuns.mockResolvedValue({})
    const wrapper = mountTab({ organization: { ...organization, require_server_runs: false }, isOwner: false })
    await flushPromises()
    const box = wrapper.get<HTMLInputElement>('[data-test="require-server-runs"]')
    expect(box.element.checked).toBe(false)
    await box.setValue(true)
    await flushPromises()
    expect(updateRequireServerRuns).toHaveBeenCalledWith('org-1', true)
    expect(box.element.checked).toBe(true)
  })

  it('puts the box back when the change is refused', async () => {
    updateRequireServerRuns.mockRejectedValue(new Error('refused'))
    const wrapper = mountTab({ organization: { ...organization, require_server_runs: true } })
    await flushPromises()
    const box = wrapper.get<HTMLInputElement>('[data-test="require-server-runs"]')
    await box.setValue(false)
    await flushPromises()
    expect(box.element.checked).toBe(true)
    expect(toastError).toHaveBeenCalled()
  })
})
