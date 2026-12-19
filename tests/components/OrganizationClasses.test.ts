/**
 * Classes (board 457; decisions 6 and 9): the organisation's classes as a
 * tree, a new class created in THIS organisation, and each menu action sent
 * the way ocf-core !885 takes it. A class that still has groups cannot be
 * deleted: the page says so instead of offering a delete that fails.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

const get = vi.fn()
vi.mock('axios', () => ({ default: { get: (...a: unknown[]) => get(...a) } }))
const store = { createEntity: vi.fn(), updateEntity: vi.fn(), deleteEntity: vi.fn(), unarchiveEntity: vi.fn(), fieldList: new Map() }
vi.mock('../../src/stores/classGroups', () => ({ useClassGroupsStore: () => store }))
const canManageGroup = vi.fn(() => false)
vi.mock('../../src/stores/userMemberships', () => ({ useUserMembershipsStore: () => ({ canManageGroup }) }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
const space = {
  organizationId: ref('org-1'),
  organization: ref({ id: 'org-1', display_name: 'Solution Exemple', retention_days: 30 }),
  canManage: ref(true),
  canTeach: ref(true),
  isOpen: ref(true),
}
vi.mock('../../src/composables/useOrganizationSpace', () => ({ useOrganizationPage: () => space }))

import OrganizationClasses from '../../src/components/Pages/OrganizationClasses.vue'

const B3 = { id: 'b3', display_name: 'Linux B3', owner_user_id: 'sarah', members: [] }
const B3A = { id: 'b3a', display_name: 'Groupe A', parent_group_id: 'b3', owner_user_id: 'sarah', members: [] }
const M2 = { id: 'm2', display_name: 'Docker M2', owner_user_id: 'hugo', archived_at: '2026-12-05T00:00:00Z', members: [] }

async function mountPage() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(OrganizationClasses, {
    global: {
      plugins: [i18n],
      stubs: {
        ClassTree: { name: 'ClassTree', props: ['groups', 'canManage'], template: '<div class="tree-stub" />' },
        EntityModal: { name: 'EntityModal', props: ['visible', 'fixedValues'], template: '<div />' },
        ClassArchiveDialog: { name: 'ClassArchiveDialog', props: ['visible', 'group', 'groupCount'], template: '<div />' },
        ChooseLearnersDialog: { name: 'ChooseLearnersDialog', props: ['visible', 'group', 'classGroup'], template: '<div />' },
      },
    },
    attachTo: document.body,
  })
  await flushPromises()
  return w
}
const act = async (w: Awaited<ReturnType<typeof mountPage>>, action: string, group: unknown) => {
  w.getComponent({ name: 'ClassTree' }).vm.$emit('act', action, group)
  await flushPromises()
}
const inDialog = (selector: string) => document.body.querySelector(selector) as HTMLElement

describe('the Classes page of an organisation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    document.body.innerHTML = ''
    space.canManage.value = true
    get.mockImplementation(async (url: string) => ({ data: url.endsWith('/groups') ? [B3, B3A, M2] : [] }))
    for (const fn of [store.createEntity, store.updateEntity, store.deleteEntity, store.unarchiveEntity]) fn.mockResolvedValue({})
  })

  it('creates a new class in this organisation, never as a group', async () => {
    const w = await mountPage()
    await w.get('[data-testid="classes-new"]').trigger('click')
    const modal = w.getComponent({ name: 'EntityModal' })

    expect(modal.props('visible')).toBe(true)
    expect(modal.props('fixedValues')).toEqual({ organization_id: 'org-1', parent_group_id: '' })
    modal.vm.$emit('submit', { display_name: 'Réseaux B1', organization_id: 'org-1', parent_group_id: '' })
    await flushPromises()
    expect(store.createEntity).toHaveBeenCalledWith('/class-groups', expect.objectContaining({ display_name: 'Réseaux B1', organization_id: 'org-1' }))
    expect(get).toHaveBeenCalledTimes(4)
  })

  it('adds a group to a class under the name typed', async () => {
    const w = await mountPage()
    await act(w, 'add-group', B3)
    const name = inDialog('[data-testid="group-name"]') as HTMLInputElement
    name.value = 'Groupe C'
    name.dispatchEvent(new Event('input'))
    await flushPromises()
    inDialog('[data-testid="group-name-save"]').click()
    await flushPromises()

    expect(store.createEntity).toHaveBeenCalledWith('/class-groups', { display_name: 'Groupe C', organization_id: 'org-1', parent_group_id: 'b3' })
    w.unmount()
  })

  it('renames a group', async () => {
    const w = await mountPage()
    await act(w, 'rename', B3A)
    expect((inDialog('[data-testid="group-name"]') as HTMLInputElement).value).toBe('Groupe A')
    const name = inDialog('[data-testid="group-name"]') as HTMLInputElement
    name.value = 'TP du lundi'
    name.dispatchEvent(new Event('input'))
    await flushPromises()
    inDialog('[data-testid="group-name-save"]').click()
    await flushPromises()

    expect(store.updateEntity).toHaveBeenCalledWith('/class-groups', 'b3a', { display_name: 'TP du lundi' })
    w.unmount()
  })

  it('says a class with groups cannot be deleted, and deletes nothing', async () => {
    const w = await mountPage()
    await act(w, 'delete-class', B3)

    expect(inDialog('[role="alertdialog"]').textContent).toContain('Linux B3 a encore 1 groupe')
    expect(inDialog('[data-testid="delete-confirm"]')).toBeNull()
    expect(store.deleteEntity).not.toHaveBeenCalled()
    w.unmount()
  })

  it('deletes a class without groups once confirmed', async () => {
    const w = await mountPage()
    await act(w, 'delete-class', M2)
    inDialog('[data-testid="delete-confirm"]').click()
    await flushPromises()

    expect(store.deleteEntity).toHaveBeenCalledWith('/class-groups', 'm2')
    w.unmount()
  })

  it('archives a class with the class archive dialog, saying its groups go with it', async () => {
    const w = await mountPage()
    await act(w, 'archive', B3)
    const dialog = w.getComponent({ name: 'ClassArchiveDialog' })

    expect(dialog.props('visible')).toBe(true)
    expect(dialog.props('groupCount')).toBe(1)
  })

  it('restores an archived class', async () => {
    const w = await mountPage()
    await act(w, 'restore', M2)

    expect(store.unarchiveEntity).toHaveBeenCalledWith('/class-groups', 'm2')
  })

  it('opens the learner choice on the group, with its class', async () => {
    const w = await mountPage()
    await act(w, 'choose-learners', B3A)
    const dialog = w.getComponent({ name: 'ChooseLearnersDialog' })

    expect(dialog.props('group').id).toBe('b3a')
    expect(dialog.props('classGroup').id).toBe('b3')
  })

  it("gives the learner choice the group's members as reloaded after each change", async () => {
    const w = await mountPage()
    await act(w, 'choose-learners', B3A)
    const reloaded = { ...B3A, members: [{ id: 'a1', user_id: 'ines', role: 'member' }] }
    get.mockImplementation(async (url: string) => ({ data: url.endsWith('/groups') ? [B3, reloaded, M2] : [] }))
    w.getComponent({ name: 'ChooseLearnersDialog' }).vm.$emit('changed')
    await flushPromises()

    expect(w.getComponent({ name: 'ChooseLearnersDialog' }).props('group').members).toEqual(reloaded.members)
  })

  it('lets an instructor change only the classes they run, and their groups', async () => {
    space.canManage.value = false
    canManageGroup.mockImplementation((id: string) => id === 'b3')
    const canManage = (await mountPage()).getComponent({ name: 'ClassTree' }).props('canManage')

    expect([B3, B3A, M2].map(g => canManage(g))).toEqual([true, true, false])
  })
})
