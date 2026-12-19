import { test, expect } from '@playwright/test';
import {
  freshUser,
  registerViaUi,
  readDatabaseValue,
  adminSession,
  deleteUsersByEmail,
  purgeVerificationTokens,
  reportLeaks,
  type FreshUser,
} from './helpers/freshUsers';

/**
 * The sign-up and the email verification (#452, decisions 7 and 8).
 *
 * A created account no longer bounces to the sign-in after two seconds: it
 * says to check the mailbox and names the address. The message also holds a
 * 64-character code, which a person can paste from "Saisir le code" when the
 * link does not open where they read their mail.
 *
 * Dev has no mail server, so the code is read from the table the sign-up
 * wrote it to, the way a test reads a mailbox.
 */

const STAMP = Date.now().toString(36);
const learner: FreshUser = freshUser('accountaccess', STAMP);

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

  purgeVerificationTokens([learner.email]);
  reportLeaks(leaks);
});

test('a new account checks its address with the code of the message', async ({ page }) => {
  test.setTimeout(120_000);

  await test.step('the sign-up says to check the mailbox, and names the address', async () => {
    await registerViaUi(page, learner);
    await expect(page.getByText(learner.email)).toBeVisible();
    await expect(page.getByTestId('verify-resend')).toBeDisabled();
  });

  await test.step('the code of the message verifies the address', async () => {
    expect(learner.email, 'refusing to splice an unexpected address into SQL').toMatch(/^[a-z0-9._-]+@[a-z0-9.-]+$/i);
    const code = readDatabaseValue(
      `SELECT token FROM email_verification_tokens WHERE email = '${learner.email}' AND used_at IS NULL ` +
        `ORDER BY created_at DESC LIMIT 1;`
    );

    await page.getByTestId('verify-enter-code').click();
    await page.getByTestId('verify-code').fill(code);
    await page.getByTestId('verify-code-submit').click();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Adresse mail vérifiée|Email address verified/);
    await expect(page.getByTestId('verify-sign-in')).toBeVisible();
  });
});
