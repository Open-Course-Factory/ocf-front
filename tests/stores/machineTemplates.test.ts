/**
 * Saving a machine template that labs use: ocf-core answers 409 with the labs
 * it would change, and the author's choice comes back as `mode`.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { computed, ref } from 'vue'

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

vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

const switchOn = ref(true)
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => computed(() => switchOn.value) })
}))
vi.mock('../../src/composables/useScenarioEditorAccess', () => ({
  useScenarioEditorAccess: () => ({ canAccessScenarioEditor: computed(() => true) })
}))
const verdict = ref<boolean | undefined>(true)
const orgWithTemplates = ref<string | null>(null)
const sources = ref<{ organization_id: string, contributing_features: string[] }[]>([])
const authoredOrgs = ref<string[]>([])
vi.mock('../../src/stores/userMemberships', () => ({
  useUserMembershipsStore: () => ({ canAuthorInOrg: (id: string) => authoredOrgs.value.includes(id) })
}))
vi.mock('../../src/stores/permissions', () => ({
  usePermissionsStore: () => ({
    get effectiveFeatures() { return { can_author_machine_templates: verdict.value } },
    get allOrgFeatures() { return { source_organizations: sources.value } },
    getOrgWithFeature: (feature: string) => (feature === 'machine_templates' ? orgWithTemplates.value : null)
  })
}))

import axios from 'axios'
import { useMachineTemplatesStore } from '../../src/stores/machineTemplates'

const mockPatch = vi.mocked(axios.patch)
const mockPost = vi.mocked(axios.post)
const mockGet = vi.mocked(axios.get)
const mockDelete = vi.mocked(axios.delete)

describe('machine templates store', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('returns the labs a save would change instead of saving', async () => {
    mockPatch.mockRejectedValueOnce({
      response: { status: 409, data: { error: { code: 'template_in_use', message: 'in use', details: {
        labs: [{ id: 'l1', name: 'fw', title: 'Firewall basics' }], other_count: 4
      } } } }
    })

    const result = await useMachineTemplatesStore().saveTemplate('t1', { title: 'Router' })

    expect(result).toEqual({ status: 'in_use', inUse: { labs: [{ id: 'l1', name: 'fw', title: 'Firewall basics' }], other_count: 4 } })
  })

  it('opens the warning only for the in-use code, whatever another 409 carries', async () => {
    mockPatch.mockRejectedValueOnce({ response: { status: 409, data: { error: { code: 'conflict', message: 'delete in use', details: { labs: [] } } } } })
    await expect(useMachineTemplatesStore().saveTemplate('t1', {})).rejects.toBeTruthy()
  })

  it('rethrows the 409 of a frozen template, which names no labs', async () => {
    mockPatch.mockRejectedValueOnce({ response: { status: 409, data: { error: { code: 'template_frozen', message: 'frozen' } } } })
    await expect(useMachineTemplatesStore().saveTemplate('t1', {})).rejects.toBeTruthy()
  })

  it('sends the chosen mode, then reads the saved template back', async () => {
    mockPatch.mockResolvedValueOnce({ status: 204, data: '' })
    mockGet.mockResolvedValueOnce({ data: { id: 't1', title: 'Router' } })

    const result = await useMachineTemplatesStore().saveTemplate('t1', { title: 'Router' }, 'freeze')

    expect(mockPatch).toHaveBeenCalledWith('/machine-templates/t1', { title: 'Router', mode: 'freeze' })
    expect(mockGet).toHaveBeenCalledWith('/machine-templates/t1')
    expect(result).toEqual({ status: 'saved', template: { id: 't1', title: 'Router' } })
  })

  it('takes a template\'s category off with the empty id ocf-core\'s edit expects', async () => {
    mockPatch.mockResolvedValueOnce({ status: 204, data: '' })
    mockGet.mockResolvedValueOnce({ data: { id: 't1' } })

    await useMachineTemplatesStore().saveTemplate('t1', { title: 'Router', category_id: null })

    expect(mockPatch).toHaveBeenCalledWith('/machine-templates/t1', { title: 'Router', category_id: '' })
  })

  it('rethrows any other error', async () => {
    mockPatch.mockRejectedValueOnce({ response: { status: 400, data: {} } })
    await expect(useMachineTemplatesStore().saveTemplate('t1', {})).rejects.toBeTruthy()
  })

  it('creates a template in its organization', async () => {
    mockPost.mockResolvedValueOnce({ data: { id: 't9' } })

    const created = await useMachineTemplatesStore().createTemplate('org-1', { title: 'Server' })

    expect(mockPost).toHaveBeenCalledWith('/organizations/org-1/machine-templates', { title: 'Server' })
    expect(created).toEqual({ id: 't9' })
  })

  it('creates a copy by naming its source', async () => {
    mockPost.mockResolvedValueOnce({ data: { id: 't10' } })

    await useMachineTemplatesStore().createTemplate('org-1', { title: 'Server, mine' }, 't1')

    expect(mockPost).toHaveBeenCalledWith('/organizations/org-1/machine-templates', { title: 'Server, mine', copy_of: 't1' })
  })

  it('starts a test session of the template', async () => {
    mockPost.mockResolvedValueOnce({ data: { terminal_session_id: 's1', status: 'running' } })

    const session = await useMachineTemplatesStore().testBoot('t1')

    expect(session.terminal_session_id).toBe('s1')
  })

  it('says it is loading while the list is on its way', async () => {
    let answer!: (value: unknown) => void
    mockGet.mockReturnValueOnce(new Promise(resolve => { answer = resolve }))
    const store = useMachineTemplatesStore()

    const loading = store.loadTemplates()
    expect(store.isLoading).toBe(true)
    answer({ data: { data: [{ id: 't1' }], totalPages: 1 } })
    await loading
    expect(store.isLoading).toBe(false)
  })

  it('lets an author build templates with the switch on and the backend saying yes', () => {
    switchOn.value = true; verdict.value = true
    expect(useMachineTemplatesStore().canAuthorTemplates).toBe(true)
  })

  it('refuses while the backend has not said yes', () => {
    switchOn.value = true; verdict.value = undefined
    expect(useMachineTemplatesStore().canAuthorTemplates).toBe(false)
  })

  it('refuses with the platform switch off, whatever the backend says', () => {
    switchOn.value = false; verdict.value = true
    expect(useMachineTemplatesStore().canAuthorTemplates).toBe(false)
  })
  it('names the labs that keep a template from being deleted', async () => {
    mockDelete.mockRejectedValueOnce({ response: { status: 409, data: { error: { code: 'ENT012', message: '1 labs run on this machine template' } } } })
    mockGet.mockResolvedValueOnce({ data: { labs: [{ id: 'l1', name: 'routing', title: 'Static routing' }], other_count: 2 } })
    const store = useMachineTemplatesStore()

    const result = await store.deleteTemplate('t1')

    expect(mockDelete).toHaveBeenCalledWith('/machine-templates/t1')
    expect(mockGet).toHaveBeenCalledWith('/machine-templates/t1/usage')
    expect(result).toEqual({ status: 'in_use', inUse: { labs: [{ id: 'l1', name: 'routing', title: 'Static routing' }], other_count: 2 } })
  })
  it('says where the user can build templates when it is another organization', () => {
    verdict.value = false
    orgWithTemplates.value = 'Shared Test Org'
    expect(useMachineTemplatesStore().authoringDeniedReason).toContain('Shared Test Org')
  })

  it('says templates come with some plans when no organization of the user has them', () => {
    verdict.value = false
    orgWithTemplates.value = null
    expect(useMachineTemplatesStore().authoringDeniedReason).toBe('Included in some plans')
  })
  describe('whether the user builds templates somewhere', () => {
    beforeEach(() => {
      switchOn.value = true
      verdict.value = false
      sources.value = [{ organization_id: 'org-team', contributing_features: ['machine_templates'] }]
      authoredOrgs.value = []
    })

    it('is no for a learner of the only organization whose plan has templates', () => {
      authoredOrgs.value = ['org-personal']
      expect(useMachineTemplatesStore().canAuthorTemplatesSomewhere).toBe(false)
    })

    it('is yes for a teacher of that organization, while another one is current', () => {
      authoredOrgs.value = ['org-team']
      expect(useMachineTemplatesStore().canAuthorTemplatesSomewhere).toBe(true)
    })
  })
})
