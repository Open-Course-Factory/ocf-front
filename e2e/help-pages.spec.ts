import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';
import { dismissVerificationBanner } from './helpers/ui';

/**
 * The help as the help board draws it: one Help entry in the menu, a search
 * that finds a page without the accents, the page with its outline beside it,
 * and the breadcrumb as the only way back.
 */
test.use({ locale: 'fr-FR' });

const EMAIL = process.env.E2E_USER || 'karim@test.ocf';
const PASSWORD = process.env.E2E_PASS || 'OcfTest2026!';

test('a learner finds a help page by searching, reads it, and comes back by the breadcrumb', async ({ page }) => {
  await login(page, EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await page.getByRole('button', { name: 'FR', exact: true }).click();

  await page.getByRole('link', { name: 'Aide', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Aide' })).toBeVisible();

  await page.getByLabel("Chercher dans l'aide").fill('depannage');
  await expect(page.getByRole('status')).toHaveText('1 page trouvée');
  await page.getByRole('link', { name: 'Dépannage' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Dépannage des terminaux' })).toBeVisible();
  const outline = page.getByRole('navigation', { name: 'Sur cette page' });
  await expect(outline.getByRole('link').first()).toBeVisible();

  await page.getByRole('navigation', { name: "Fil d'Ariane" }).getByRole('link', { name: 'Aide' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Par où commencer' })).toBeVisible();
});
