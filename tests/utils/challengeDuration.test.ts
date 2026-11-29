import { describe, it, expect } from 'vitest'
import { formatChallengeDuration } from '../../src/utils/challengeDuration'

describe('formatChallengeDuration', () => {
  it.each([
    [0, 'fr', '0 s'],
    [45, 'fr', '45 s'],
    [252, 'fr', '4 min 12'],
    [252, 'en', '4 min 12 s'],
    [605, 'fr', '10 min 05'],
    [3900, 'fr', '1 h 05'],
    [3900, 'en', '1 h 05 min'],
    [-3, 'en', '0 s']
  ])('%i s in %s is "%s"', (seconds, locale, expected) => {
    expect(formatChallengeDuration(seconds as number, locale as string)).toBe(expected)
  })
})
