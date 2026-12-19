import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';

/**
 * A session opened without "remember me" lives in one tab's sessionStorage.
 * A second tab must stay signed in all the same, and signing out in one tab
 * signs out the other.
 *
 * The second tab is a fresh page of the same browser context, opened at
 * /login the way a user opens a new tab and types the address: a link opened
 * from the first tab would copy its sessionStorage and prove nothing.
 * An authenticated visitor to /login is sent on into the app.
 */

const LEARNER = { email: 'lea@test.ocf', password: 'OcfTest2026!' };

test('a second tab stays signed in, and signing out ends both', async ({ context, page }) => {
  await login(page, LEARNER.email, LEARNER.password);

  const secondTab = await context.newPage();
  await secondTab.goto('/login');

  await expect(secondTab.getByTestId('account-toggle')).toBeVisible({ timeout: 15_000 });
  await expect(secondTab.getByTestId('login-email-input')).toHaveCount(0);

  await secondTab.getByTestId('account-toggle').click();
  await secondTab.getByTestId('account-signout').click();

  await expect(page.getByTestId('login-email-input')).toBeVisible({ timeout: 15_000 });
});
