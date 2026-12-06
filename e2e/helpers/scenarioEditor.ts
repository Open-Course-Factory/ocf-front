import { type Page, expect } from '@playwright/test';

/**
 * Interactions with the scenario editor's outline and step form, shared by the
 * editor specs. Everything goes through what a teacher sees and clicks.
 */

export type StepType = 'terminal' | 'flag' | 'info' | 'quiz';

/**
 * Show the outline's steps. Beside a lab's machines, on a short screen, they
 * open folded to their count, as a teacher finds them.
 */
export async function unfoldOutline(page: Page): Promise<void> {
  await expect(page.getByTestId('outline-list')).toBeAttached();
  const fold = page.getByTestId('outline-fold');
  if (await fold.isVisible() && (await fold.getAttribute('aria-expanded')) === 'false') await fold.click();
}

/**
 * Add a step of `type` from the outline — at the end, or before the step
 * currently at `beforeIndex` (0-based) — and wait for its form to open.
 */
export async function addStep(page: Page, type: StepType, beforeIndex?: number): Promise<void> {
  await unfoldOutline(page);
  if (beforeIndex === undefined) {
    await page.getByTestId('outline-add-step').click();
  } else {
    // The insert target is an overlay revealed on hover, like a teacher finds it.
    await page.getByTestId(`outline-step-${beforeIndex}`).hover();
    await page.getByTestId(`outline-insert-${beforeIndex}`).click();
  }
  await page.getByTestId(`step-type-${type}`).click();
  await expect(page.getByTestId('step-editor')).toBeVisible();
}

/** Save whatever the step form holds and wait until the header says it is saved. */
export async function saveStep(page: Page): Promise<void> {
  await page.getByTestId('step-edit-save').click();
  await expect(page.getByTestId('save-state')).toHaveText(/^\s*(saved|enregistré)\s*$/i, { timeout: 15_000 });
}

/** Give the open step a title and save it. */
export async function fillStepAndSave(page: Page, title: string): Promise<void> {
  await page.locator('#step-title').fill(title);
  await saveStep(page);
}

/** The step titles as the outline lists them, in order. */
export function outlineTitles(page: Page) {
  return page.getByTestId('outline-list').locator('.ocf-outline-title');
}

/** Open the step whose outline row shows `title`. */
export async function openStep(page: Page, title: string): Promise<void> {
  await unfoldOutline(page);
  await page.getByTestId('outline-list').locator('.ocf-outline-row').filter({ hasText: title }).click();
  await expect(page.locator('#step-title')).toHaveValue(title);
}

/**
 * Settle a new lab's machine, from its settings' Options tab. With machine
 * templates off, the lab's own size and image: XS and apk, small and quick to
 * start. With them on, the lab runs on its own template, which the settings
 * show chosen: the author keeps it, as a new lab's machine.
 */
export async function settleLabMachine(page: Page): Promise<void> {
  await page.getByTestId('outline-scenario-card').click();
  await page.locator('#tab-options').click();
  const size = page.locator('#scenario-instance-type');
  const template = page.locator('#lab-template');
  await expect(size.or(template)).toBeVisible();
  if (await size.isVisible()) {
    await size.selectOption('xs');
    await page.locator('#scenario-os-type').selectOption('apk');
  } else {
    await expect(template).not.toHaveValue('');
  }
  await page.locator('.base-modal-footer .btn.btn-primary').first().click();
  await expect(size.or(template)).toBeHidden({ timeout: 15_000 });
}
