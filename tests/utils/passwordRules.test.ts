import { describe, it, expect } from 'vitest'
import { PASSWORD_RULES, newPasswordChosen, passwordMeetsRules } from '../../src/utils/passwordConfirmation'

// The one password rule of the sign-up, the new password and the forced change.
describe('the account password rule', () => {
  it.each([
    ['Labinux2026', true],
    ['labinux2026', false],
    ['Labinux', false],
    ['Lab2026', false],
    ['', false]
  ])('%j meets it: %s', (password, expected) => {
    expect(passwordMeetsRules(password)).toBe(expected)
  })

  it('lists its three parts in the order the checklist shows them', () => {
    expect(PASSWORD_RULES.map(rule => rule.key)).toEqual(['length', 'uppercase', 'digit'])
    expect(PASSWORD_RULES.map(rule => rule.met('labinux2026'))).toEqual([true, false, true])
  })
})

describe('a new password the form may send', () => {
  it.each([
    ['Labinux2026', 'Labinux2026', true],
    ['Labinux2026', 'Labinux2025', false],
    ['labinux2026', 'labinux2026', false],
    ['', '', false]
  ])('%j confirmed by %j: %s', (password, confirm, expected) => {
    expect(newPasswordChosen(password, confirm)).toBe(expected)
  })
})
