import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';
import { dismissVerificationBanner } from './helpers/ui';

/**
 * The admin monitoring and settings pages (board 460, part B): what an
 * administrator sees on arrival. Each page is reached through the login
 * page's own redirect, the way a bookmark opens it; nothing here changes a
 * setting.
 */

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || '1.supervisor@test.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'testtest';

test('the backends page says when it last refreshed and gives each backend one state', async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD, { redirect: '/admin/terminal-metrics' });
  await dismissVerificationBanner(page);

  await expect(page.getByTestId('refresh-status')).toHaveText(/^(Actualisé à|Refreshed at) \d{2}:\d{2}$/, { timeout: 20_000 });
  const states = page.getByTestId('backend-state');
  await expect(states.first()).toBeVisible();
  await expect(states.first()).toHaveText(/^(Bon|À surveiller|Critique|Hors ligne|Mesures indisponibles|Good|To watch|Critical|Offline|Measures unavailable)$/);
});

test('the security checks are a report under the page\'s own title', async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD, { redirect: '/admin/security' });
  await dismissVerificationBanner(page);

  await page.locator('#tab-checks').click();
  await expect(page.getByTestId('health-count').or(page.getByTestId('health-clear')).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('security-refresh')).toBeVisible();
  await expect(page.getByTestId('health-refresh')).toHaveCount(0);
});

test('the distributions cannot be saved until a box changes', async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD, { redirect: '/admin/distribution-catalog' });
  await dismissVerificationBanner(page);

  const save = page.getByTestId('save-button');
  await expect(save).toBeDisabled({ timeout: 20_000 });
  const first = page.locator('[data-test^="offer-"]').first();
  await first.click();
  await expect(save).toBeEnabled();
  await first.click();
  await expect(save).toBeDisabled();
  await expect(page.getByTestId('save-status')).toHaveText('');
});

test('Infrastructure opens a backend\'s Incus interface, or says why it cannot', async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD, { redirect: '/admin/infrastructure' });
  await dismissVerificationBanner(page);

  await expect(page.locator('iframe').or(page.getByTestId('infrastructure-message')).first()).toBeVisible({ timeout: 20_000 });
  // Past the loading message: the interface, or a sentence saying why it is not there.
  await expect(page.getByTestId('infrastructure-message').filter({ hasText: /Chargement|Loading/ })).toHaveCount(0, { timeout: 20_000 });
});
