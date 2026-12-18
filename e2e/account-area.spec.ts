import { test, expect, type Page } from '@playwright/test';
import { login, openUserMenu } from './helpers/auth';
import { demoPause } from './helpers/demo';
import {
  freshUser,
  registerViaUi,
  readDatabaseValue,
  verifyEmailViaToken,
  adminSession,
  deleteUsersByEmail,
  purgeVerificationTokens,
  reportLeaks,
  FRESH_PASSWORD,
  type FreshUser,
} from './helpers/freshUsers';
import { apiLogin, getCurrentSubscription } from './helpers/paymentApi';

/**
 * The "Mon compte" area (#458, #459).
 *
 * "Mon profil" in the account menu opens Préférences, and the whole side menu
 * becomes the account's: a way back, then the subscription, billing and
 * profile pages. Mon abonnement shows a subscription whose payment failed as a
 * plan in arrears with a way to fix it; it used to say "no subscription" and
 * offer a free trial to someone already paying.
 *
 * Their own payment methods and invoices open as lists (empty for a new
 * member), not as "you cannot see this list".
 *
 * The arrears are set in the database, as Stripe's webhook would set them: a
 * test cannot make a real card fail.
 */

const STAMP = Date.now().toString(36);
const member: FreshUser = freshUser('account', STAMP);
let subscriptionId = '';

test.afterAll(async () => {
  const leaks: string[] = [];
  const admin = await adminSession();
  if (admin) {
    const deleted = await deleteUsersByEmail(admin, [member.email]);
    if (!deleted.includes(member.email)) leaks.push(`account ${member.email}`);
    await admin.api.dispose();
  } else {
    leaks.push(`account ${member.email} (no admin session to delete it)`);
  }
  purgeVerificationTokens([member.email]);
  reportLeaks(leaks);
});

const accountNav = (page: Page) => page.locator('.main-nav-menu');

async function openFromAccountNav(page: Page, path: string) {
  await demoPause(page);
  await accountNav(page).locator(`a[href="${path}"]`).click();
  await expect.poll(() => new URL(page.url()).pathname, { timeout: 15_000 }).toBe(path);
}

test('the account area: its menu, and a subscription in arrears', async ({ page }) => {
  test.setTimeout(180_000);

  await test.step('a member signs up, confirms their address and signs in', async () => {
    await registerViaUi(page, member);
    // The billing pages ask for a confirmed address.
    await verifyEmailViaToken(member.email);
    await login(page, member.email, FRESH_PASSWORD);
  });

  await test.step('"Mon profil" opens Préférences under the account menu', async () => {
    await openUserMenu(page);
    await demoPause(page);
    await page.getByTestId('account-profile').click();

    await expect.poll(() => new URL(page.url()).pathname, { timeout: 15_000 }).toBe('/account/preferences');
    await expect(page.getByTestId('account-nav-title')).toBeVisible();
    await expect(page.getByTestId('account-nav-group')).toHaveCount(3);
    await expect(page.getByTestId('prefs-status')).toBeAttached();
  });

  await test.step('their payment methods and invoices are their own, empty lists, not a refusal', async () => {
    await openFromAccountNav(page, '/account/payment-methods');
    await expect(page.getByTestId('entity-empty')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('entity-page').locator('[role="alert"]')).toHaveCount(0);

    await openFromAccountNav(page, '/account/invoices');
    await expect(page.getByTestId('entity-empty')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('entity-page').locator('[role="alert"]')).toHaveCount(0);
  });

  await test.step('Mon abonnement shows the free plan as active', async () => {
    await openFromAccountNav(page, '/account/subscription');
    await expect(page.getByTestId('subscription-plan')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('subscription-notice')).toHaveCount(0);
    await expect(page.getByTestId('no-subscription')).toHaveCount(0);
  });

  await test.step('its payment fails', async () => {
    const session = await apiLogin(member.email, FRESH_PASSWORD);
    subscriptionId = (await getCurrentSubscription(session))?.id ?? '';
    await session.api.dispose();
    // The id comes from the API, but it is spliced into SQL: refuse anything that is not a UUID.
    expect(subscriptionId).toMatch(/^[0-9a-f-]{36}$/);
    readDatabaseValue(`UPDATE user_subscriptions SET status = 'past_due', past_due_since = now() WHERE id = '${subscriptionId}'`);
  });

  await test.step('Mon abonnement says the payment is overdue and how to fix it, never "no subscription"', async () => {
    await openFromAccountNav(page, '/account/plans');
    await openFromAccountNav(page, '/account/subscription');

    await expect(page.getByTestId('subscription-plan')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('no-subscription')).toHaveCount(0);
    await expect(page.getByTestId('subscription-notice')).toBeVisible();
    await expect(page.getByTestId('subscription-notice-action')).toBeEnabled();
    await expect(page.getByTestId('subscription-state')).toHaveText(/Paiement en retard|Payment overdue/);
  });
});
