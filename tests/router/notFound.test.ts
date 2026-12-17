import { describe, it, expect } from 'vitest'
import router from '../../src/router'

describe('an address that leads nowhere', () => {
  it('opens the "page not found" page, to visitors too', () => {
    const route = router.resolve('/no/such/page')

    expect(route.name).toBe('NotFound')
    expect(route.meta.requiresAuth).toBe(false)
  })

  it('leaves the known addresses alone', () => {
    expect(router.resolve('/my-machines').name).toBe('MyMachines')
  })
})
