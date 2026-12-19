/**
 * Supprimer la classe / le groupe (board 455, Settings; decision 13): who may
 * delete follows ocf-core (the creator, the organisation's managers, an
 * administrator). Anyone else reads who can.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

import ClassDeleteSettings from '../../src/components/Class/ClassDeleteSettings.vue'

const CLASS = { id: 'b3', display_name: 'Linux B3' }
const GROUP = { id: 'b3a', display_name: 'Groupe A', parent_group_id: 'b3' }

function mountSection(props: object) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ClassDeleteSettings, {
    props: { groupCount: 0, className: 'Linux B3', ownerName: 'Sarah Benali', canDelete: true, ...props },
    global: { plugins: [i18n], stubs: { ClassDeleteDialog: { name: 'ClassDeleteDialog', props: ['visible', 'group', 'groupCount', 'className'], template: '<div />' } } },
  })
}

describe("a class's delete section", () => {
  it('opens the delete dialog with the class and its groups', async () => {
    const w = mountSection({ group: CLASS, groupCount: 3 })
    await w.get('[data-test="class-delete"]').trigger('click')

    const dialog = w.getComponent({ name: 'ClassDeleteDialog' })
    expect(dialog.props('visible')).toBe(true)
    expect(dialog.props('groupCount')).toBe(3)
  })

  it('tells an intervenant who did not create the class who may delete it', () => {
    const w = mountSection({ group: CLASS, canDelete: false })

    expect(w.find('[data-test="class-delete"]').exists()).toBe(false)
    expect(w.text()).toContain("Seuls Sarah Benali, qui a créé la classe, et les responsables de l'organisation peuvent la supprimer.")
  })

  it('names a group, whose learners stay in the class', () => {
    const w = mountSection({ group: GROUP })

    expect(w.text()).toContain('Supprimer le groupe')
    expect(w.text()).toContain('Ses apprenants restent dans la classe Linux B3.')
  })
})
