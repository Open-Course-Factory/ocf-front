/**
 * The welcome page is a page of the application, for a signed-in person.
 */
import { describe, it, expect } from 'vitest'
import router from '../../src/router'

describe('the welcome page', () => {
  it('lives at /welcome, inside the application, for a signed-in person', () => {
    const resolved = router.resolve('/welcome')

    expect(resolved.name).toBe('Welcome')
    expect(resolved.matched[0].name).toBe('Layout')
    expect(resolved.meta.requiresAuth).toBe(true)
  })
})
