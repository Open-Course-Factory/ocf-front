/**
 * Before a trainer starts a lab for one learner: whether a learning path still
 * holds that learner behind another lab, as ocf-core's launch check says.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const getLaunchCheck = vi.hoisted(() => vi.fn())
vi.mock('../../src/services/domain/scenario/scenarioSessionService', () => ({ scenarioSessionService: { getLaunchCheck } }))

import { useLearnerPathLock } from '../../src/composables/useLearnerPathLock'

const heldBehind = (title: string) => ({ user_id: 'u1', scenario_id: 's', can_launch: true, path_lock: { learning_path_id: 'p', previous_scenario_id: 'x', previous_scenario_title: title, source: 'class' } })

describe('useLearnerPathLock', () => {
  beforeEach(() => getLaunchCheck.mockReset())

  it('names the lab the learner has to finish first, for the lab picked, and follows the pick', async () => {
    getLaunchCheck.mockImplementation(async (scenarioId: string) => scenarioId === 's2' ? heldBehind('Files') : { can_launch: true })
    const picked = ref('s2')
    const { previousLab } = useLearnerPathLock(picked, ref('u1'))
    await flushPromises()
    expect(getLaunchCheck).toHaveBeenCalledWith('s2', 'u1')
    expect(previousLab.value).toBe('Files')

    picked.value = 's3'
    await flushPromises()
    expect(previousLab.value).toBe('')
  })

  it('asks nothing while no lab is picked', async () => {
    useLearnerPathLock(ref(''), ref('u1'))
    await flushPromises()
    expect(getLaunchCheck).not.toHaveBeenCalled()
  })

  it('says nothing for the next learner while their check is on its way, nor the last learner\'s answer once it comes', async () => {
    let answerFirst: (value: object) => void = () => {}
    getLaunchCheck.mockReturnValueOnce(new Promise(resolve => { answerFirst = resolve }))
    getLaunchCheck.mockReturnValueOnce(new Promise(() => {}))
    const learner = ref('u1')
    const { previousLab } = useLearnerPathLock(ref('s2'), learner)

    learner.value = 'u2'
    await flushPromises()
    answerFirst(heldBehind('Files'))
    await flushPromises()
    expect(previousLab.value).toBe('')
  })

  it('says nothing when the check fails: the start still goes', async () => {
    getLaunchCheck.mockResolvedValueOnce(heldBehind('Files'))
    getLaunchCheck.mockImplementationOnce(() => ({ then: (_ok: unknown, fail: (err: Error) => void) => fail(new Error('down')) }))
    const picked = ref('s2')
    const { previousLab } = useLearnerPathLock(picked, ref('u1'))
    await flushPromises()
    picked.value = 's3'
    await flushPromises()
    expect(previousLab.value).toBe('')
  })
})
