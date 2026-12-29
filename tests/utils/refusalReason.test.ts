/** ocf-core says why it refuses a learning path change in one shape: error.details.reason, with what goes with it. */
import { describe, it, expect } from 'vitest'
import { refusalOf } from '../../src/utils/refusalReason'

const refused = (data: object) => ({ response: { status: 409, data } })

describe('refusalOf', () => {
  it('reads the reason and its details from the refusal', () => {
    const details = { reason: 'lab_in_other_path', scenario_title: 'Files', learning_path_title: 'Linux' }
    expect(refusalOf(refused({ error: { code: 'ENT012', message: 'm', details } }))).toEqual({ reason: 'lab_in_other_path', details })
  })

  it('reads it beside the legacy fields a generic delete keeps', () => {
    const details = { reason: 'path_in_use', classes: ['B3'], archived_count: 0 }
    expect(refusalOf(refused({ error_code: 409, error_message: 'in use', error: { code: 'ENT012', message: 'm', details } })).reason).toBe('path_in_use')
  })

  it('reads no reason from a refusal without one, or no answer at all', () => {
    expect(refusalOf(refused({ error_message: 'm' })).reason).toBe('')
    expect(refusalOf(refused({ error: 'plain text' })).reason).toBe('')
    expect(refusalOf(new Error('network')).reason).toBe('')
  })
})
