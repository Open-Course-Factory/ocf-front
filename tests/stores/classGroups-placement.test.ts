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
import i18n from '../../src/i18n'

describe('the class form', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it.each(['organization_id', 'parent_group_id'])('sets %s at creation and never edits it', field => {
    const config = useClassGroupsStore().fieldList.get(field)

    expect(config?.toBeSet).toBe(true)
    expect(config?.toBeEdited).toBe(false)
  })
})

// #455 decision 7: "Nouvelle classe" asks for the name, the places and the
// groups; the description and the dates are set in the class settings.
describe('the new class form', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it.each(['description', 'expires_at'])('leaves %s to the class settings', field => {
    const config = useClassGroupsStore().fieldList.get(field)

    expect(config?.toBeSet).toBe(false)
    expect(config?.toBeEdited).toBe(true)
  })

  it('says that intervenants take a place too, and where the dates are set', () => {
    i18n.global.locale.value = 'fr'
    const fields = useClassGroupsStore().fieldList

    expect(fields.get('max_members')?.hint).toBe('Chaque apprenant occupe une place, et chaque intervenant aussi.')
    expect(fields.get('subgroup_names')?.label).toBe('Groupes, un nom par ligne (facultatif)')
    expect(fields.get('subgroup_names')?.hint).toBe('Vous réglerez les dates et la description dans les réglages de la classe.')
  })
})
