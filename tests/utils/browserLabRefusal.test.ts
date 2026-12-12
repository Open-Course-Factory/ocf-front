import { describe, it, expect } from 'vitest'
import { browserLabRefusal } from '../../src/utils/browserLabRefusal'

const refusal = (details: Record<string, unknown>) => ({ response: { status: 400, data: { error: { code: 'ENT004', details: { field: 'machine', reason: 'a sentence for the logs', ...details } } } } })

describe('browserLabRefusal', () => {
  it('gives the limits ocf-core sends, whatever they become', () => {
    expect(browserLabRefusal(refusal({ reason_key: 'browser_limits', limits: { machines: 6, switches: 9, cables_per_machine: 5 } })))
      .toEqual({ key: 'labNetwork.problem.browserLimits', params: { machines: 6, switches: 9, cables: 5 } })
  })

  it('names a distribution the browser does not have', () => {
    expect(browserLabRefusal(refusal({ reason_key: 'browser_image' }))).toEqual({ key: 'labNetwork.problem.browserImage' })
  })

  it('names a machine the browser cannot run: a virtual machine, or one with extra disks', () => {
    expect(browserLabRefusal(refusal({ reason_key: 'browser_vm_or_disks' }))).toEqual({ key: 'labNetwork.problem.browserVmOrDisks' })
  })

  it('leaves every other refusal to its own message', () => {
    expect(browserLabRefusal(refusal({}))).toBeNull()
    expect(browserLabRefusal(refusal({ reason_key: 'browser_limits' }))).toBeNull()
    expect(browserLabRefusal(new Error('network'))).toBeNull()
  })
})
