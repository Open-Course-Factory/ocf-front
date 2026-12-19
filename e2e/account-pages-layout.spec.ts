import { test, expect } from '@playwright/test';

/**
 * Decision 3 of #452: a form's error takes the place of the line under the
 * title, in a box of the same height, so the fields never move. The sign-in's
 * French error is the longest one shown there (three lines).
 */
test('the sign-in error leaves the fields where they were', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ocf-user-locale', 'fr'));
  await page.goto('/login');

  const email = page.getByTestId('login-email-input');
  const topBefore = (await email.boundingBox())?.y;

  await email.fill('nobody@example.com');
  await page.getByTestId('login-password-input').fill('Not-the-password-1');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('auth-error')).toBeVisible({ timeout: 15_000 });

  expect(topBefore).toBeDefined();
  expect((await email.boundingBox())?.y).toBe(topBefore);
});
