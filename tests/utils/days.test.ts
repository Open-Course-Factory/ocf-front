/** A date input's day and ocf-core's RFC3339 time, both ways, on the visitor's clock. */
import { describe, it, expect } from 'vitest'
import { dayOf, endOfDay, startOfDay } from '../../src/utils/days'

describe('days', () => {
  it('reads a time as the day a date input shows, and nothing as no day', () => {
    expect(dayOf(new Date('2027-02-10T12:00:00').toISOString())).toBe('2027-02-10')
    expect(dayOf(undefined)).toBe('')
    expect(dayOf(null)).toBe('')
  })

  it('turns a day into its first and last second, as ocf-core reads a time', () => {
    expect(startOfDay('2027-02-10')).toBe(new Date('2027-02-10T00:00:00').toISOString())
    expect(endOfDay('2027-02-10')).toBe(new Date('2027-02-10T23:59:59').toISOString())
  })
})
