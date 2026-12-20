/**
 * A launch refused because the lab's settings keep it in the browser, though
 * it can only run on a server: the learner reads the same words as on the
 * lab's card (useLabAvailability), not ocf-core's English.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createTestI18n } from '../helpers/entityModalHelper'
import { SUPPORT_EMAIL } from '../../src/config/contact'
import { useSubscriptionsStore } from '../../src/stores/subscriptions'

vi.mock('vue-router', async importOriginal => ({ ...await importOriginal<object>(), useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }))
const showError = vi.fn()
vi.mock('../../src/composables/useNotification', () => ({ useNotification: () => ({ showError, showConfirm: vi.fn() }) }))
const launchScenario = vi.fn()
vi.mock('../../src/services/domain/scenario', () => ({ scenarioSessionService: { launchScenario: (...a: unknown[]) => launchScenario(...a) } }))

import { useScenarioRunRecovery } from '../../src/composables/useScenarioRunRecovery'

function use() {
  let recovery!: ReturnType<typeof useScenarioRunRecovery>
  mount(defineComponent({ setup() { recovery = useScenarioRunRecovery(); return () => h('div') } }), { global: { plugins: [createTestI18n()] } })
  return recovery
}
const refusal = (status: number, data: Record<string, unknown>) => Object.assign(new Error(`HTTP ${status}`), { response: { status, data } })

describe('useScenarioRunRecovery, a launch refused because the lab needs a server', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const TELL_TRAINER = 'Tell your trainer: the lab must be set to run on our servers.'

  it.each([
    ['exam_needs_server', 'This lab contains an exam, and an exam cannot run in the browser: you could change its checks there.'],
    ['lab_too_big_for_browser', 'This lab has too many machines, switches or cables to run in the browser.'],
    ['machine_needs_server', 'One of this lab\'s machines is a virtual machine or has extra disks, and the browser cannot run it.'],
    ['needs_container', 'This lab needs a server and cannot run in the browser.']
  ])('says what %s means, and sends the learner of a class to their trainer', async (reason, sentence) => {
    useSubscriptionsStore().currentSubscription = { subscription_type: 'assigned' } as any
    launchScenario.mockRejectedValue(refusal(422, { reason, error_message: 'scenario needs a container' }))
    expect(await use().launch('lab-1', {})).toBe(false)
    await flushPromises()
    expect(showError).toHaveBeenCalledWith(`${sentence} ${TELL_TRAINER}`)
  })

  it('sends the learner of a public lab to us', async () => {
    launchScenario.mockRejectedValue(refusal(422, { reason: 'machine_needs_server', error_message: 'machine needs a server' }))
    await use().launch('lab-1', {})
    await flushPromises()
    expect(showError).toHaveBeenCalledWith(`One of this lab's machines is a virtual machine or has extra disks, and the browser cannot run it. Write to us at ${SUPPORT_EMAIL}: the lab must be set to run on our servers.`)
  })
})
