import type { RouteRecordRaw } from 'vue-router'

/**
 * The "Mon compte" area: subscription, billing and profile, each page under
 * /account. `isSettings` puts a page under the account menu and makes its back
 * button return to where the user came from (Layout.vue, router guard).
 */
const account = { requiresAuth: true, isSettings: true }

export const accountRoutes: RouteRecordRaw[] = [
  { path: 'account/subscription', name: 'AccountSubscription', component: () => import('../components/Pages/AccountSubscription.vue'), meta: account },
  { path: 'account/plans', name: 'AccountPlans', component: () => import('../components/Pages/SubscriptionPlansCustomer.vue'), meta: account },
  { path: 'account/places', name: 'AccountPlaces', component: () => import('../components/Pages/AccountPlaces.vue'), meta: account },
  { path: 'account/places/:id', name: 'AccountPlace', component: () => import('../components/Pages/AccountPlace.vue'), meta: account },
  { path: 'account/payment-methods', name: 'AccountPaymentMethods', component: () => import('../components/Pages/PaymentMethods.vue'), meta: { ...account, requiresEmailVerification: true } },
  { path: 'account/billing-addresses', name: 'AccountBillingAddresses', component: () => import('../components/Pages/BillingAddresses.vue'), meta: { ...account, requiresEmailVerification: true } },
  { path: 'account/invoices', name: 'AccountInvoices', component: () => import('../components/Pages/Invoices.vue'), meta: account },
  { path: 'account/preferences', name: 'AccountPreferences', component: () => import('../components/Pages/AccountPreferences.vue'), meta: account },
  { path: 'account/security', name: 'AccountSecurity', component: () => import('../components/Pages/AccountSecurity.vue'), meta: account },
  // The return from Stripe Checkout: no account menu, the card stands alone.
  { path: 'account/checkout/:result(success|canceled)', name: 'CheckoutReturn', component: () => import('../components/Flows/CheckoutReturn.vue'), meta: { requiresAuth: true, passThrough: true } },
  { path: 'account/keys', name: 'AccountKeys', component: () => import('../components/Pages/AccountKeys.vue'), meta: account },
]

/**
 * The plans page, opened on the cheapest plan that has what the person needs
 * (SubscriptionPlansCustomer, ?highlight): servers for a lab a free plan cannot
 * run, classes for what a trainer does, authoring for the lab editor.
 */
export function plansFor(need: 'servers' | 'classes' | 'authoring') {
  return { name: 'AccountPlans', query: { highlight: need } }
}

/**
 * The paths these pages had before. Bookmarks, Stripe's return URLs of
 * checkouts already under way and dunning links still carry them, so they
 * redirect with their query; `:param` segments carry over by name.
 */
const MOVED_PATHS: Array<[from: string, to: string]> = [
  ['/subscription-dashboard', '/account/subscription'],
  ['/subscription-plans', '/account/plans'],
  ['/license-management', '/account/places'],
  ['/license-management/:id', '/account/places/:id'],
  // Buying is a dialog on the places page now; ?buy=1 opens it.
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
  ['/checkout-canceled', '/account/checkout/canceled'],
]

export const accountRedirects: RouteRecordRaw[] = MOVED_PATHS.map(([from, to]) => {
  const [path, extra] = to.split('?')
  return {
    path: from,
    redirect: route => ({
      path: path.replace(/:(\w+)/g, (_, param: string) => String(route.params[param])),
      query: { ...route.query, ...Object.fromEntries(new URLSearchParams(extra)) },
      hash: route.hash,
    }),
  }
})
