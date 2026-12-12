/**
 * The time a session has left, beside the run's other clock: named in words,
 * so the learner tells it from the time already spent.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import SessionCountdown from '../../src/components/Terminal/SessionCountdown.vue'

describe('SessionCountdown', () => {
  it('says that its time is the time left', async () => {
    const expiresAt = new Date(Date.now() + 30 * 60_000).toISOString()
    const wrapper = mount(SessionCountdown, { props: { expiresAt }, global: { plugins: [createTestI18n()] } })
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toMatch(/^Time left\s+(29|30)m$/)
  })
})
