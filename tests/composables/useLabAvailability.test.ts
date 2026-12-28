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
  it('says a free plan runs labs in the browser, not that a server is offline', () => {
    i18n.global.locale.value = 'en'
    const { reasonOf, hintOf } = availability()
    expect(reasonOf(blocked('needs_paid_plan'))).toBe('With the free plan, your labs run in your browser. This lab needs a machine on our servers.')
    expect(hintOf(blocked('needs_paid_plan'))).toBe('Switch to a paid plan to run it.')
    i18n.global.locale.value = 'fr'
    expect(reasonOf(blocked('needs_paid_plan'))).toBe('Avec l\'offre gratuite, vos labs tournent dans votre navigateur. Ce lab a besoin d\'une machine sur nos serveurs.')
  })

  it('says in two sentences that only a larger plan runs a lab too big for it', () => {
    i18n.global.locale.value = 'fr'
    expect(availability().hintOf(blocked('size_over_plan')))
      .toBe('Passez à une offre supérieure pour le lancer. Arrêter une session ne libérera pas assez de capacité.')
  })

  it('says "offre", never "plan", to a French reader', () => {
    i18n.global.locale.value = 'fr'
    const { reasonOf, hintOf } = availability()
    for (const reason of ['plan', 'budget_exhausted', 'size_over_plan', 'needs_paid_plan', 'needs_paid_plan_or_device']) {
      expect(`${reasonOf(blocked(reason))} ${hintOf(blocked(reason))}`).not.toMatch(/\bplan\b/)
    }
  })

  it('says the browser cannot take a lab the free plan runs only there', () => {
    i18n.global.locale.value = 'en'
    const { reasonOf, hintOf } = availability()
    expect(reasonOf(blocked('needs_paid_plan_or_device'))).toBe('This browser cannot start this lab\'s machine.')
    // Another computer runs it: one with more memory as well as a recent browser,
    // so a learner already on Firefox is not sent back to Firefox.
    expect(hintOf(blocked('needs_paid_plan_or_device'))).toBe(
      'Open it on a computer with more memory and Chrome, Edge or Firefox, or switch to a paid plan to run it on our servers.')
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

  it('offers neither plans nor an upgrade to a learner on their school\'s plan', () => {
    i18n.global.locale.value = 'en'
    const { actionOf, hintOf } = availability()
    useSubscriptionsStore().currentSubscription = { subscription_type: 'organization' } as any
    expect(actionOf(blocked('needs_paid_plan'))).toBeNull()
    expect(hintOf(blocked('size_over_plan'))).toBe('')
    expect(hintOf(blocked('plan'))).toBe('')
  })

  it('offers no link for a lab refused for any other reason', () => {
    const { actionOf } = availability()
    expect(actionOf(blocked('offline'))).toBeNull()
    expect(actionOf(blocked('servers_required'))).toBeNull()
  })

  it('names every refusal in a few words, for a place too small for the sentence', () => {
    i18n.global.locale.value = 'fr'
    const { labelOf } = availability()
    expect(labelOf(blocked('needs_paid_plan'))).toBe('Offre payante')
    expect(labelOf(blocked('size_over_plan'))).toBe('Dépasse votre offre')
    expect(labelOf(blocked('servers_required'))).toBe('Sur serveur uniquement')
    expect(labelOf({ launchable: false, block_reason: 'local_machine_unavailable', local_machine_unavailable: 'device' } as AvailableScenario)).toBe('Ordinateur requis')
    expect(labelOf(blocked('something_new'))).toBe('Hors ligne')
  })

  // Another computer or browser runs it: the few words say so, not "pay".
  it('names a lab this browser cannot run on a free plan by what it needs', () => {
    i18n.global.locale.value = 'fr'
    const { labelOf } = availability()
    expect(labelOf(blocked('needs_paid_plan_or_device'))).toBe('Navigateur non compatible')
    expect(labelOf({ launchable: false, block_reason: 'needs_paid_plan_or_device', local_machine_unavailable: 'device' } as AvailableScenario)).toBe('Ordinateur requis')
    expect(labelOf({ launchable: false, block_reason: 'needs_paid_plan_or_device', local_machine_unavailable: 'memory' } as AvailableScenario)).toBe('Mémoire insuffisante')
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

  it.each([
    ['exam_needs_server', 'Examen'],
    ['lab_too_big_for_browser', 'Trop de machines'],
    ['machine_needs_server', 'Machine virtuelle'],
    ['needs_container', 'Serveur requis']
  ])('names %s in a few words on a poster', (reason, label) => {
    i18n.global.locale.value = 'fr'
    expect(availability().labelOf(blocked(reason))).toBe(label)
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
