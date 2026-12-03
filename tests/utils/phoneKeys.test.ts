import { describe, it, expect } from 'vitest'
import { keySequence, withCtrl } from '../../src/utils/phoneKeys'

describe('withCtrl', () => {
  it('turns a typed letter into its control character, as Ctrl+C sends ETX', () => {
    expect(withCtrl('c')).toBe('\x03')
    expect(withCtrl('D')).toBe('\x04')
  })
})

describe('keySequence', () => {
  it('sends arrows as CSI in a shell and as SS3 once a program asks for application cursor keys', () => {
    expect(keySequence('up', false)).toBe('\x1b[A')
    expect(keySequence('left', true)).toBe('\x1bOD')
  })
})
