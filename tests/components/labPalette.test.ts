/**
 * A lab's colours follow its first tag, so every lab tagged "Réseau" first looks
 * alike on the welcome page, in Mes labs and on the billboard; a lab without a
 * tag keeps the colours its id gives it.
 */
import { describe, it, expect } from 'vitest'
import { TAG_COLORS, labPalette, posterPalette } from '../../src/components/Showcase/posterPalette'

const tag = (color: string) => ({ key: color, name: color, color })
const lab = (id: string, tags?: ReturnType<typeof tag>[]) => ({ id, scenario: { tags } })

describe('labPalette', () => {
  it('takes the colours of the lab\'s first tag, the same for every lab, and one set per colour', () => {
    expect(labPalette(lab('a', [tag('violet'), tag('green')]))).toEqual(labPalette(lab('zzz', [tag('violet')])))
    expect(labPalette(lab('a', [tag('violet'), tag('green')]))).not.toEqual(labPalette(lab('a', [tag('green'), tag('violet')])))
    expect(new Set(TAG_COLORS.map(color => labPalette(lab('a', [tag(color)])).bg)).size).toBe(TAG_COLORS.length)
    expect(labPalette(lab('a', [tag('yellow')])).fg).toBe('#0f172a')
  })

  it('falls back to the colours of the lab\'s id without a tag, or with a colour it does not know', () => {
    expect(labPalette(lab('rogue'))).toEqual(posterPalette('rogue'))
    expect(labPalette(lab('rogue', []))).toEqual(posterPalette('rogue'))
    expect(labPalette(lab('rogue', [tag('plaid')]))).toEqual(posterPalette('rogue'))
    expect(labPalette(lab('rogue', [tag('toString')]))).toEqual(posterPalette('rogue'))
    expect(labPalette({ id: 'rogue', scenario: null })).toEqual(posterPalette('rogue'))
  })
})
