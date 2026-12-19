import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';
import {
  freshUser,
  registerViaUi,
  adminSession,
  deleteUsersByEmail,
  findUserId,
  readPasswordResetToken,
  purgePasswordResetTokens,
  purgeVerificationTokens,
  reportLeaks,
  type FreshUser,
} from './helpers/freshUsers';

/**
 * A forgotten password, from the sign-in to the sign-in (#452, boards
 * ForgotPassword and NewPassword). Dev has no mail server, so the link's
 * token is read from the table the request wrote it to, the way a test reads
 * a mailbox, and the page opens it as the mail client would.
 */

const STAMP = Date.now().toString(36);
const learner: FreshUser = freshUser('passwordreset', STAMP);
const NEW_PASSWORD = 'Reset-E2E-2026';
let learnerId: string | null = null;

test.afterAll(async () => {
  const leaks: string[] = [];
  const admin = await adminSession();

  if (admin) {
    const deleted = await deleteUsersByEmail(admin, [learner.email]);
    if (!deleted.includes(learner.email)) leaks.push(`account ${learner.email}`);
    await admin.api.dispose();
  } else {
    leaks.push(`account ${learner.email} (no admin session to delete it)`);
  }

  if (learnerId) purgePasswordResetTokens(learnerId);
  purgeVerificationTokens([learner.email]);
  reportLeaks(leaks);
});

test('a forgotten password is replaced through the link of the message', async ({ page }) => {
  test.setTimeout(120_000);

  await test.step('an account exists', async () => {
    await registerViaUi(page, learner);
    const admin = await adminSession();
    expect(admin, 'no admin session to find the new account').not.toBeNull();
    learnerId = await findUserId(admin!, learner.email);
    await admin!.api.dispose();
    expect(learnerId, 'the new account is not found').not.toBeNull();
  });

  await test.step('the sign-in leads to "Mot de passe oublié", which sends a link', async () => {
    await page.goto('/login');
    await page.getByTestId('login-forgot-password').click();
    await page.getByTestId('reset-email').fill(learner.email);
    await page.getByTestId('reset-request-submit').click();
    await expect(page.getByTestId('reset-resend')).toBeDisabled();
  });

  await test.step('the link of the message sets a new password', async () => {
    const token = readPasswordResetToken(learnerId!);
    expect(token, 'no unused reset token: did the request reach ocf-core?').not.toBe('');

    await page.goto(`/reset-password?token=${token}`);
    await page.getByTestId('new-password').fill(NEW_PASSWORD);
    await page.getByTestId('confirm-password').fill(NEW_PASSWORD);
    await page.getByTestId('reset-password-submit').click();
    await expect(page.getByTestId('reset-sign-in')).toBeVisible({ timeout: 15_000 });
  });

  await test.step('the new password signs in', async () => {
    await login(page, learner.email, NEW_PASSWORD);
  });
});
