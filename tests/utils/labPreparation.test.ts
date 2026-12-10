import { describe, it, expect } from 'vitest'
import { formatClock, formatEstimate, estimateKind, partTone, preparationOutcome } from '../../src/utils/labPreparation'

describe('formatClock', () => {
  it.each([
    [0, '0:00'],
    [12, '0:12'],
    [75, '1:15'],
    [600, '10:00'],
    [-4, '0:00']
  ])('%i s reads "%s"', (seconds, expected) => {
    expect(formatClock(seconds)).toBe(expected)
  })
})

describe('formatEstimate', () => {
  it.each([
    [28, 'fr', '30 s'],
    [42, 'en', '40 s'],
    [118, 'fr', '2 min'],
    [150, 'fr', '2 min 30'],
    [150, 'en', '2 min 30 s'],
    [3, 'fr', '5 s']
  ])('%i s in %s is "%s"', (seconds, locale, expected) => {
    expect(formatEstimate(seconds as number, locale as string)).toBe(expected)
  })
})

describe('estimateKind', () => {
  it('says nothing about time on a lab with no history', () => {
    expect(estimateKind(null, 20)).toBe('none')
  })
  it('gives the usual time while the wait is within it', () => {
    expect(estimateKind(30, 18)).toBe('usual')
  })
  it('says it takes longer than usual once the wait is well past the estimate', () => {
    expect(estimateKind(30, 31)).toBe('usual')
    expect(estimateKind(30, 50)).toBe('longer')
  })
})

describe('partTone', () => {
  it.each([
    ['waiting', 'waiting'],
    ['starting', 'running'],
    ['downloading', 'running'],
    ['layers', 'running'],
    ['plugging', 'running'],
    ['setup', 'running'],
    ['copied', 'done'],
    ['ready', 'done'],
    ['failed', 'failed']
  ])('%s is %s', (state, tone) => {
    expect(partTone(state as never)).toBe(tone)
  })
})

describe('preparationOutcome', () => {
  const part = (state: string) => ({ kind: 'machine' as const, name: 'm', state: state as never })
  it('is ready once every part is done', () => {
    expect(preparationOutcome([part('ready'), part('copied')])).toBe('ready')
  })
  it('is failed as soon as one part failed', () => {
    expect(preparationOutcome([part('ready'), part('failed'), part('setup')])).toBe('failed')
  })
  it('is preparing otherwise, and while there are no parts yet', () => {
    expect(preparationOutcome([part('ready'), part('setup')])).toBe('preparing')
    expect(preparationOutcome([])).toBe('preparing')
  })
})
