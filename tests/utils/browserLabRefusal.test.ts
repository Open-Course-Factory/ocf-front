import { describe, it, expect } from 'vitest'
import { browserLabRefusal } from '../../src/utils/browserLabRefusal'

const refusal = (status: number, field: string, reason: string) => ({ response: { status, data: { error: { code: 'ENT004', details: { field, reason } } } } })

describe('browserLabRefusal', () => {
  it('gives the sizes ocf-core names, whatever they become', () => {
    expect(browserLabRefusal(refusal(400, 'machine', 'a lab runs in the browser with at most 6 machines, 9 switches and 5 cables a machine: set it to run in containers first')))
      .toEqual({ key: 'labNetwork.problem.browserLimits', params: { machines: '6', switches: '9', cables: '5' } })
  })

  it('names a distribution the browser does not have', () => {
    expect(browserLabRefusal(refusal(400, 'machine', 'a machine of this lab needs a distribution the browser does not have (Debian only): set it to run in containers first')))
      .toEqual({ key: 'labNetwork.problem.browserImage' })
  })

  it('leaves every other refusal to its own message', () => {
    expect(browserLabRefusal(refusal(400, 'name', 'too long'))).toBeNull()
    expect(browserLabRefusal(refusal(400, 'machine', 'no such place'))).toBeNull()
    expect(browserLabRefusal(refusal(409, 'machine', 'taken'))).toBeNull()
    expect(browserLabRefusal(new Error('network'))).toBeNull()
  })
})
