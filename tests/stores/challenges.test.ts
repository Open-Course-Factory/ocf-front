/**
 * challenges store — the publish date an admin picks: a day and its hour, as
 * challenges go out on Monday morning.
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
      response: { use: vi.fn(), eject: vi.fn() }
    }
  }
}))

vi.mock('element-plus', () => ({
  ElNotification: vi.fn()
}))

import { useChallengesStore } from '../../src/stores/challenges'

describe('challenges store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('picks the publish date with its time, which the generic form sends as RFC3339', () => {
    expect(useChallengesStore().fieldList.get('publish_at')?.type).toBe('datetime')
  })

  it('picks the expert lab among the labs, as the discovery one', () => {
    const store = useChallengesStore()
    expect(store.fieldList.get('expert_scenario_id')?.type).toBe('multi-select')
    expect(store.fieldList.get('expert_scenario_id')?.required).toBeFalsy()
    expect(store.parentEntitiesStores.get('expert_scenario_id')).toBe(store.parentEntitiesStores.get('scenario_id'))
    expect(store.fieldList.get('expert_estimated_minutes')?.type).toBe('number')
  })

  it('creates a one-level challenge when no expert lab is picked', async () => {
    const sent = await useChallengesStore().executeBeforeCreateHook({ scenario_id: 'a', expert_scenario_id: '' })
    expect(sent).toEqual({ scenario_id: 'a' })
  })
})
