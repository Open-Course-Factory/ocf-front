/**
 * Deleting a class or a group (#455 decision 13, #457 decision 9): one dialog
 * for the Classes page and the class settings. A class with groups is refused
 * with the reason, as ocf-core !885 refuses it. The wording claims only what
 * core does: the memberships go, the accounts stay.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const deleteEntity = vi.fn()
vi.mock('../../src/stores/classGroups', () => ({ useClassGroupsStore: () => ({ deleteEntity: (...a: unknown[]) => deleteEntity(...a) }) }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

import ClassDeleteDialog from '../../src/components/Organizations/ClassDeleteDialog.vue'

const CLASS = { id: 'b3', display_name: 'Linux B3' }
const GROUP = { id: 'b3a', display_name: 'Groupe A', parent_group_id: 'b3' }

function mountDialog(props: object) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ClassDeleteDialog, { props: { visible: true, ...props }, global: { plugins: [i18n] }, attachTo: document.body })
}
const text = () => document.body.textContent ?? ''
const confirm = () => document.body.querySelector('[data-testid="delete-confirm"]') as HTMLButtonElement | null

describe('deleting a class or a group', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    deleteEntity.mockResolvedValue({})
  })

  it('refuses a class that still has groups, and says why', () => {
    mountDialog({ group: CLASS, groupCount: 3 })

    expect(text()).toContain('Linux B3 a encore 3 groupes. Labinux ne supprime pas une classe qui a des groupes : supprimez d\'abord ses groupes.')
    expect(confirm()).toBeNull()
  })

  it('deletes a class without groups, saying its members keep their account', async () => {
    const w = mountDialog({ group: CLASS, groupCount: 0 })
    expect(text()).toContain('Labinux retire tous ses membres et supprime la classe pour de bon. Ils gardent leur compte.')
    confirm()!.click()
    await flushPromises()

    expect(deleteEntity).toHaveBeenCalledWith('/class-groups', 'b3')
    expect(w.emitted('deleted')).toHaveLength(1)
  })

  it('says the learners of a group stay in its class', () => {
    mountDialog({ group: GROUP, groupCount: 0, className: 'Linux B3' })

    expect(text()).toContain('Ses apprenants restent dans la classe Linux B3.')
    expect(text()).not.toContain('labs')
  })
})
