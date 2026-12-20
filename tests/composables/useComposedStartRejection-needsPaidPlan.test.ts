/** A start refused because the free plan runs nothing on our servers. */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const { mockConfirm, mockShowError, mockPush } = vi.hoisted(() => ({ mockConfirm: vi.fn(), mockShowError: vi.fn(), mockPush: vi.fn() }))
vi.mock('../../src/composables/useNotification', () => ({ useNotification: () => ({ showConfirm: mockConfirm, showError: mockShowError }) }))
vi.mock('vue-router', async (importOriginal) => ({ ...(await importOriginal<object>()), useRouter: () => ({ push: mockPush }) }))

import { useComposedStartRejection } from '../../src/composables/useComposedStartRejection'

async function reject(err: unknown) {
  let handle: (e: unknown) => Promise<void> = async () => {}
  mount(defineComponent({ setup() { handle = useComposedStartRejection().handleComposedStartRejection; return () => h('div') } }),
    { global: { plugins: [createTestI18n()] } })
  await handle(err)
  await flushPromises()
}

const needsPaidPlan = { response: { status: 422, data: { reason: 'needs_paid_plan', error_message: 'needs a paid plan' } } }

describe('a start a free plan cannot make', () => {
  beforeEach(() => vi.clearAllMocks())

  it('says the machine needs our servers, and opens the plans with servers when asked', async () => {
    mockConfirm.mockResolvedValue(true)
    await reject(needsPaidPlan)

    expect(mockConfirm.mock.calls[0][0]).toBe('Your free plan runs labs in your browser. This machine needs our servers.')
    expect(mockConfirm.mock.calls[0][2].confirmButtonText).toBe('See the plans')
    expect(mockPush).toHaveBeenCalledWith({ name: 'AccountPlans', query: { highlight: 'servers' } })
  })
})
