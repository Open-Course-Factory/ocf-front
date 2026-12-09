import { describe, it, expect } from 'vitest'
import { scenarioSaveErrorKey } from '../../src/utils/scenarioSaveError'

describe('scenarioSaveErrorKey', () => {
  it('names the shared machine template a lab save was refused for', () => {
    expect(scenarioSaveErrorKey({ response: { status: 409, data: { error: { code: 'conflict', message: 'This lab runs on a shared machine template' } } } }))
      .toBe('scenarioEditor.machineTemplateShared')
  })

  it('leaves every other error to the generic message', () => {
    expect(scenarioSaveErrorKey({ response: { status: 400, data: {} } })).toBe('')
    expect(scenarioSaveErrorKey(new Error('network'))).toBe('')
  })
})
