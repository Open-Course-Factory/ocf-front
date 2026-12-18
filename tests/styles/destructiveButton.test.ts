/**
 * A button that removes something reads in red through the shared
 * `.labinux-btn.is-destructive` (components.css), never through a component's
 * own rule: the same button once had two red outlines, one per page.
 */
import { readFileSync, globSync } from 'node:fs'
import { describe, it, expect } from 'vitest'

const DANGER = /color:\s*var\(--color-danger-(text|border)\)/

/** The component's own classes on a labinux-btn whose rules colour it danger. */
function ownDangerButtons(file: string): string[] {
  const source = readFileSync(file, 'utf8')
  const extra = [...source.matchAll(/class="([^"]*\blabinux-btn\b[^"]*)"/g)]
    .flatMap(([, classes]) => classes.split(/\s+/))
    .filter(c => c.startsWith('labinux-') && c !== 'labinux-btn')
  return [...new Set(extra)].filter(c =>
    [...source.matchAll(new RegExp(`\\.${c}\\s*\\{([^}]*)\\}`, 'g'))].some(([, rules]) => DANGER.test(rules)))
}

describe('the red outline button', () => {
  it('is the shared is-destructive modifier, not a rule of its own', () => {
    const offenders = globSync('src/components/**/*.vue').flatMap(file => ownDangerButtons(file).map(c => `${file}: .${c}`))

    expect(offenders).toEqual([])
  })
})
