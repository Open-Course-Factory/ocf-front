import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { useLabAvailability } from '../../src/composables/useLabAvailability'
import { useSubscriptionsStore } from '../../src/stores/subscriptions'
import { SUPPORT_EMAIL } from '../../src/config/contact'
import type { AvailableScenario } from '../../src/services/domain/scenario'

const appLocale = i18n.global.locale.value
afterEach(() => {
  i18n.global.locale.value = appLocale
})

function availability() {
  setActivePinia(createPinia())
  let api!: ReturnType<typeof useLabAvailability>
  mount(defineComponent({ setup() { api = useLabAvailability(); return () => null } }), { global: { plugins: [i18n] } })
  return api
}

const blocked = (block_reason: string) => ({ launchable: false, block_reason } as AvailableScenario)
const assign = () => { useSubscriptionsStore().currentSubscription = { subscription_type: 'assigned' } as any }

const TELL_TRAINER = 'Tell your trainer: the lab must be set to run on our servers.'
const TELL_US = `Write to us at ${SUPPORT_EMAIL}: the lab must be set to run on our servers.`

describe('useLabAvailability', () => {
  it('says a free plan does not include a lab that runs on our servers, not that a server is offline', () => {
    i18n.global.locale.value = 'en'
    const { reasonOf, hintOf } = availability()
    expect(reasonOf(blocked('needs_paid_plan'))).toBe('This lab runs on our servers, which your plan does not include.')
    expect(hintOf(blocked('needs_paid_plan'))).toBe('Switch to a paid plan to run it.')
  })

  it('says the browser cannot take a lab the free plan runs only there', () => {
    i18n.global.locale.value = 'en'
    const { reasonOf, hintOf } = availability()
    expect(reasonOf(blocked('needs_paid_plan_or_device'))).toBe('This lab runs in your browser, which cannot start its machine.')
    expect(hintOf(blocked('needs_paid_plan_or_device'))).toContain('switch to a paid plan')
  })

  it('links a lab a free plan cannot run to the plans, opened on one with servers', () => {
    i18n.global.locale.value = 'en'
    const { actionOf } = availability()
    const toServers = { label: 'See the plans', to: { name: 'AccountPlans', query: { highlight: 'servers' } } }
    expect(actionOf(blocked('needs_paid_plan'))).toEqual(toServers)
    expect(actionOf(blocked('needs_paid_plan_or_device'))).toEqual(toServers)
  })

  it('offers no plans to a learner whose plan comes from an organization, who cannot buy one', () => {
    const { actionOf } = availability()
    useSubscriptionsStore().currentSubscription = { subscription_type: 'assigned' } as any
    expect(actionOf(blocked('needs_paid_plan'))).toBeNull()
  })

  it('offers no link for a lab refused for any other reason', () => {
    const { actionOf } = availability()
    expect(actionOf(blocked('offline'))).toBeNull()
    expect(actionOf(blocked('servers_required'))).toBeNull()
  })

  // The lab's settings keep it in the browser, though it can only run on a
  // server: the learner tells their trainer, or us when the lab is public.
  it.each([
    ['exam_needs_server', 'This lab contains an exam, and an exam always runs on our servers so that the grade stays reliable.'],
    ['lab_too_big_for_browser', 'This lab has too many machines, switches or cables to run in the browser.'],
    ['machine_needs_server', 'One of this lab\'s machines is a virtual machine or has extra disks, and the browser cannot run it.'],
    ['needs_container', 'This lab needs a server and cannot run in the browser.']
  ])('says what %s means, and sends the learner of a class to their trainer', (reason, sentence) => {
    i18n.global.locale.value = 'en'
    const { reasonOf, hintOf } = availability()
    assign()
    expect(reasonOf(blocked(reason))).toBe(sentence)
    expect(hintOf(blocked(reason))).toBe(TELL_TRAINER)
  })

  it('says in French why an exam runs on our servers, without suspecting the learner', () => {
    i18n.global.locale.value = 'fr'
    expect(availability().reasonOf(blocked('exam_needs_server')))
      .toBe('Ce lab contient un examen, et un examen tourne toujours sur nos serveurs pour que la note reste fiable.')
  })

  it.each(['exam_needs_server', 'lab_too_big_for_browser', 'machine_needs_server', 'needs_container'])(
    'sends the learner of a public lab (%s) to us', reason => {
      i18n.global.locale.value = 'en'
      expect(availability().hintOf(blocked(reason))).toBe(TELL_US)
    })
})
