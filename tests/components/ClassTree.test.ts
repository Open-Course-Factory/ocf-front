/**
 * The classes of an organisation as a tree (board 457, Classes; decision 9):
 * a class with groups opens them under it; each row names who runs it, its
 * dates, its learners and its state; its menu offers what the person may do,
 * as ocf-core !885 allows it.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

vi.mock('../../src/components/Common/DropdownMenu.vue', () => ({
  default: { template: '<div class="menu-stub"><slot name="trigger" :open="false" /><slot /></div>' },
}))

import ClassTree from '../../src/components/Organizations/ClassTree.vue'

const member = (user_id: string, role = 'member') => ({ id: `gm-${user_id}`, user_id, role })
const B3 = { id: 'b3', display_name: 'Linux B3', owner_user_id: 'sarah', course_days: ['2099-01-09', '2099-01-05'], members: [member('sarah', 'owner'), member('hugo', 'manager'), member('a'), member('b'), member('c')] }
const B3A = { id: 'b3a', display_name: 'Groupe A', parent_group_id: 'b3', owner_user_id: 'sarah', members: [member('sarah', 'owner'), member('a'), member('b')] }
const B3B = { id: 'b3b', display_name: 'Groupe B', parent_group_id: 'b3', owner_user_id: 'hugo', members: [member('hugo', 'owner'), member('c')] }
const M2 = { id: 'm2', display_name: 'Docker M2', owner_user_id: 'hugo', archived_at: '2026-12-05T00:00:00Z', members: [member('hugo', 'owner')] }
const NAMES: Record<string, string> = { sarah: 'Sarah Benali', hugo: 'Hugo Lefèvre' }

function mountTree(canManage: (group: { id: string }) => boolean = () => true, canDelete: (group: { id: string }) => boolean = () => true) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ClassTree, {
    props: { groups: [M2, B3B, B3, B3A] as never, nameOf: (id: string) => NAMES[id] ?? id, canManage, canDelete },
    global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } },
  })
}
const rows = (w: ReturnType<typeof mountTree>) => w.findAll('[data-testid="class-row"]')
const rowOf = (w: ReturnType<typeof mountTree>, name: string) => rows(w).find(r => r.get('a').text() === name)!

describe('the classes tree', () => {
  it('lists the classes, the running ones first, each with its groups folded', () => {
    const w = mountTree()

    expect(rows(w).map(r => r.get('a').text())).toEqual(['Linux B3', 'Docker M2'])
    expect(rowOf(w, 'Linux B3').text()).toContain('2 groupes')
    expect(rowOf(w, 'Linux B3').getComponent(RouterLinkStub).props('to')).toBe('/classes/b3')
  })

  it('names who runs a class, its dates, its learners and its state', () => {
    const row = rowOf(mountTree(), 'Linux B3')

    expect(row.text()).toContain('Sarah Benali, Hugo Lefèvre')
    expect(row.text()).toContain('du 05/01/2099 au 09/01/2099')
    expect(row.get('[data-testid="class-learners"]').text()).toBe('3')
    expect(row.text()).toContain('À venir')
  })

  it('opens a class to show its groups, and folds them back', async () => {
    const w = mountTree()
    const fold = rowOf(w, 'Linux B3').get('[data-testid="class-fold"]')

    await fold.trigger('click')
    expect(rows(w).map(r => r.get('a').text())).toEqual(['Linux B3', 'Groupe A', 'Groupe B', 'Docker M2'])
    expect(fold.attributes('aria-expanded')).toBe('true')
    expect(rowOf(w, 'Groupe A').classes()).toContain('is-group')
    expect(rowOf(w, 'Groupe A').get('[data-testid="class-learners"]').text()).toBe('2')

    await fold.trigger('click')
    expect(rows(w)).toHaveLength(2)
  })

  it('offers a class to add a group, to archive and to delete; a group to rename, choose its learners and delete', async () => {
    const w = mountTree()
    await rowOf(w, 'Linux B3').get('[data-testid="class-fold"]').trigger('click')
    const items = (name: string) => rowOf(w, name).findAll('[role="menuitem"]').map(i => i.text())

    expect(items('Linux B3')).toEqual(['Ajouter un groupe', 'Archiver la classe', 'Supprimer la classe'])
    expect(items('Groupe A')).toEqual(['Renommer le groupe', 'Choisir les apprenants', 'Supprimer le groupe'])
    expect(items('Docker M2')).toEqual(['Restaurer la classe', 'Supprimer la classe'])
  })

  // ocf-core lets only the creator and the organisation's managers delete (#455 decision 13).
  it('leaves the delete out for someone who runs the class without being allowed to delete it', async () => {
    const w = mountTree(() => true, group => group.id !== 'b3')
    const items = (name: string) => rowOf(w, name).findAll('[role="menuitem"]').map(i => i.text())

    expect(items('Linux B3')).toEqual(['Ajouter un groupe', 'Archiver la classe'])
    expect(items('Docker M2')).toEqual(['Restaurer la classe', 'Supprimer la classe'])
  })

  it('says what the person picked', async () => {
    const w = mountTree()
    await rowOf(w, 'Linux B3').findAll('[role="menuitem"]')[0].trigger('click')

    expect(w.emitted('act')?.[0]).toEqual(['add-group', expect.objectContaining({ id: 'b3' })])
  })

  it('offers no menu on a class the person does not run', () => {
    const w = mountTree(group => group.id === 'm2')

    expect(rowOf(w, 'Linux B3').find('[role="menuitem"]').exists()).toBe(false)
    expect(rowOf(w, 'Docker M2').find('[role="menuitem"]').exists()).toBe(true)
  })
})
