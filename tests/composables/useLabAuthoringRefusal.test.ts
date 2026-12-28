/**
 * A lab save ocf-core refuses because the plan does not include writing labs
 * (403 plan_lacks_lab_authoring) is explained in the person's words, with a
 * way to the plans, opened on one that writes labs.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import i18n from '../../src/i18n'

const toastShow = vi.hoisted(() => vi.fn())
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ show: toastShow }) }))
const push = vi.hoisted(() => vi.fn())
vi.mock('../../src/router', () => ({ default: { push } }))
const subscriptions = vi.hoisted(() => ({ currentSubscription: null as Record<string, unknown> | null }))
vi.mock('../../src/stores/subscriptions', () => ({ useSubscriptionsStore: () => subscriptions }))

import { useLabAuthoringRefusal } from '../../src/composables/useLabAuthoringRefusal'

const refused = (data: Record<string, unknown>) => ({ response: { status: 403, data } })

describe('useLabAuthoringRefusal', () => {
  beforeEach(() => {
    toastShow.mockReset()
    push.mockReset()
    subscriptions.currentSubscription = null
    i18n.global.locale.value = 'fr'
  })

  it('explains a save the plan refuses, and offers the plans with lab writing', async () => {
    const { explainRefusedSave } = useLabAuthoringRefusal()

    expect(explainRefusedSave(refused({ reason: 'plan_lacks_lab_authoring' }))).toBe('Pour écrire vos propres labs, passez à une offre payante.')
    const [message, , , options] = toastShow.mock.calls[0]
    expect(message).toBe('Pour écrire vos propres labs, passez à une offre payante.')
    expect(options.action.label).toBe('Voir les offres')
    await options.action.callback()
    expect(push).toHaveBeenCalledWith({ name: 'AccountPlans', query: { highlight: 'authoring' } })
  })

  // Whoever holds an organization's plan cannot buy another: the plans would be a dead end.
  it('sends whoever holds an organization\'s plan to their organization, not to the plans', () => {
    subscriptions.currentSubscription = { subscription_type: 'organization' }
    const { explainRefusedSave } = useLabAuthoringRefusal()

    expect(explainRefusedSave(refused({ reason: 'plan_lacks_lab_authoring' }))).toBe(
      'Pour écrire vos propres labs, demandez à votre organisation une offre qui le permet.')
    const [, , , options] = toastShow.mock.calls[0]
    expect(options?.action).toBeUndefined()
  })

  it('reads the reason an entity hook puts in the error details', () => {
    const { explainRefusedSave } = useLabAuthoringRefusal()
    expect(explainRefusedSave(refused({ error: { details: { reason: 'plan_lacks_lab_authoring' } } }))).not.toBe('')
  })

  it('leaves any other error to the editor', () => {
    const { explainRefusedSave } = useLabAuthoringRefusal()
    expect(explainRefusedSave(refused({ reason: 'something_else' }))).toBe('')
    expect(explainRefusedSave(new Error('network'))).toBe('')
    expect(toastShow).not.toHaveBeenCalled()
  })
})
