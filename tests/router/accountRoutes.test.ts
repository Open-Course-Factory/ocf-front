/**
 * The "Mon compte" area: every page of the subscription, billing and profile
 * settings lives under /account, and every URL those pages had before still
 * lands on the right one. Bookmarks, Stripe's success and cancel URLs of
 * checkouts already under way, and dunning links all carry the old paths, so a
 * redirect must keep the query and the purchase id.
 */

import { describe, it, expect } from 'vitest'
import router from '../../src/router'

const OLD_TO_NEW: Array<[from: string, to: string]> = [
  ['/subscription-dashboard', '/account/subscription'],
  ['/subscription-dashboard?success=true', '/account/subscription?success=true'],
  ['/subscription-plans', '/account/plans'],
  ['/subscription-plans?planId=p1', '/account/plans?planId=p1'],
  ['/license-management', '/account/places'],
  ['/license-management?success=true&prior=3', '/account/places?success=true&prior=3'],
  ['/license-management/b-42', '/account/places/b-42'],
  ['/bulk-license-purchase', '/account/places?buy=1'],
  ['/payment-methods', '/account/payment-methods'],
  ['/billing-addresses', '/account/billing-addresses'],
  ['/invoices', '/account/invoices'],
  ['/settings/navigation', '/account/preferences'],
  ['/settings/localization', '/account/preferences'],
  ['/settings/ui', '/account/preferences'],
  ['/settings/notifications', '/account/preferences'],
  ['/settings/security', '/account/security'],
  ['/settings/ssh-keys', '/account/keys'],
  ['/user-terminal-keys', '/account/keys'],
  ['/user', '/account/keys'],
  ['/checkout-success', '/account/checkout/success'],
  ['/checkout-success?session_id=cs_1', '/account/checkout/success?session_id=cs_1'],
  ['/checkout-canceled?planId=p1', '/account/checkout/canceled?planId=p1'],
]

describe('the account area routes', () => {
  it.each(OLD_TO_NEW)('sends %s to %s', (from, to) => {
    // Read the redirect record itself: navigating would run the auth guards.
    const resolved = router.resolve(from)
    const target = resolved.matched[0]?.redirect
    expect(target, `${from} must be a redirect`).toBeTruthy()
    const location = typeof target === 'function' ? target(resolved as never) : target
    expect(router.resolve(location as never).fullPath).toBe(to)
  })

  it.each([
    '/account/subscription',
    '/account/plans',
    '/account/places',
    '/account/places/b-42',
    '/account/payment-methods',
    '/account/billing-addresses',
    '/account/invoices',
    '/account/preferences',
    '/account/security',
    '/account/keys',
  ])('%s is an account page: signed-in, under the account menu', path => {
    const resolved = router.resolve(path)
    expect(resolved.matched.length).toBeGreaterThan(0)
    expect(resolved.meta.requiresAuth).toBe(true)
    expect(resolved.meta.isSettings, 'the account menu and its back button follow this flag').toBe(true)
  })

  it('keeps the e-mail check on the billing pages', () => {
    expect(router.resolve('/account/payment-methods').meta.requiresEmailVerification).toBe(true)
    expect(router.resolve('/account/billing-addresses').meta.requiresEmailVerification).toBe(true)
  })

  it('gives administrators every invoice inside the administration area', () => {
    const resolved = router.resolve('/admin/invoices')
    expect(resolved.matched.length).toBeGreaterThan(0)
    expect(resolved.meta.requiresAdmin).toBe(true)
  })
})
