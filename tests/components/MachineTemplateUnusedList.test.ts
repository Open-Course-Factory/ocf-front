/**
 * The managers' view of the templates no lab runs on: the oldest use first,
 * so a manager clears what nobody has run for months.
 */
import { openMenus } from '../helpers/openMenus'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const unused = [
  { id: 'u1', name: 'lab-dns', title: 'DNS lab machine', lab_owned: true, can_manage: true, used_by_labs: 0, last_used_at: '2026-11-29T12:00:00Z',
    compatible_instance_types: [{ instance_type: 'debian-12' }] },
  { id: 'u2', name: 'old-web', title: 'Old web server', lab_owned: false, can_manage: true, used_by_labs: 0, last_used_at: '2026-05-01T12:00:00Z',
    compatible_instance_types: [{ instance_type: 'debian-12' }] },
  { id: 'u3', name: 'never-run', title: 'Never run', lab_owned: true, can_manage: false, used_by_labs: 0, last_used_at: null,
    compatible_instance_types: [{ instance_type: 'alpine-3' }] }
]

const { mockGet, mockPost } = vi.hoisted(() => ({ mockGet: vi.fn(), mockPost: vi.fn() }))
vi.mock('axios', () => ({
  default: {
    get: mockGet,
    post: mockPost,
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => computed(() => true) })
}))

import MachineTemplateUnusedList from '../../src/components/MachineTemplates/MachineTemplateUnusedList.vue'

async function mountList() {
  const wrapper = mount(MachineTemplateUnusedList, {
    props: { distributions: [{ name: 'debian-12', description: 'Debian 12 Bookworm' }] },
    global: { plugins: [createTestI18n()], stubs: { ...openMenus, RouterLink: true, MachineTemplateDeleteDialog: true } }
  })
  await flushPromises()
  return wrapper
}

describe('MachineTemplateUnusedList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGet.mockResolvedValue({ data: { data: unused, totalPages: 1 } })
  })

  it('lists the templates no lab runs on, the longest unused first', async () => {
    const wrapper = await mountList()

    expect(mockGet.mock.calls[0][0]).toContain('unused=true')
    const rows = wrapper.findAll('.labinux-list-row')
    expect(rows.map(r => r.find('strong').text())).toEqual(['Never run', 'Old web server', 'DNS lab machine'])
    expect(rows[0].text()).toContain('never')
    expect(rows[1].text()).toContain('Debian 12 Bookworm')
  })
  it('offers the library move and the delete only on what the user manages', async () => {
    const wrapper = await mountList()

    expect(wrapper.find('[data-testid="template-promote-lab-dns"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="template-promote-old-web"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="template-unused-delete-old-web"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="template-promote-never-run"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="template-unused-delete-never-run"]').exists()).toBe(false)
  })

  it('moves a lab\'s own machine into the library, where it leaves this list', async () => {
    mockPost.mockResolvedValueOnce({ status: 204 })
    const wrapper = await mountList()

    await wrapper.get('[data-testid="template-promote-lab-dns"]').trigger('click')
    await flushPromises()

    expect(mockPost).toHaveBeenCalledWith('/machine-templates/u1/promote')
    expect(wrapper.text()).not.toContain('DNS lab machine')
  })

  it('says a frozen copy cannot join the library, and keeps it listed', async () => {
    mockPost.mockRejectedValueOnce({ response: { status: 409 } })
    const wrapper = await mountList()

    await wrapper.get('[data-testid="template-promote-lab-dns"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('frozen copy')
    expect(wrapper.text()).toContain('DNS lab machine')
  })
})
