/**
 * The public challenge pages open without an account, outside the app's
 * Layout, and /defi takes a challenge number only.
 */
import { describe, it, expect } from 'vitest'
import router from '../../src/router'

describe('public challenge routes', () => {
  it.each(['/defis', '/defi/6'])('%s needs no login and has no Layout', (path) => {
    const resolved = router.resolve(path)
    expect(resolved.matched.length).toBe(1)
    expect(resolved.meta.requiresAuth).toBe(false)
  })

  it('reads the challenge number from /defi/N', () => {
    expect(router.resolve('/defi/12').params.number).toBe('12')
  })

  it('does not take /defi/<not a number> for a challenge', () => {
    expect(router.resolve('/defi/abc').name).not.toBe('PublicChallenge')
  })
})
