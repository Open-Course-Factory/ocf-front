/** The composer links to the plans only when a plan would unlock what is locked. */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'

const { mockGetSessionOptions } = vi.hoisted(() => ({ mockGetSessionOptions: vi.fn() }))
vi.mock('../../src/services/domain/terminal', () => ({
  terminalService: {
    getDistributions: () => Promise.resolve([{ name: 'debian-12', prefix: 'deb', description: '', is_global: true }]),
    getSessionOptions: (...args: unknown[]) => mockGetSessionOptions(...args)
  }
}))

import SessionComposer from '../../src/components/Terminal/SessionComposer.vue'

const size = (key: string, allowed: boolean, reason = '') =>
  ({ key, name: key.toUpperCase(), cpu: 1, memory: '1GB', allowed, reason, remaining_count: allowed ? 1 : 0 })
const feature = (key: string, allowed: boolean, reason = '') => ({ key, name: key, description: '', allowed, reason })

async function mountWith(sizes: unknown[], features: unknown[], isAssignedSubscription = false) {
  mockGetSessionOptions.mockResolvedValue({ distribution: 'debian-12', allowed_sizes: sizes, allowed_features: features, quota: { scope: 'user' } })
  const wrapper = mount(SessionComposer, {
    props: { isAssignedSubscription },
    global: { plugins: [createTestI18n()], stubs: { 'router-link': { props: ['to'], template: '<a class="unlock-link"><slot /></a>' } } }
  })
  await flushPromises()
  return wrapper
}
const link = (wrapper: Awaited<ReturnType<typeof mountWith>>) => wrapper.find('.unlock-link')

describe('SessionComposer plans link', () => {
  beforeEach(() => { localStorage.clear() })

  it('offers the plans when the plan locks a size', async () => {
    const wrapper = await mountWith([size('xs', true), size('m', false, 'plan_limit')], [])

    expect(link(wrapper).text()).toBe('See the plans')
  })

  it('offers no plans when only the system or the size locks an option', async () => {
    const wrapper = await mountWith([size('xs', true)], [feature('docker', false, 'not_supported'), feature('gpu', false, 'size_too_small')])

    expect(link(wrapper).exists()).toBe(false)
  })

  it('says why no size can start on a free plan, rather than an exhausted budget', async () => {
    const wrapper = await mountWith(['xs', 's'].map(key => size(key, false, 'needs_paid_plan')), [])

    expect(wrapper.text()).not.toContain('No capacity left')
    expect((wrapper.vm as unknown as { lockedMessage: string }).lockedMessage)
      .toBe('Your free plan runs labs in your browser. This machine needs our servers.')
  })

  it('offers no plans to a member whose plan someone else provides', async () => {
    const wrapper = await mountWith([size('xs', true), size('m', false, 'plan_limit')], [], true)

    expect(link(wrapper).exists()).toBe(false)
  })
})
