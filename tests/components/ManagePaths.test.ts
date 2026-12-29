/**
 * A trainer's learning paths: the paths of the organization they work in,
 * which they create, edit, duplicate and delete. They edit and delete their
 * own, or any as a manager of the organization; another trainer's shared
 * path they can only duplicate.
 */
import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createTestI18n } from '../helpers/entityModalHelper'

const { api, showConfirm, showError } = vi.hoisted(() => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(() => Promise.resolve({ data: {} })),
    defaults: { baseURL: '', headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  },
  showConfirm: vi.fn(),
  showError: vi.fn()
}))
vi.mock('axios', () => ({ default: api }))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showConfirm, showError, showSuccess: vi.fn() })
}))
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ currentOrganization: { id: 'org-1', name: 'Org one' } })
}))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ userId: 'me' }) }))
vi.mock('../../src/services/domain/scenario/teacherService', () => ({
  teacherService: { listPathLabs: vi.fn(async () => [{ id: 'a', title: 'Files' }, { id: 'b', title: 'Permissions' }]) }
}))

import ManagePaths from '../../src/components/Pages/ManagePaths.vue'

const path = (id: string, title: string, extra: Record<string, unknown> = {}) =>
  ({ id, title, description: '', organization_id: 'org-1', created_by_id: 'me', is_public: false, shared_in_org: false, locked_order: true, scenario_ids: ['a', 'b'], permissions: { update: true, delete: true }, ...extra })
const PATHS = [
  path('p1', 'Mine'),
  path('p2', 'Shared by a colleague', { created_by_id: 'colleague', shared_in_org: true, permissions: { update: false, delete: false } }),
  path('p3', 'Public one', { organization_id: undefined, is_public: true }),
  path('p4', 'Another organization', { organization_id: 'org-2' })
]

function mountPage() {
  return mount(ManagePaths, {
    global: { plugins: [createTestI18n()], stubs: { ...openMenus, teleport: true, 'router-link': { props: ['to'], template: '<a><slot /></a>' } } }
  })
}
const rowOf = (wrapper: ReturnType<typeof mountPage>, title: string) =>
  wrapper.findAll('[data-testid="managed-path"]').find(row => row.text().includes(title))!

describe('ManagePaths', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    api.get.mockResolvedValue({ data: { data: PATHS, totalPages: 1 } })
    api.post.mockImplementation((url: string, body: any) => Promise.resolve({ data: url === '/users/batch'
      ? [{ id: 'colleague', email: 'colleague@example.com', display_name: 'Alex Martin' }]
      : { id: 'p9', created_by_id: 'me', ...body } }))
  })

  it('lists the paths of the organization only, and offers to edit and delete those ocf-core lets the trainer change', async () => {
    const wrapper = mountPage()
    await flushPromises()

    const titles = wrapper.findAll('[data-testid="managed-path"]').map(row => row.find('strong').text())
    expect(titles).toEqual(['Mine', 'Shared by a colleague'])
    expect(rowOf(wrapper, 'Mine').find('[data-testid="managed-path-edit"]').exists()).toBe(true)
    expect(rowOf(wrapper, 'Mine').find('[data-testid="managed-path-delete"]').exists()).toBe(true)
    expect(rowOf(wrapper, 'Shared by a colleague').find('[data-testid="managed-path-edit"]').exists()).toBe(false)
    expect(rowOf(wrapper, 'Shared by a colleague').find('[data-testid="managed-path-delete"]').exists()).toBe(false)
    expect(rowOf(wrapper, 'Shared by a colleague').find('[data-testid="managed-path-duplicate"]').exists()).toBe(true)
  })
  it('creates a path in the organization, never a public one', async () => {
    api.post.mockImplementation((_url: string, body: any) => Promise.resolve({ data: { id: 'p9', ...body } }))
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.get('[data-testid="managed-path-new"]').trigger('click')
    await flushPromises()
    await wrapper.get('input#title').setValue('A new path')
    await wrapper.get('[data-testid="path-lab-search"]').setValue('Permissions')
    await wrapper.get('[data-testid="path-lab-search"]').trigger('keydown', { key: 'Enter' })
    await wrapper.get('[data-testid="entity-modal-save"]').trigger('click')
    await flushPromises()

    expect(api.post).toHaveBeenCalledWith('/learning-paths', expect.objectContaining({
      title: 'A new path', scenario_ids: ['b'], organization_id: 'org-1', is_public: false
    }))
  })

  it('duplicates a colleague\'s path into a new path form, saved only on Add', async () => {
    api.post.mockImplementation((_url: string, body: any) => Promise.resolve({ data: { id: 'p9', created_by_id: 'me', ...body } }))
    const wrapper = mountPage()
    await flushPromises()

    await rowOf(wrapper, 'Shared by a colleague').get('[data-testid="managed-path-duplicate"]').trigger('click')
    await flushPromises()

    expect(api.post).not.toHaveBeenCalledWith('/learning-paths', expect.anything())
    expect(wrapper.get('.base-modal-title').text()).toBe('New learning path')
    expect((wrapper.get('input#title').element as HTMLInputElement).value).toBe('Shared by a colleague (copy)')
    expect(wrapper.findAll('[data-testid="path-lab"]')).toHaveLength(2)

    await wrapper.get('[data-testid="entity-modal-save"]').trigger('click')
    await flushPromises()
    expect(api.post).toHaveBeenCalledWith('/learning-paths', expect.objectContaining({
      title: 'Shared by a colleague (copy)', scenario_ids: ['a', 'b'], locked_order: true, shared_in_org: false, organization_id: 'org-1'
    }))
  })

  it('leaves nothing behind when the trainer cancels a duplicate', async () => {
    const wrapper = mountPage()
    await flushPromises()

    await rowOf(wrapper, 'Shared by a colleague').get('[data-testid="managed-path-duplicate"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-testid="entity-modal-cancel"]').trigger('click')
    await flushPromises()

    expect(api.post).not.toHaveBeenCalledWith('/learning-paths', expect.anything())
    expect(wrapper.findAll('[data-testid="managed-path"]')).toHaveLength(2)
  })

  it('deletes a path once the trainer confirms', async () => {
    showConfirm.mockResolvedValue(true)
    const wrapper = mountPage()
    await flushPromises()

    await rowOf(wrapper, 'Mine').get('[data-testid="managed-path-delete"]').trigger('click')
    await flushPromises()

    expect(api.delete).toHaveBeenCalledWith('/learning-paths/p1')
    expect(wrapper.text()).not.toContain('Mine')
  })
  it('says which part of the form to change when ocf-core refuses a lab on the path', async () => {
    api.patch.mockRejectedValue({ response: { status: 400, data: { error: { code: 'ENT004', message: 'Validation failed', details: { field: 'scenario_ids', scenario_id: 'b', scenario_title: 'Permissions', reason: 'scenario_ids: the lab b is not one you may put on this path' } } } } })
    const wrapper = mountPage()
    await flushPromises()

    await rowOf(wrapper, 'Mine').get('[data-testid="managed-path-edit"]').trigger('click')
    await flushPromises()
    await wrapper.findAll('[data-testid="path-lab-up"]')[1].trigger('click')
    await wrapper.get('[data-testid="entity-modal-save"]').trigger('click')
    await flushPromises()

    expect(showError).toHaveBeenCalledWith('You can no longer put the lab "Permissions" on this learning path. Remove it, then save.')
  })
  it('words the edit form for a path being edited', async () => {
    const wrapper = mountPage()
    await flushPromises()
    expect(rowOf(wrapper, 'Mine').text()).toContain('2 labs · set order')

    await rowOf(wrapper, 'Mine').get('[data-testid="managed-path-edit"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('.base-modal-title, h2, h3').text()).toBe('Edit the learning path "Mine"')
    expect(wrapper.get('[data-testid="entity-modal-save"]').text()).toBe('Save')
    expect(wrapper.text()).toContain('A learner opens a lab once they have finished the one before, passed or not.')
  })
  it('names the author of a colleague\'s path, and offers to duplicate it where the trainer would edit their own', async () => {
    const wrapper = mountPage()
    await flushPromises()

    const colleague = rowOf(wrapper, 'Shared by a colleague')
    expect(colleague.text()).toContain('by Alex Martin')
    expect(colleague.get('.labinux-list-row-actions [data-testid="managed-path-copy"]').text()).toBe('Duplicate')
    expect(api.post).toHaveBeenCalledWith('/users/batch', { user_ids: ['colleague'] })
    expect(rowOf(wrapper, 'Mine').text()).not.toContain('by ')
  })

  it('invites a trainer with no path to create the first one, straight into the form', async () => {
    api.get.mockResolvedValue({ data: { data: [], totalPages: 1 } })
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('.empty-state-page').text()).toContain('Create your first learning path')
    await wrapper.get('.empty-state-page button').trigger('click')
    await flushPromises()
    expect(wrapper.get('.base-modal-title').text()).toBe('New learning path')
  })
  it('reads the list again after an edit, which ocf-core answers without a body', async () => {
    api.patch.mockResolvedValue({ data: '' })
    const wrapper = mountPage()
    await flushPromises()

    await rowOf(wrapper, 'Mine').get('[data-testid="managed-path-edit"]').trigger('click')
    await flushPromises()
    api.get.mockResolvedValue({ data: { data: [path('p1', 'Mine, renamed'), PATHS[1]], totalPages: 1 } })
    await wrapper.get('input#title').setValue('Mine, renamed')
    await wrapper.get('[data-testid="entity-modal-save"]').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('[data-testid="managed-path"]').map(row => row.find('strong').text())).toEqual(['Mine, renamed', 'Shared by a colleague'])
  })
  it('follows ocf-core\'s answer on each path, not who wrote it', async () => {
    api.get.mockResolvedValue({ data: { data: [
      path('p5', 'Theirs, as manager', { created_by_id: 'colleague', permissions: { update: true, delete: true } }),
      path('p6', 'Mine, read only', { permissions: { update: false, delete: false } })
    ], totalPages: 1 } })
    const wrapper = mountPage()
    await flushPromises()

    expect(rowOf(wrapper, 'Theirs, as manager').find('[data-testid="managed-path-edit"]').exists()).toBe(true)
    expect(rowOf(wrapper, 'Mine, read only').find('[data-testid="managed-path-edit"]').exists()).toBe(false)
    expect(rowOf(wrapper, 'Mine, read only').find('[data-testid="managed-path-delete"]').exists()).toBe(false)
  })
  it('asks to confirm a deletion without speaking of followers, which an organization\'s path has none of', async () => {
    showConfirm.mockResolvedValue(false)
    const wrapper = mountPage()
    await flushPromises()

    await rowOf(wrapper, 'Mine').get('[data-testid="managed-path-delete"]').trigger('click')
    expect(showConfirm).toHaveBeenCalledWith('Delete the learning path "Mine"?')
  })
  it('names no lab when ocf-core does not let the trainer see the one it refuses', async () => {
    api.patch.mockRejectedValue({ response: { status: 400, data: { error: { code: 'ENT004', details: { field: 'scenario_ids', scenario_id: 'x', reason: 'refused' } } } } })
    const wrapper = mountPage()
    await flushPromises()

    await rowOf(wrapper, 'Mine').get('[data-testid="managed-path-edit"]').trigger('click')
    await flushPromises()
    await wrapper.findAll('[data-testid="path-lab-up"]')[1].trigger('click')
    await wrapper.get('[data-testid="entity-modal-save"]').trigger('click')
    await flushPromises()

    expect(showError).toHaveBeenCalledWith('You can no longer put one of the labs in the list on this learning path. Remove it, then save.')
  })

  it('names the classes that run a path, and why a path in use cannot be deleted', async () => {
    api.get.mockResolvedValue({ data: { data: [path('p1', 'Mine', { classes: [{ id: 'g1', name: 'B3 Dev' }, { id: 'g2', name: 'M2 Cyber' }] })], totalPages: 1 } })
    api.delete.mockRejectedValue({ response: { status: 409, data: { error_code: 409, error_message: 'in use', error: { code: 'ENT012', message: 'in use', details: { reason: 'path_in_use', classes: ['B3 Dev', 'M2 Cyber'], archived_count: 1 } } } } })
    showConfirm.mockResolvedValue(true)
    const wrapper = mountPage()
    await flushPromises()

    expect(rowOf(wrapper, 'Mine').text()).toContain('in 2 classes: B3 Dev, M2 Cyber')
    await rowOf(wrapper, 'Mine').get('[data-testid="managed-path-delete"]').trigger('click')
    await flushPromises()
    expect(showError).toHaveBeenCalledWith('This learning path is still in 2 classes, 1 of them archived: B3 Dev, M2 Cyber. Take it off them first.')
  })
  it('warns, before saving a path classes use, which classes the edit reaches', async () => {
    api.get.mockResolvedValue({ data: { data: [path('p1', 'Mine', { classes: [{ id: 'g1', name: 'BTS SIO 1' }, { id: 'g2', name: 'Licence pro ASUR' }] })], totalPages: 1 } })
    const wrapper = mountPage()
    await flushPromises()

    await rowOf(wrapper, 'Mine').get('[data-testid="managed-path-edit"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-testid="path-form-classes"]').text()).toBe('2 classes use this learning path: BTS SIO 1, Licence pro ASUR. Your changes apply from their next launches.')
  })
  it('keeps every other path in the list when an edit answers without a body', async () => {
    api.get.mockResolvedValue({ data: { data: [path('p0', 'A first one'), path('p1', 'Mine')], totalPages: 1 } })
    api.patch.mockResolvedValue({ data: '' })
    const wrapper = mountPage()
    await flushPromises()

    api.get.mockReturnValue(new Promise(() => {}))
    await rowOf(wrapper, 'Mine').get('[data-testid="managed-path-edit"]').trigger('click')
    await flushPromises()
    await wrapper.get('input#title').setValue('Mine, renamed')
    await wrapper.get('[data-testid="entity-modal-save"]').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('[data-testid="managed-path"]').map(row => row.find('strong').text())).toEqual(['A first one', 'Mine'])
  })
})
