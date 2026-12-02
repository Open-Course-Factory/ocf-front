/**
 * A visitor (no account, e.g. the public help opened from the website) gets
 * 401 on /features. The flags then come from /public-features, so a help
 * section behind a feature the platform shows publicly is listed for them.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn() }
    }
  }
}))

import axios from 'axios'
import { featureFlagService } from '../../src/services/features/featureFlags'
import { useHelpRegistryStore } from '../../src/stores/helpRegistry'

const mockedAxios = vi.mocked(axios)
const text = { en: 'x', fr: 'x' }

function visitorBackend(publicFeatures: { key: string; enabled: boolean }[]) {
  mockedAxios.get.mockImplementation(async (url: string) => {
    if (url === '/features') {
      throw Object.assign(new Error('Unauthorized'), { response: { status: 401 } })
    }
    if (url === '/public-features') return { data: publicFeatures }
    throw new Error(`unexpected GET ${url}`)
  })
}

function sectionIds() {
  return useHelpRegistryStore().filteredSections.map(s => s.id)
}

describe('help registry — visitor without an account', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    const registry = useHelpRegistryStore()
    registry.registerSection({ id: 'account', title: text, description: text, icon: '', items: [] })
    registry.registerSection({ id: 'labs', title: text, description: text, icon: '', items: [], featureFlag: 'scenarios' })
    registry.registerSection({ id: 'groups', title: text, description: text, icon: '', items: [], featureFlag: 'class_groups' })
    registry.registerSection({ id: 'courses', title: text, description: text, icon: '', items: [], featureFlag: 'course_conception' })
  })

  it('lists a section whose feature the platform shows publicly', async () => {
    visitorBackend([{ key: 'scenarios', enabled: true }, { key: 'class_groups', enabled: false }])

    await featureFlagService.fetchFromBackend(true)

    expect(sectionIds()).toEqual(['account', 'labs'])
  })

  it('keeps a section hidden when its feature is missing from the public list', async () => {
    visitorBackend([{ key: 'scenarios', enabled: true }])

    await featureFlagService.fetchFromBackend(true)

    expect(sectionIds()).not.toContain('courses')
  })

  it('replaces the visitor flags with the member flags after login', async () => {
    visitorBackend([{ key: 'scenarios', enabled: true }, { key: 'class_groups', enabled: false }])
    await featureFlagService.fetchFromBackend(true)

    mockedAxios.get.mockResolvedValue({
      data: [
        { id: 'f1', key: 'scenarios', name: 'scenarios', enabled: false },
        { id: 'f2', key: 'class_groups', name: 'class_groups', enabled: true }
      ]
    } as any)
    await featureFlagService.refreshAfterLogin()

    expect(sectionIds()).toEqual(['account', 'groups'])
  })
})
