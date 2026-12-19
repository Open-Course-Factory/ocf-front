import { type Page, expect } from '@playwright/test';

/**
 * Log in to OCF via the /login page.
 *
 * The flow:
 *   1. Navigate to /login
 *   2. Fill email + password
 *   3. Submit (triggers window.location.href = landingPage -> full page reload)
 *   4. Wait for the authenticated app shell to appear (the account menu's toggle)
 */
export async function login(
  page: Page,
  email: string,
  password: string,
  options: { rememberMe?: boolean; redirect?: string } = {}
): Promise<void> {
  const query = options.redirect ? `?redirect=${encodeURIComponent(options.redirect)}` : '';
  await page.goto(`/login${query}`, { waitUntil: 'networkidle' });

  await closeBriefingWhenInTheWay(page);

  // Wait for the login form to be rendered
  const emailInput = page.getByTestId('login-email-input');
  await emailInput.waitFor({ state: 'visible', timeout: 15_000 });

  // Fill credentials
  await emailInput.fill(email);
  await page.getByTestId('login-password-input').fill(password);

  // Without "remember me" the token lives in sessionStorage, which a tab opened
  // by window.open(..., 'noopener') does not inherit. Tests that follow the app
  // into a second tab must tick it, exactly as a user would.
  if (options.rememberMe) {
    await page.getByTestId('login-remember-me').check();
  }

  // Small delay for Vue reactivity to process v-model bindings
  await page.waitForTimeout(300);

  // Click submit (the handler uses window.location.href which triggers a full page load)
  await page.getByTestId('login-submit').click({ force: true });

  // Wait for the authenticated app shell to load (the account menu's toggle).
  // The window.location.href redirect causes a full page reload, so we wait
  // generously for the new page to appear.
  await page.getByTestId('account-toggle').waitFor({ state: 'visible', timeout: 30_000 });

  // Wait for initial API calls to settle (organizations, features, permissions, etc.)
  await page.waitForTimeout(3_000);
}

/**
 * Log in with a clean org-selection state.
 *
 * Navigates to /login first, clears the persisted `currentOrganizationId` from
 * localStorage, then runs the standard login flow. Use this when a test relies
 * on the default-org selection logic (i.e. team org preferred over personal)
 * rather than whatever the previous test left in localStorage.
 *
 * Equivalent to:
 *   await page.goto('/login');
 *   await page.evaluate(() => localStorage.removeItem('currentOrganizationId'));
 *   await login(page, email, password);
 */
export async function loginFresh(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.evaluate(() => localStorage.removeItem('currentOrganizationId'));
  await login(page, email, password);
}

const ACCOUNT_MENU = '[data-testid="account-menu"]';
const CURRENT_ORG = '[data-testid="account-org-current"]';
const ORG_FLYOUT = '[data-testid="account-org-flyout"]';
const ACCOUNT_ORG = '[data-testid="account-org"]';

/**
 * Open the account menu (if not already open).
 */
export async function openUserMenu(page: Page): Promise<void> {
  const dropdown = page.locator(ACCOUNT_MENU);
  if (await dropdown.isVisible().catch(() => false)) {
    return;
  }
  await page.getByTestId('account-toggle').click({ force: true });
  await dropdown.waitFor({ state: 'visible', timeout: 5_000 });
}

/**
 * Close the account menu if it is open.
 */
export async function closeUserMenu(page: Page): Promise<void> {
  const dropdown = page.locator(ACCOUNT_MENU);
  if (await dropdown.isVisible().catch(() => false)) {
    // A click outside closes it.
    await page.mouse.click(10, 10);
    await dropdown.waitFor({ state: 'hidden', timeout: 3_000 });
  }
}

/**
 * Open the "switch organisation" list beside the account menu.
 * Opens the menu first if needed. Only offered with more than one organisation.
 */
export async function openOrgSwitcher(page: Page): Promise<void> {
  await openUserMenu(page);
  if (await page.locator(ORG_FLYOUT).isVisible().catch(() => false)) return;
  await page.getByTestId('account-org-switch').click();
  await page.locator(ORG_FLYOUT).waitFor({ state: 'visible', timeout: 5_000 });
}

/**
 * Switch to a specific organization by its display name.
 * Waits for the org switch to complete (API calls settle).
 */
export async function switchToOrg(page: Page, orgDisplayName: string): Promise<void> {
  await openOrgSwitcher(page);
  await page.locator(`${ACCOUNT_ORG}[data-org-name="${orgDisplayName}"]`).click();

  // Choosing closes the list and the menu.
  await page.locator(ACCOUNT_MENU).waitFor({ state: 'hidden', timeout: 5_000 });

  // Give time for the org switch side-effects (subscription refresh, permission refresh, etc.)
  await page.waitForTimeout(2_000);
}

/**
 * Get the current organization's name from the account menu's card.
 */
export async function getCurrentOrgName(page: Page): Promise<string> {
  await openUserMenu(page);
  return (await page.locator(CURRENT_ORG).getAttribute('data-org-name')) ?? '';
}

/**
 * Get the current organization's type: "personal" or "team".
 */
export async function getCurrentOrgType(page: Page): Promise<string> {
  await openUserMenu(page);
  return (await page.locator(CURRENT_ORG).getAttribute('data-org-type')) ?? '';
}

/**
 * Get the names of the organizations the switcher offers.
 */
export async function getAvailableOrgNames(page: Page): Promise<string[]> {
  await openOrgSwitcher(page);
  const names = await page.locator(ACCOUNT_ORG).evaluateAll(items => items.map(item => item.getAttribute('data-org-name') ?? ''));
  await closeUserMenu(page);
  return names;
}

/**
 * A scenario run opens on its briefing modal. Whenever it stands in the way of
 * a step, close it the way a learner would. A spec that reads the briefing
 * lifts this with page.removeLocatorHandler, then calls it again.
 */
export async function closeBriefingWhenInTheWay(page: Page): Promise<void> {
  await page.addLocatorHandler(page.getByTestId('briefing-modal'), async () => {
    // Playwright runs this once per pending wait, so two runs can race: the
    // first click closes the modal, and the second finds no button. A button
    // that is gone means the briefing is closed, which is all this wants.
    const close = page.getByTestId('briefing-close');
    await close.click({ timeout: 5_000 }).catch(async (error) => {
      if (await close.isVisible()) throw error;
    });
  });
}
