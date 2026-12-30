/**
 * The licence goes to the person picked in the results, named by their email
 * (ocf-core #730), so the modal hands its parent the email with the id.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('../../src/composables/useTranslations', () => ({
  useTranslations: () => ({ t: (key: string) => key, te: () => true, locale: { value: 'en' } }),
}))

vi.mock('../../src/services/domain/user', () => ({
  userService: {
    searchUsers: vi.fn().mockResolvedValue([
      { id: 'user-1', username: 'ada', display_name: 'Ada', email: 'ada@example.org' },
    ]),
  },
}))

import LicenseAssignmentModal from '../../src/components/Modals/LicenseAssignmentModal.vue'

describe('LicenseAssignmentModal', () => {
  it('assigns the picked person with their email', async () => {
    vi.useFakeTimers()
    const wrapper = mount(LicenseAssignmentModal, { props: { visible: true, batchId: 'batch-1' } })

    await wrapper.find('#user-search').setValue('ada@example.org')
    await vi.runAllTimersAsync()
    await flushPromises()
    await wrapper.find('.user-result').trigger('click')
    await wrapper.find('.base-modal-confirm').trigger('click')

    expect(wrapper.emitted('assigned')).toEqual([['user-1', 'ada@example.org']])
    vi.useRealTimers()
  })
})
