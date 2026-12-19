/**
 * La classe / Le groupe (board 455, Settings and Group; decisions 9, 11, 15
 * and 16): the name, the description and, for a class, the number of places,
 * saved together. The places count learners and intervenants, as ocf-core
 * does. What nobody acts on becomes sentences; a group has no places of its own.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const updateEntity = vi.fn()
vi.mock('../../src/stores/classGroups', () => ({ useClassGroupsStore: () => ({ updateEntity: (...a: unknown[]) => updateEntity(...a) }) }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

import ClassIdentitySettings from '../../src/components/Class/ClassIdentitySettings.vue'

const CLASS = { id: 'b3', display_name: 'Linux B3', description: 'Administration Linux', max_members: 60, created_at: '2026-11-12T09:00:00Z', organization_id: 'org-1' }
const GROUP = { id: 'b3a', display_name: 'Groupe A', description: 'TP du lundi', max_members: 50, parent_group_id: 'b3',
  parent_group: { ...CLASS, course_days: ['2027-01-09', '2027-01-05', '2027-01-07'] } }

function mountSection(group: object, extra: object = {}) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ClassIdentitySettings, {
    props: { group: group as never, ownerName: 'Sarah Benali', organizationName: 'Solution Exemple', memberCount: 50, learnerCount: 48, ...extra },
    global: { plugins: [i18n] },
  })
}

describe("a class's identity settings", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateEntity.mockResolvedValue({})
  })

  it('says who takes the places, and who created the class in which organisation', () => {
    const text = mountSection(CLASS).text()

    expect(text).toContain('50 places sont prises : 48 apprenants et 2 intervenants. Chaque intervenant occupe aussi une place.')
    expect(text).toContain("Linux B3 appartient à l'organisation Solution Exemple. Une classe ne change jamais d'organisation.")
    expect(text).toContain('Sarah Benali a créé la classe le 12/11/2026.')
  })

  it('saves the name, the description and the places together', async () => {
    const w = mountSection(CLASS)
    await w.get('[data-test="class-name"]').setValue('  Linux B3 bis ')
    await w.get('[data-test="class-seats"]').setValue('62')
    await w.get('[data-test="class-identity-save"]').trigger('click')
    await flushPromises()

    expect(updateEntity).toHaveBeenCalledWith('/class-groups', 'b3', { display_name: 'Linux B3 bis', description: 'Administration Linux', max_members: 62 })
    expect(w.emitted('updated')).toHaveLength(1)
  })

  it('gives a group no places of its own, and says it follows its class dates', async () => {
    const w = mountSection(GROUP)
    await w.get('[data-test="class-identity-save"]').trigger('click')
    await flushPromises()

    expect(w.find('[data-test="class-seats"]').exists()).toBe(false)
    expect(w.text()).toContain('Groupe A fait partie de la classe Linux B3 et suit ses dates, du 05/01/2027 au 09/01/2027.')
    expect(updateEntity).toHaveBeenCalledWith('/class-groups', 'b3a', { display_name: 'Groupe A', description: 'TP du lundi' })
  })
})
