import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';
import { dismissVerificationBanner, navigateViaMenuCategory } from './helpers/ui';
import { ScenarioMock, standardSteps } from './helpers/scenarioMock';

// ---------------------------------------------------------------------------
// Tier A launch-gating suite — how the launcher renders blocked scenarios and
// how a launch's preparation behaves, against the stateful HTTP mock.
//
// The backend only ever emits block_reason 'no_distribution' and
// 'budget_exhausted' (scenarioLaunchController). The UI currently also
// handles 'plan'/'offline' which the backend never sends, and lets
// 'budget_exhausted' fall through to the "server offline" copy — a known
// front/back drift (plan §7). These specs assert what a user must always
// get: a visible, non-launchable card with an explanation — and will gain
// copy-level assertions once the drift is fixed.
// ---------------------------------------------------------------------------

const E2E_USER = process.env.E2E_USER || 'karim@test.ocf';
const E2E_PASS = process.env.E2E_PASS || 'OcfTest2026!';

test.describe('Scenario launch gating (mocked backend)', () => {
  test('no_distribution block renders an explanation and no launch button', async ({ page }) => {
    const mock = new ScenarioMock(standardSteps(), {
      launchable: false,
      block_reason: 'no_distribution',
    });
    await mock.install(page);
    await login(page, E2E_USER, E2E_PASS);
    await dismissVerificationBanner(page);
    await navigateViaMenuCategory(page, 'scenarios', '/labs');

    const card = page.getByTestId('scenario-card');
    await expect(card).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('scenario-unavailable-notice')).toBeVisible();
    await expect(page.getByTestId('scenario-launch-btn')).toHaveCount(0);
  });

  test('budget_exhausted block renders an explanation and no launch button', async ({ page }) => {
    const mock = new ScenarioMock(standardSteps(), {
      launchable: false,
      block_reason: 'budget_exhausted',
    });
    await mock.install(page);
    await login(page, E2E_USER, E2E_PASS);
    await dismissVerificationBanner(page);
    await navigateViaMenuCategory(page, 'scenarios', '/labs');

    await expect(page.getByTestId('scenario-card')).toBeVisible({ timeout: 15_000 });
    const notice = page.getByTestId('scenario-unavailable-notice');
    await expect(notice).toBeVisible();
    await expect(page.getByTestId('scenario-launch-btn')).toHaveCount(0);
    // NOTE: today this renders the "server offline" copy because the UI has
    // no budget_exhausted branch (known drift, plan §7). When the fix lands,
    // tighten this to assert budget-specific copy.
  });

  test('a launch opens the run page on its preparation, and a failed one is relaunched from there', async ({ page }) => {
    test.setTimeout(120_000);
    const mock = new ScenarioMock(standardSteps(), {
      launch: 'provision-then-failed',
      provisioningPolls: 1,
    });
    await mock.install(page);
    await login(page, E2E_USER, E2E_PASS);
    await dismissVerificationBanner(page);
    await navigateViaMenuCategory(page, 'scenarios', '/labs');

    await page.getByTestId('scenario-launch-btn').click();
    await expect(page).toHaveURL(/\/terminal-session\//, { timeout: 15_000 });
    const preparation = page.getByTestId('lab-preparation');
    await expect(preparation).toBeVisible({ timeout: 15_000 });

    // The mock's next reads end in setup_failed: the page stays on what failed.
    const retry = page.getByTestId('lab-preparation-retry');
    await expect(retry).toBeVisible({ timeout: 15_000 });
    expect(mock.sessionStatus).toBe('setup_failed');

    const launch = page.waitForRequest('**/api/v1/scenario-sessions/launch');
    await retry.click();
    expect((await launch).postDataJSON().scenario_id).toBe(mock.scenario.id);
  });

  test('the preparation shows from the click and goes on in the run page, its clock never going back', async ({ page }) => {
    test.setTimeout(120_000);
    const mock = new ScenarioMock(standardSteps(), {
      launch: 'provision-then-active',
      provisioningPolls: 2,
      launchDelayMs: 6_000,
    });
    await mock.install(page);
    await login(page, E2E_USER, E2E_PASS);
    await dismissVerificationBanner(page);
    await navigateViaMenuCategory(page, 'scenarios', '/labs');

    await page.getByTestId('scenario-launch-btn').click();
    const lines = page.getByTestId('lab-preparation-part');
    await expect(lines).toHaveCount(1, { timeout: 3_000 });
    await expect(page).toHaveURL(/\/labs/);

    const clocks: number[] = [];
    const clock = page.locator('.labinux-prep__clock');
    let onRunPage = false;
    for (let i = 0; i < 100 && !onRunPage; i++) {
      const text = await clock.textContent({ timeout: 500 }).catch(() => null);
      if (text) clocks.push(Number(text.split(':')[0]) * 60 + Number(text.split(':')[1]));
      onRunPage = /terminal-session/.test(page.url()) && text !== null;
      await page.waitForTimeout(100);
    }
    expect(onRunPage).toBe(true);
    expect(clocks).toEqual([...clocks].sort((a, b) => a - b));
    // ocf-core's own count starts later (the mock says 3 s): the click's wins.
    expect(clocks.at(-1)).toBeGreaterThanOrEqual(6);
  });

  test('cancelling a launch abandons the run and goes back to the labs', async ({ page }) => {
    test.setTimeout(120_000);
    const mock = new ScenarioMock(standardSteps(), {
      launch: 'provision-then-active',
      provisioningPolls: 100,
    });
    await mock.install(page);
    await login(page, E2E_USER, E2E_PASS);
    await dismissVerificationBanner(page);
    await navigateViaMenuCategory(page, 'scenarios', '/labs');

    await page.getByTestId('scenario-launch-btn').click();
    await expect(page).toHaveURL(/\/terminal-session\//, { timeout: 15_000 });
    await expect(page.getByTestId('lab-preparation')).toBeVisible({ timeout: 15_000 });
    await page.getByTestId('provisioning-cancel').click();
    await expect(page).toHaveURL(/\/labs/, { timeout: 15_000 });
    expect(mock.sessionStatus).toBe('abandoned');
  });

  test('a launch that succeeds opens the lab by itself', async ({ page }) => {
    test.setTimeout(120_000);
    const mock = new ScenarioMock(standardSteps(), {
      launch: 'provision-then-active',
      provisioningPolls: 1,
    });
    await mock.install(page);
    await login(page, E2E_USER, E2E_PASS);
    await dismissVerificationBanner(page);
    await navigateViaMenuCategory(page, 'scenarios', '/labs');

    await page.getByTestId('scenario-launch-btn').click();
    await expect(page.getByTestId('lab-preparation')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('lab-preparation')).toBeHidden({ timeout: 15_000 });
    await expect(page.getByTestId('scenario-step-title')).toBeVisible({ timeout: 20_000 });
    expect(mock.sessionStatus).toBe('active');
  });
});
