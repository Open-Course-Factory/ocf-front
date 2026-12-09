/**
 * A learner lands where their class is. With no organization chosen by hand,
 * a user whose classes live in a team organization starts there, not in
 * whichever team organization the API happened to list first, and never in
 * their personal space. A choice made in the switcher still wins.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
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
import { useOrganizationsStore } from '../../src/stores/organizations'

const mockGet = vi.mocked(axios.get)

const personalOrg = { id: 'org-personal', display_name: 'Lea', organization_type: 'personal' }
const firstTeam = { id: 'org-first', display_name: 'First Team', organization_type: 'team' }
const schoolOrg = { id: 'org-school', display_name: 'School', organization_type: 'team' }
const otherSchool = { id: 'org-other', display_name: 'Other School', organization_type: 'team' }

function classIn(organizationId: string, updatedAt: string) {
  return { id: `class-${organizationId}`, display_name: 'Class', organization_id: organizationId, updated_at: updatedAt }
}

function serve(organizations: any[], classes: any[]) {
  mockGet.mockImplementation(async (url: string) => {
    if (url.startsWith('/organizations')) return { data: { data: organizations, hasMore: false } }
    if (url.startsWith('/class-groups')) return { data: { data: classes } }
    throw new Error(`unexpected GET ${url}`)
  })
}

describe('organizations — landing in the class organization', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    mockGet.mockReset()
  })

  it('starts in the organization of the most recently active class', async () => {
    serve(
      [personalOrg, firstTeam, schoolOrg, otherSchool],
      [classIn('org-other', '2026-09-01T00:00:00Z'), classIn('org-school', '2026-11-01T00:00:00Z')]
    )
    const store = useOrganizationsStore()

    await store.loadOrganizations()

    expect(store.currentOrganization?.id).toBe('org-school')
  })
  it('keeps the organization the user chose in the switcher', async () => {
    serve([personalOrg, schoolOrg], [classIn('org-school', '2026-11-01T00:00:00Z')])
    localStorage.setItem('currentOrganizationId', 'org-personal')
    const store = useOrganizationsStore()

    await store.loadOrganizations()

    expect(store.currentOrganization?.id).toBe('org-personal')
  })

  it('does not save the landing as a choice', async () => {
    serve([personalOrg, schoolOrg], [classIn('org-school', '2026-11-01T00:00:00Z')])
    const store = useOrganizationsStore()

    await store.loadOrganizations()

    expect(localStorage.getItem('currentOrganizationId')).toBeNull()
  })
})
