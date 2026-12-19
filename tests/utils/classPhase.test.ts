/**
 * Where a class stands (board 457, Classes): archived, before its first course
 * day, after its last one, or running. The course days are the only dates a
 * class has; without them, a class that is not archived is running.
 */
import { describe, it, expect } from 'vitest'
import { classPhase, classPeriod } from '../../src/utils/classPhase'

const TODAY = '2026-12-19'

describe('classPhase', () => {
  it.each([
    ['archived, whatever its days', { archived_at: '2026-12-05T10:00:00Z', course_days: ['2027-01-05'] }, 'archived'],
    ['upcoming before its first day', { course_days: ['2027-01-09', '2027-01-05'] }, 'upcoming'],
    ['running between its first and last days', { course_days: ['2026-12-14', '2026-12-19'] }, 'running'],
    ['ended after its last day', { course_days: ['2026-12-01', '2026-12-05'] }, 'ended'],
    ['running when it has no course day', { course_days: [] }, 'running'],
  ])('is %s', (_, group, phase) => {
    expect(classPhase(group, TODAY)).toBe(phase)
  })
})

describe('classPeriod', () => {
  it('is the first and the last course day, in order', () => {
    expect(classPeriod({ course_days: ['2027-01-09', '2027-01-05', '2027-01-07'] })).toEqual({ first: '2027-01-05', last: '2027-01-09' })
  })

  it('is nothing without course days', () => {
    expect(classPeriod({})).toBeNull()
  })
})
