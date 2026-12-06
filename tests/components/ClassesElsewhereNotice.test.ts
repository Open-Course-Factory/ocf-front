/**
 * A learner who opens "Labs" or "Mes classes" in an organization that holds
 * none of their classes is told where the classes are, and gets there in one
 * click, instead of an empty page or an invitation to create an organization.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn() },
    },
  },
}))

import axios from 'axios'
import i18n from '../../src/i18n'
import { useOrganizationsStore } from '../../src/stores/organizations'
import ClassesElsewhereNotice from '../../src/components/Common/ClassesElsewhereNotice.vue'

const mockGet = vi.mocked(axios.get)

const personalOrg = { id: 'org-personal', display_name: 'Lea', organization_type: 'personal' }
const schoolOrg = { id: 'org-school', display_name: 'Shared Test Org', organization_type: 'team' }

async function storeIn(currentId: string, classOrganizationIds: string[]) {
  mockGet.mockImplementation(async (url: string) => {
    if (url.startsWith('/organizations')) return { data: { data: [personalOrg, schoolOrg], hasMore: false } }
    if (url.startsWith('/class-groups')) {
      return { data: { data: classOrganizationIds.map(id => ({ id: `class-${id}`, organization_id: id, updated_at: '2026-11-01T00:00:00Z' })) } }
    }
    return { data: {} }
  })
  localStorage.setItem('currentOrganizationId', currentId)
  const store = useOrganizationsStore()
  await store.loadOrganizations()
  return store
}

function mountNotice() {
  return mount(ClassesElsewhereNotice, { global: { plugins: [i18n] } })
}

describe('ClassesElsewhereNotice', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    mockGet.mockReset()
    i18n.global.locale.value = 'en'
  })

  it('names the organization holding the classes', async () => {
    await storeIn('org-personal', ['org-school'])

    const wrapper = mountNotice()

    expect(wrapper.text()).toContain('Your classes are in Shared Test Org')
  })

  it('switches to that organization in one click', async () => {
    const store = await storeIn('org-personal', ['org-school'])

    const wrapper = mountNotice()
    await wrapper.find('[data-test="classes-elsewhere-switch"]').trigger('click')
    await flushPromises()

    expect(store.currentOrganization?.id).toBe('org-school')
    expect(wrapper.find('[data-test="classes-elsewhere"]').exists()).toBe(false)
  })

  it('stays silent where the classes are', async () => {
    await storeIn('org-school', ['org-school'])

    expect(mountNotice().find('[data-test="classes-elsewhere"]').exists()).toBe(false)
  })

  it('stays silent for a user with no class', async () => {
    await storeIn('org-personal', [])

    expect(mountNotice().find('[data-test="classes-elsewhere"]').exists()).toBe(false)
  })
})
