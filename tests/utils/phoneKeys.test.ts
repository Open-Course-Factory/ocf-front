import { describe, it, expect } from 'vitest'
import { withCtrl } from '../../src/utils/phoneKeys'

describe('withCtrl', () => {
  it('turns a typed letter into its control character, as Ctrl+C sends ETX', () => {
    expect(withCtrl('c')).toBe('\x03')
    expect(withCtrl('D')).toBe('\x04')
  })
})
