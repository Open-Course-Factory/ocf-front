/**
 * challenges store — the publish date an admin picks: a day and its hour, as
 * a challenge comes out at a set day and hour.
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
import { useScenariosStore } from '../../src/stores/scenarios'

describe('challenges store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('picks the publish date with its time, which the generic form sends as RFC3339', () => {
    expect(useChallengesStore().fieldList.get('publish_at')?.type).toBe('datetime')
  })

  it('offers the challenge labs in both level fields, and keeps the labs challenges already play', () => {
    const store = useChallengesStore()
    useScenariosStore().entities.push(
      { id: 'sc-1', title: 'Les journaux', kind: 'challenge' },
      { id: 'sc-2', title: 'Un cours', kind: 'course' },
      { id: 'sc-3', title: 'Ancien défi', kind: 'course' }
    )
    store.entities.push({ id: 'c-1', number: 1, scenario_id: 'sc-3' })
    const offered = [{ value: 'sc-1', text: 'Les journaux' }, { value: 'sc-3', text: 'Ancien défi' }]
    expect(store.fieldList.get('scenario_id')).toMatchObject({ type: 'select', options: offered })
    expect(store.fieldList.get('expert_scenario_id')).toMatchObject({ type: 'select', options: offered })
    expect(store.fieldList.get('expert_scenario_id')?.required).toBeFalsy()
    expect(store.fieldList.get('expert_estimated_minutes')?.type).toBe('number')
  })

  // ocf-core reads only the nil id as "no expert level": it ignores "" and null in an edit.
  it('sends the nil id when no expert lab is picked, so the challenge keeps one level', async () => {
    const store = useChallengesStore()
    const NIL = '00000000-0000-0000-0000-000000000000'
    expect(await store.executeBeforeCreateHook({ scenario_id: 'a', expert_scenario_id: '' })).toEqual({ scenario_id: 'a', expert_scenario_id: NIL })
    expect(await store.executeBeforeUpdateHook({ expert_scenario_id: null })).toEqual({ expert_scenario_id: NIL })
    expect(await store.executeBeforeUpdateHook({ expert_scenario_id: 'b' })).toEqual({ expert_scenario_id: 'b' })
    expect(await store.executeBeforeUpdateHook({ title_fr: 'Nouveau' })).toEqual({ title_fr: 'Nouveau' })
  })
})
