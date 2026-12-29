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

describe('useLearnerPathLock', () => {
  beforeEach(() => getLaunchCheck.mockReset())

  it('names the lab the learner has to finish first, for the lab picked, and follows the pick', async () => {
    getLaunchCheck.mockImplementation(async (scenarioId: string) => scenarioId === 's2'
      ? { user_id: 'u1', scenario_id: 's2', can_launch: true, path_lock: { learning_path_id: 'p', previous_scenario_id: 's1', previous_scenario_title: 'Files', source: 'class' } }
      : { user_id: 'u1', scenario_id: scenarioId, can_launch: true })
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
  it('keeps the last answer while the next one is on its way, so nothing jumps', async () => {
    let answer: (value: object) => void = () => {}
    getLaunchCheck.mockResolvedValueOnce({ path_lock: { previous_scenario_title: 'Files' } })
    const picked = ref('s2')
    const { previousLab } = useLearnerPathLock(picked, ref('u1'))
    await flushPromises()

    getLaunchCheck.mockReturnValueOnce(new Promise(resolve => { answer = resolve }))
    picked.value = 's3'
    await flushPromises()
    expect(previousLab.value).toBe('Files')
    answer({})
    await flushPromises()
    expect(previousLab.value).toBe('')
  })
})
