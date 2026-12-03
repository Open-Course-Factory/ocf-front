/**
 * The public challenge pages open without an account, outside the app's
 * Layout, and /challenges takes a challenge number only.
 */
import { describe, it, expect } from 'vitest'
import router from '../../src/router'

describe('public challenge routes', () => {
  it.each(['/challenges', '/challenges/6'])('%s needs no login and has no Layout', (path) => {
    const resolved = router.resolve(path)
    expect(resolved.matched.length).toBe(1)
    expect(resolved.meta.requiresAuth).toBe(false)
  })

  it('reads the challenge number from /challenges/N', () => {
    expect(router.resolve('/challenges/12').params.number).toBe('12')
  })

  it('does not take /challenges/<not a number> for a challenge', () => {
    expect(router.resolve('/challenges/abc').name).not.toBe('PublicChallenge')
  })
})
