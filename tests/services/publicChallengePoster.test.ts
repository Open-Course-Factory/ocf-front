/**
 * A challenge's poster colours come from a fixed palette by its number, and
 * "the challenge of the week" is one published in the last seven days.
 */
import { describe, it, expect } from 'vitest'
import { isThisWeeksChallenge } from '../../src/services/domain/challenges/publicChallengeService'
import { posterPalette } from '../../src/components/Showcase/posterPalette'

describe('posterPalette', () => {
  it('gives a challenge the same colours every time, and its neighbour others', () => {
    expect(posterPalette(6)).toEqual(posterPalette(6))
    expect(posterPalette(6)).not.toEqual(posterPalette(7))
  })

  it('wraps around the palette, whatever the number', () => {
    expect(posterPalette(0)).toEqual(posterPalette(8))
    expect(posterPalette(-1)).toBeDefined()
  })
})

describe('isThisWeeksChallenge', () => {
  const now = Date.parse('2026-12-02T12:00:00Z')
  it('is true for a challenge published a few days ago', () => {
    expect(isThisWeeksChallenge({ publish_at: '2026-11-30T08:00:00Z' }, now)).toBe(true)
  })
  it('is false a week later, before publication, or without a date', () => {
    expect(isThisWeeksChallenge({ publish_at: '2026-11-20T08:00:00Z' }, now)).toBe(false)
    expect(isThisWeeksChallenge({ publish_at: '2026-12-09T08:00:00Z' }, now)).toBe(false)
    expect(isThisWeeksChallenge({ publish_at: '' }, now)).toBe(false)
  })
})
