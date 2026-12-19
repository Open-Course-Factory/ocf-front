/**
 * Réglages of a class (board 455, Settings, Archived, Group; decisions 9, 14,
 * 15): one section per subject, as the organisation's Réglages. A class has
 * its dates, its groups and its archive; a group only its name, its learners
 * and its deletion. An archived class says so at the top and stays editable.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

const context = {
  group: ref<Record<string, unknown> | null>(null),
  subgroups: ref<unknown[]>([]),
  ownerUser: ref({ display_name: 'Sarah Benali' }),
  organization: ref({ id: 'org-1', display_name: 'Solution Exemple', retention_days: 30 }),
  memberCount: ref(50),
  canDeleteClass: ref(true),
  reload: vi.fn(),
}
vi.mock('../../src/composables/useClassContext', () => ({ useClassContext: () => context }))
vi.mock('../../src/stores/teacherGroups', () => ({ useTeacherGroupsStore: () => ({ learnerCountOf: () => 48 }) }))
vi.mock('vue-router', async original => ({ ...(await original<typeof import('vue-router')>()), useRouter: () => ({ push: vi.fn() }) }))

import ClassSettingsPage from '../../src/components/Class/ClassSettingsPage.vue'

const CLASS = { id: 'b3', display_name: 'Linux B3', organization_id: 'org-1' }
const sections = ['ClassIdentitySettings', 'ClassDatesSettings', 'ClassArchiveSettings', 'GroupLearnersSettings', 'ClassDeleteSettings']

function mountPage() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ClassSettingsPage, {
    global: {
      plugins: [i18n],
      stubs: { ...Object.fromEntries(sections.map(name => [name, { name, template: '<div />', props: ['group', 'groupCount'] }])), RouterLink: { props: ['to'], template: '<a><slot /></a>' } },
    },
  })
}
const shown = (w: ReturnType<typeof mountPage>) => sections.filter(name => w.findComponent({ name }).exists())

describe("a class's settings page", () => {
  beforeEach(() => {
    context.subgroups.value = [{ id: 'b3a', display_name: 'Groupe A' }, { id: 'b3b', display_name: 'Groupe B' }, { id: 'b3c', display_name: 'Groupe C' }]
  })

  it('shows a class its dates, its groups and its archive', () => {
    context.group.value = CLASS
    const w = mountPage()

    expect(shown(w)).toEqual(['ClassIdentitySettings', 'ClassDatesSettings', 'ClassArchiveSettings', 'ClassDeleteSettings'])
    expect(w.text()).toContain("Linux B3 a 3 groupes : Groupe A, Groupe B et Groupe C. Vous ajoutez, renommez ou supprimez un groupe depuis la page Classes de l'organisation.")
    expect(w.findComponent({ name: 'ClassArchiveSettings' }).props('groupCount')).toBe(3)
  })

  it('shows a group only its name, its learners and its deletion', () => {
    context.group.value = { id: 'b3a', display_name: 'Groupe A', parent_group_id: 'b3', parent_group: CLASS }
    context.subgroups.value = []
    const w = mountPage()

    expect(shown(w)).toEqual(['ClassIdentitySettings', 'GroupLearnersSettings', 'ClassDeleteSettings'])
    expect(w.text()).not.toContain('page Classes')
  })

  it('says at the top when Labinux archived the class, with its groups', () => {
    context.group.value = { ...CLASS, archived_at: '2027-01-10T08:00:00Z' }
    const w = mountPage()

    expect(w.get('[role="status"]').text()).toBe('Labinux a archivé cette classe le 10/01/2027, avec ses groupes. Sa liste et son bilan restent consultables.')
  })
})
