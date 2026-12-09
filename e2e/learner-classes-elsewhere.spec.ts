import { test, expect } from '@playwright/test';
import { getCurrentOrgName, closeUserMenu, loginFresh, switchToOrg } from './helpers/auth';
import { navigateViaMenuCategory } from './helpers/ui';

/**
 * A learner whose class lives in a team organization lands there, and, in an
 * organization holding none of their classes, the Labs page says where the
 * classes are and takes them there in one click.
 *
 * Fixture: lea@test.ocf, learner of "Test Class" in "Shared Test Org", who
 * also has a personal organization.
 */

const LEARNER = { email: 'lea@test.ocf', password: 'OcfTest2026!' };
const CLASS_ORG = 'Shared Test Org';

test('a learner is pointed back to the organization of their class', async ({ page }) => {
  await loginFresh(page, LEARNER.email, LEARNER.password);
  expect(await getCurrentOrgName(page)).toBe(CLASS_ORG);
  await closeUserMenu(page);

  await switchToOrg(page, 'Lea Student - Personal Organization');
  await navigateViaMenuCategory(page, 'scenarios', '/labs');

  const notice = page.locator('[data-test="classes-elsewhere"]');
  await expect(notice).toContainText(CLASS_ORG);
  await notice.locator('[data-test="classes-elsewhere-switch"]').click();

  await expect(notice).toHaveCount(0);
  expect(await getCurrentOrgName(page)).toBe(CLASS_ORG);
});
