import { describe, it, expect } from 'vitest'
import { formatRelativeDate } from '../../src/utils/formatters'

const now = new Date('2026-12-06T12:00:00Z')

describe('formatRelativeDate', () => {
  it('says how long ago a date was, in the largest whole unit', () => {
    expect(formatRelativeDate('2026-06-01T12:00:00Z', 'fr', now)).toBe('il y a 6 mois')
    expect(formatRelativeDate('2026-12-03T12:00:00Z', 'en', now)).toBe('3 days ago')
    expect(formatRelativeDate('2026-12-06T11:59:30Z', 'en', now)).toBe('now')
  })

  it('gives nothing for a missing or bad date', () => {
    expect(formatRelativeDate(null, 'fr', now)).toBe('')
    expect(formatRelativeDate('not a date', 'fr', now)).toBe('')
  })
})
