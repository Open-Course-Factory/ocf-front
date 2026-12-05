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
vi.mock('../../src/stores/permissions', () => ({
  usePermissionsStore: () => ({ get effectiveFeatures() { return { can_author_machine_templates: verdict.value } } })
}))

import axios from 'axios'
import { useMachineTemplatesStore } from '../../src/stores/machineTemplates'

const mockPatch = vi.mocked(axios.patch)
const mockPost = vi.mocked(axios.post)

describe('machine templates store', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('returns the labs a save would change instead of saving', async () => {
    mockPatch.mockRejectedValueOnce({
      response: { status: 409, data: { labs: [{ id: 'l1', title: 'Firewall basics' }], other_count: 4 } }
    })

    const result = await useMachineTemplatesStore().saveTemplate('t1', { title: 'Router' })

    expect(result).toEqual({ status: 'in_use', inUse: { labs: [{ id: 'l1', title: 'Firewall basics' }], other_count: 4 } })
  })

  it('sends the chosen mode, and names the copy a copy save made', async () => {
    mockPatch.mockResolvedValueOnce({ data: { id: 't2', title: 'Router' } })

    const result = await useMachineTemplatesStore().saveTemplate('t1', { title: 'Router' }, 'copy')

    expect(mockPatch).toHaveBeenCalledWith('/machine-templates/t1', { title: 'Router', mode: 'copy' })
    expect(result).toEqual({ status: 'saved', template: { id: 't2', title: 'Router' } })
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
  it('lets an author build templates only with the switch on and the backend saying yes', () => {
    const store = useMachineTemplatesStore()
    switchOn.value = true; verdict.value = true
    expect(store.canAuthorTemplates).toBe(true)
    verdict.value = undefined
    expect(store.canAuthorTemplates).toBe(false)
    verdict.value = true; switchOn.value = false
    expect(store.canAuthorTemplates).toBe(false)
  })
})
