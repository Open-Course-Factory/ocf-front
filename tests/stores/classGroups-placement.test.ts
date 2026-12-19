/**
 * A class never changes organisation, and a group never leaves its class
 * (ocf-core !885): the class form asks for both when it creates, never when
 * it edits.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

import { useClassGroupsStore } from '../../src/stores/classGroups'

describe('the class form', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it.each(['organization_id', 'parent_group_id'])('sets %s at creation and never edits it', field => {
    const config = useClassGroupsStore().fieldList.get(field)

    expect(config?.toBeSet).toBe(true)
    expect(config?.toBeEdited).toBe(false)
  })
})
