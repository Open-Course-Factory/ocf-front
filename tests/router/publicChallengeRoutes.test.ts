/**
 * The public challenge pages open without an account, outside the app's
 * Layout, and /challenges takes a challenge number only.
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import router from '../../src/router'

describe('public challenge routes', () => {
  // The router's guards read the stores.
  beforeAll(() => setActivePinia(createPinia()))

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

  it.each([
    ['/defi/6?r=abc', '/challenges/6?r=abc'],
    ['/defis', '/challenges'],
    ['/defis/confirmer?t=tok', '/challenges/confirm?t=tok'],
    ['/defis/desinscription?t=tok', '/challenges/unsubscribe?t=tok'],
    ['/defis/mes-temps?t=tok', '/challenges/my-times?t=tok']
  ])('sends the old French link %s to %s, query kept', async (from, to) => {
    await router.push(from)
    expect(router.currentRoute.value.fullPath).toBe(to)
  })
})
