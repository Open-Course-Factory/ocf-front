/**
 * The labs of the challenges: a lab's kind says whether it is a course's or
 * a challenge's, and the challenge rows say which challenge and level use it.
 */
import { describe, it, expect } from 'vitest'
import { challengeLabOptions, challengeLabUses } from '../../src/services/domain/challenges/challengeLabs'

describe('challengeLabOptions', () => {
  it('offers the challenge labs, and keeps a lab already chosen whatever its kind', () => {
    const labs = [
      { id: 'sc-1', title: 'Les journaux', kind: 'challenge' },
      { id: 'sc-2', title: 'Un cours', kind: 'course' },
      { id: 'sc-3', title: 'Ancien défi', kind: 'course' },
      { id: 'sc-4', title: 'Sans type' }
    ]
    expect(challengeLabOptions(labs, ['sc-3'])).toEqual([
      { value: 'sc-1', text: 'Les journaux' },
      { value: 'sc-3', text: 'Ancien défi' }
    ])
  })
})

describe('challengeLabUses', () => {
  it('names each lab\'s challenges and levels, newest challenge first', () => {
    const uses = challengeLabUses([
      { number: 3, scenario_id: 'sc-1', expert_scenario_id: 'sc-2' },
      { number: 4, scenario_id: 'sc-1', expert_scenario_id: '00000000-0000-0000-0000-000000000000' }
    ])
    expect(uses.get('sc-1')).toEqual([{ number: 4, level: 'discovery' }, { number: 3, level: 'discovery' }])
    expect(uses.get('sc-2')).toEqual([{ number: 3, level: 'expert' }])
    expect(uses.has('00000000-0000-0000-0000-000000000000')).toBe(false)
  })
})
