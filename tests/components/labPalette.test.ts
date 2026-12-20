/**
 * A lab's colours follow its subject, so every network lab looks alike on the
 * welcome page, in Mes labs and on the billboard; a lab without a subject keeps
 * the colours its id gives it.
 */
import { describe, it, expect } from 'vitest'
import { LAB_SUBJECTS, labPalette, posterPalette } from '../../src/components/Showcase/posterPalette'

const lab = (id: string, subject?: string) => ({ id, scenario: { subject } })

describe('labPalette', () => {
  it('gives two labs of one subject the same colours, and each subject its own', () => {
    expect(labPalette(lab('a', 'network'))).toEqual(labPalette(lab('zzz', 'network')))
    expect(new Set(LAB_SUBJECTS.map(subject => labPalette(lab('a', subject)).bg)).size).toBe(LAB_SUBJECTS.length)
  })

  it('falls back to the colours of the lab\'s id without a subject, or with one it does not know', () => {
    expect(labPalette(lab('rogue'))).toEqual(posterPalette('rogue'))
    expect(labPalette(lab('rogue', ''))).toEqual(posterPalette('rogue'))
    expect(labPalette(lab('rogue', 'cooking'))).toEqual(posterPalette('rogue'))
    expect(labPalette({ id: 'rogue', scenario: null })).toEqual(posterPalette('rogue'))
  })
})
