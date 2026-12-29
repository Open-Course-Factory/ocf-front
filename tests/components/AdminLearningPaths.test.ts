/**
 * Administrators pick a learning path's labs by title and set their order.
 * An edit that leaves the labs alone does not send them: ocf-core reads a
 * path without the labs that no longer resolve, and sending that list back
 * would drop them for good.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, onMounted, ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createTestI18n } from '../helpers/entityModalHelper'

const get = vi.hoisted(() => vi.fn())
vi.mock('axios', () => ({
  default: { get, defaults: { baseURL: '', headers: { common: {} } }, interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))

import LearningPaths from '../../src/components/Pages/Admin/LearningPaths.vue'

const PATH = { id: 'p1', title: 'Débuter sous Linux', description: '', is_public: true, shared_in_org: false, locked_order: true, scenario_ids: ['a', 'b'] }
const onModify = vi.fn()

// The list opens its form on the path being edited, as Entity.vue does.
const EntityStub = defineComponent({
  setup: (_, { slots }) => {
    const showModal = ref(false)
    onMounted(() => { showModal.value = true })
    return () => h('div', slots.modal?.({ showModal: showModal.value, entityToEdit: PATH, onSubmit: vi.fn(), onModify, onClose: vi.fn() }))
  }
})

async function openEditForm() {
  const wrapper = mount(LearningPaths, {
    global: { plugins: [createTestI18n()], stubs: { Entity: EntityStub, teleport: true } }
  })
  await flushPromises()
  return wrapper
}

describe('Admin learning paths page', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    onModify.mockReset()
    get.mockReset().mockResolvedValue({ data: [{ id: 'a', title: 'Files' }, { id: 'b', title: 'Permissions' }, { id: 'c', title: 'Processes' }] })
  })

  it('shows the path\'s labs by title, in order, and sends the order the administrator sets', async () => {
    const wrapper = await openEditForm()
    expect(wrapper.findAll('[data-testid="path-lab"]').map(lab => lab.text())).toEqual(['1Files', '2Permissions'])

    await wrapper.findAll('[data-testid="path-lab-up"]')[1].trigger('click')
    await wrapper.get('[data-testid="entity-modal-save"]').trigger('click')
    expect(onModify.mock.calls[0][0].scenario_ids).toEqual(['b', 'a'])
  })

  it('leaves the labs out of an edit that does not change them', async () => {
    const wrapper = await openEditForm()
    await wrapper.get('[data-testid="entity-modal-save"]').trigger('click')
    expect(onModify.mock.calls[0][0]).not.toHaveProperty('scenario_ids')
    expect(onModify.mock.calls[0][0].title).toBe('Débuter sous Linux')
  })
  it('leaves out sharing with an organization\'s trainers on a path that has no organization', async () => {
    const wrapper = await openEditForm()
    expect(wrapper.find('input#shared_in_org').exists()).toBe(false)
    expect(wrapper.find('input#locked_order').exists()).toBe(true)
  })
  it('offers the labs ocf-core lets a platform path hold, the list its save checks', async () => {
    await openEditForm()
    expect(get).toHaveBeenCalledWith('/learning-path-labs')
  })
})
