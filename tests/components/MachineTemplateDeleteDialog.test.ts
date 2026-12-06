/**
 * Deleting a lab's own template no lab runs on is its organization's
 * managers' call: ocf-core refuses the others with 403, and the dialog says why.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { computed } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const { mockDelete } = vi.hoisted(() => ({ mockDelete: vi.fn() }))
vi.mock('axios', () => ({
  default: {
    delete: mockDelete,
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('element-plus', () => ({ ElNotification: vi.fn() }))
vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ createReactiveFlag: () => computed(() => true) })
}))

import MachineTemplateDeleteDialog from '../../src/components/MachineTemplates/MachineTemplateDeleteDialog.vue'

function mountDialog(labOwned: boolean) {
  return mount(MachineTemplateDeleteDialog, {
    props: { templateId: 't1', title: 'DNS lab machine', labOwned },
    global: {
      plugins: [createTestI18n()],
      stubs: {
        RouterLink: true,
        BaseModal: { emits: ['confirm'], template: '<div><slot /><button data-test="confirm" @click="$emit(\'confirm\')" /></div>' }
      }
    }
  })
}

describe('MachineTemplateDeleteDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockDelete.mockRejectedValue({ response: { status: 403, data: { error: { message: 'forbidden' } } } })
  })

  it('says only a manager of the organization deletes a lab\'s own machine', async () => {
    const wrapper = mountDialog(true)
    await wrapper.get('[data-test="confirm"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Only a manager of the organization')
  })

  it('keeps the plain error for any other refusal', async () => {
    const wrapper = mountDialog(false)
    await wrapper.get('[data-test="confirm"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toBe('The template could not be deleted.')
  })
})
