/**
 * Why a lab that must run on a server cannot start, and who can fix it: the
 * lab's settings keep it in the browser, so the learner tells their trainer,
 * or us when the lab is public.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createTestI18n } from '../helpers/entityModalHelper'
import { useLabAvailability } from '../../src/composables/useLabAvailability'
import { useSubscriptionsStore } from '../../src/stores/subscriptions'
import { SUPPORT_EMAIL } from '../../src/config/contact'
import type { AvailableScenario } from '../../src/services/domain/scenario'

function use() {
  let availability!: ReturnType<typeof useLabAvailability>
  mount(defineComponent({ setup() { availability = useLabAvailability(); return () => h('div') } }), { global: { plugins: [createTestI18n()] } })
  return availability
}
const blocked = (block_reason: string) => ({ id: 'lab-1', launchable: false, block_reason }) as AvailableScenario

const TELL_TRAINER = 'Tell your trainer: the lab must be set to run on our servers.'
const TELL_US = `Write to us at ${SUPPORT_EMAIL}: the lab must be set to run on our servers.`

describe('useLabAvailability, a lab that must run on a server', () => {
  beforeEach(() => setActivePinia(createPinia()))

  const assign = () => { useSubscriptionsStore().currentSubscription = { subscription_type: 'assigned' } as any }

  it.each([
    ['exam_needs_server', 'This lab contains an exam, and an exam cannot run in the browser: you could change its checks there.'],
    ['lab_too_big_for_browser', 'This lab has too many machines, switches or cables to run in the browser.'],
    ['machine_needs_server', 'One of this lab\'s machines is a virtual machine or has extra disks, and the browser cannot run it.'],
    ['needs_container', 'This lab needs a server and cannot run in the browser.']
  ])('says what %s means, and sends the learner of a class to their trainer', (reason, sentence) => {
    assign()
    const { reasonOf, hintOf } = use()
    expect(reasonOf(blocked(reason))).toBe(sentence)
    expect(hintOf(blocked(reason))).toBe(TELL_TRAINER)
  })

  it.each(['exam_needs_server', 'lab_too_big_for_browser', 'machine_needs_server', 'needs_container'])(
    'sends the learner of a public lab (%s) to us', reason => {
      expect(use().hintOf(blocked(reason))).toBe(TELL_US)
    })
})

describe('useLabAvailability, a free plan', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('says a free plan does not include a lab that runs on our servers, not that a server is offline', () => {
    const { reasonOf, hintOf } = use()
    expect(reasonOf(blocked('needs_paid_plan'))).toBe('This lab runs on our servers, which your plan does not include.')
    expect(hintOf(blocked('needs_paid_plan'))).toBe('Switch to a paid plan to run it.')
  })

  it('says the browser cannot take a lab the free plan runs only there', () => {
    const { reasonOf, hintOf } = use()
    expect(reasonOf(blocked('needs_paid_plan_or_device'))).toBe('This lab runs in your browser, which cannot start its machine.')
    expect(hintOf(blocked('needs_paid_plan_or_device'))).toContain('switch to a paid plan')
  })
})
