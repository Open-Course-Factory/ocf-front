/** ocf-core puts a refusal's reason in a different place by route: one reader for all of them. */
import { describe, it, expect } from 'vitest'
import { refusalOf } from '../../src/utils/refusalReason'

const refused = (data: object) => ({ response: { status: 409, data } })

describe('refusalOf', () => {
  it('reads the reason and its details wherever the route puts them', () => {
    expect(refusalOf(refused({ error: 'x', reason: 'lab_in_other_path', scenario_title: 'Files' }))).toEqual({ reason: 'lab_in_other_path', details: { error: 'x', reason: 'lab_in_other_path', scenario_title: 'Files' } })
    expect(refusalOf(refused({ error: { code: 'ENT009', message: 'm', details: { reason: 'date_set_by_path' } } })).reason).toBe('date_set_by_path')
    expect(refusalOf(refused({ error_code: 409, error_message: 'm', details: { reason: 'path_in_use', classes: ['B3'] } }))).toEqual({ reason: 'path_in_use', details: { reason: 'path_in_use', classes: ['B3'] } })
  })

  it('reads no reason from a refusal without one, or no answer at all', () => {
    expect(refusalOf(refused({ error_message: 'm' })).reason).toBe('')
    expect(refusalOf(new Error('network')).reason).toBe('')
  })
})
