import { test, expect, type Page } from '@playwright/test';
import { login, loginFresh, switchToOrg } from './helpers/auth';
import { dismissVerificationBanner, navigateViaMenuCategory } from './helpers/ui';
import { addStep, fillStepAndSave, openStep, outlineTitles, saveStep } from './helpers/scenarioEditor';
import {
  apiLogin,
  findTeacherGroup,
  getAvailableScenario,
  getMyScenarioSessions,
  deleteScenarioById,
  cleanupScenarioSession,
  organizationDisplayName,
  type ApiSession,
} from './helpers/scenarioApi';

// ---------------------------------------------------------------------------
// Tier B — everything a scenario goes through between being drawn and being
// played: nadia authors one in the editor, a learner runs it to the end, in the
// real UI on both sides and with a real container in between.
//
// How the scenario reaches the learner without the rail's "Assign to a class":
// the create-scope picker offers GROUPS as well as orgs, and a group-scoped
// creation posts to /groups/:groupId/scenarios, which creates the group's
// ScenarioAssignment for you. Authoring it into the class karim is in is
// therefore the whole distribution step — no is_public, no API call. (The
// class must be one whose org karim also belongs to; the launcher scopes
// assignments by org context.)
//
// The smoke spec covers authoring alone, without containers; this one is the
// pair of it.
//
// Last, the author uses "Test from this step" on the quiz (#346): the preview
// is built as a learner resuming there would find it, so it opens on the quiz
// rather than on the briefing.
// ---------------------------------------------------------------------------

const AUTHOR_EMAIL = process.env.E2E_ORG_MANAGER_EMAIL || 'nadia@test.ocf';
// The SECOND learner, not karim: step verification is rate-limited to 10
// requests a minute PER USER, and karim already spends that budget in the other
// Tier B specs. Running the whole suite back to back pushed him over it and this
// spec's info step silently refused to advance. jp is in the same class.
const LEARNER_EMAIL = process.env.E2E_USER_2 || 'jp@test.ocf';
const PASSWORD = process.env.E2E_PASS || 'OcfTest2026!';

const RUN_STAMP = Date.now().toString(36);
const SCENARIO_NAME = `e2e-roundtrip-${RUN_STAMP}`;
const SCENARIO_TITLE = `E2E roundtrip ${RUN_STAMP}`;
const INFO_STEP = 'Read the briefing';
const QUIZ_STEP = 'Answer the question';
const QUIZ_QUESTION = 'Which command lists files?';
const RIGHT_ANSWER = 'ls';
const WRONG_ANSWER = 'rm';
// scenarioEditor.previewFromStepConfirmBody, EN and FR: the author's UI
// language comes from their profile, not from the spec.
const FROM_STEP_COPY = /Nothing the learner would have typed is replayed\.|Rien de ce que l'apprenant aurait tapé n'est rejoué\./;

let author: ApiSession;
let learner: ApiSession;
let groupId: string | null = null;
let orgId = '';
let orgName = '';
let scenarioId: string | null = null;

test.describe.configure({ mode: 'serial' });

/** Add one multiple-choice question to the open quiz step, then save it. */
async function addQuizQuestion(page: Page): Promise<void> {
  await page.locator('#tab-questions').click();
  await page.locator('.add-question-btn').click();
  await page.locator('#q-0-text').fill(QUIZ_QUESTION);

  const options = page.locator('.option-row__input');
  await options.nth(0).fill(WRONG_ANSWER);
  await options.nth(1).fill(RIGHT_ANSWER);

  // The right answer is deliberately NOT the first option. A fresh question has
  // correct_answer = '', and the editor's `isCorrect` test is
  // `Number(correct_answer) === index`, so `Number('') === 0` renders option 1's
  // radio as already selected. Marking it is then a no-op, no change event
  // fires, and the question saves with no correct answer at all.
  const rightAnswerRow = page.locator('.option-row').nth(1);
  await rightAnswerRow.locator('input[type="radio"]').click();
  await expect(rightAnswerRow.locator('input[type="radio"]')).toBeChecked();

  await saveStep(page);
}

test.beforeAll(async () => {
  author = await apiLogin(AUTHOR_EMAIL, PASSWORD);
  learner = await apiLogin(LEARNER_EMAIL, PASSWORD);
  const group = await findTeacherGroup(author, /test class/i, 1);
  groupId = group?.group_id ?? null;
  orgId = group?.organization_id ?? '';
  if (orgId) orgName = await organizationDisplayName(author, orgId);
});

test.afterAll(async () => {
  if (scenarioId) {
    await cleanupScenarioSession(learner, scenarioId).catch(() => {});
    await cleanupScenarioSession(author, scenarioId).catch(() => {});
    await deleteScenarioById(author, scenarioId);
  }
  await author?.api.dispose();
  await learner?.api.dispose();
});

test('an author writes a scenario in the editor and hands it to their class', async ({ page }) => {
  test.skip(!groupId, `${AUTHOR_EMAIL} teaches no populated class — seed the dev personas first`);
  test.setTimeout(180_000);

  await loginFresh(page, AUTHOR_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await navigateViaMenuCategory(page, 'scenarios', '/scenario-editor');
  await page.waitForSelector('[data-testid="scenario-picker"]', { timeout: 20_000 });

  await page.getByTestId('scenario-create-btn').click();
  await page.locator('#scenario-name').fill(SCENARIO_NAME);
  await page.locator('#scenario-title').fill(SCENARIO_TITLE);
  await page.locator('#scenario-description').fill('Authored by scenario-editor-roundtrip.spec.ts.');

  // Group scope: this is what makes the scenario reach the class.
  await page.locator('#create-scope').selectOption(`group:${groupId}`);

  await page.locator('.base-modal-footer .btn.btn-primary').first().click();
  await expect(page.getByTestId('no-steps-state')).toBeVisible({ timeout: 20_000 });

  // The image the learner will get is chosen on a second pass: the create modal
  // deliberately shows only General + Content, and the Setup / Options tabs
  // appear once the scenario exists — from the outline's scenario card.
  await page.getByTestId('outline-scenario-card').click();
  await page.locator('#tab-options').click();
  await page.locator('#scenario-instance-type').selectOption('xs');
  await page.locator('#scenario-os-type').selectOption('apk');
  await page.locator('.base-modal-footer .btn.btn-primary').first().click();
  await expect(page.locator('#scenario-instance-type')).toBeHidden({ timeout: 15_000 });

  await addStep(page, 'info');
  await fillStepAndSave(page, INFO_STEP);

  await addStep(page, 'quiz');
  await page.locator('#step-title').fill(QUIZ_STEP);
  await addQuizQuestion(page);
  await expect(outlineTitles(page)).toHaveText([INFO_STEP, QUIZ_STEP]);

  // Authoring it into the class IS the handover: the learner is now offered it.
  await expect
    .poll(async () => (await getAvailableScenario(learner, SCENARIO_TITLE, orgId))?.id ?? null, {
      timeout: 60_000,
    })
    .not.toBeNull();
  scenarioId = (await getAvailableScenario(learner, SCENARIO_TITLE, orgId)).id;
});

test('the learner plays the authored scenario through to completion', async ({ page }) => {
  test.skip(!scenarioId, 'the scenario was not authored, so there is nothing to play');
  test.setTimeout(360_000);

  await login(page, LEARNER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  // The launcher lists what the CURRENT organization assigns, and a learner in
  // several team orgs lands in the first one — not necessarily the class's.
  await switchToOrg(page, orgName);
  await navigateViaMenuCategory(page, 'scenarios', '/scenarios');

  const card = page.getByTestId('scenario-card').filter({ hasText: SCENARIO_TITLE });
  await expect(card).toBeVisible({ timeout: 15_000 });
  await card.getByTestId('scenario-launch-btn').click();

  const errorToast = page.locator('.ocf-toast');
  await Promise.race([
    page.waitForURL(/\/terminal-session\//, { timeout: 240_000 }),
    errorToast.waitFor({ state: 'visible', timeout: 240_000 }),
  ]);
  if (!/\/terminal-session\//.test(page.url())) {
    test.skip(true, 'launch refused by the backend (likely host capacity)');
  }

  await expect(page.getByTestId('scenario-step-title')).toHaveText(INFO_STEP, { timeout: 60_000 });
  await page.getByTestId('scenario-info-ack').click();

  await expect(page.getByTestId('scenario-step-title')).toHaveText(QUIZ_STEP, { timeout: 30_000 });
  // The quiz takes the main area; the console docks under it as a bar that
  // opens and folds it, and the panel points to the quiz.
  await expect(page.getByTestId('quiz-elsewhere')).toBeVisible();
  const bar = page.getByTestId('quiz-terminal-bar');
  const folded = await bar.getAttribute('aria-expanded');
  const unfolded = folded === 'true' ? 'false' : 'true';
  await bar.click();
  await expect(bar).toHaveAttribute('aria-expanded', unfolded);
  await bar.click();
  await expect(bar).toHaveAttribute('aria-expanded', folded!);
  await page.getByTestId('quiz-option').filter({ hasText: RIGHT_ANSWER }).first().click();
  await page.getByTestId('quiz-validate').click();
  await page.getByTestId('quiz-confirm-submit').click();
  await expect(page.getByTestId('quiz-recorded')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('quiz-results-score')).toHaveCount(0);

  // Exam mode: the author left "show immediate feedback" off, so the learner
  // gets no grade back and the panel moves on by itself — no Finish button.
  // (The recipe spec covers the learning-mode counterpart.)
  await expect(page.getByTestId('scenario-completed')).toBeVisible({ timeout: 30_000 });
  await expect
    .poll(
      async () => {
        const sessions = await getMyScenarioSessions(learner);
        const session = sessions.find((s: any) => s.scenario_id === scenarioId);
        return session && { status: session.status, grade: session.grade, withheld: session.grade_withheld };
      },
      { timeout: 30_000 }
    )
    // An exam grade stays withheld from the learner until the teacher
    // publishes the results.
    .toEqual({ status: 'completed', grade: undefined, withheld: true });
});

test('the author tests the scenario from its second step and lands on it', async ({ page }) => {
  test.skip(!scenarioId, 'the scenario was not authored, so there is nothing to preview');
  test.setTimeout(360_000);

  await login(page, AUTHOR_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await navigateViaMenuCategory(page, 'scenarios', '/scenario-editor');
  const select = page.getByTestId('scenario-picker');
  await expect(select.locator(`option[value="${scenarioId}"]`)).toBeAttached({ timeout: 20_000 });
  await select.selectOption(scenarioId!);
  await openStep(page, QUIZ_STEP);

  await page.getByTestId('step-edit-test-from-step').click();

  // The one preview confirm modal, with the copy that says what gets built.
  const confirm = page.locator('.base-modal-container').filter({ hasText: FROM_STEP_COPY });
  await expect(confirm).toBeVisible({ timeout: 10_000 });
  await confirm.locator('.base-modal-footer .btn.btn-primary').click();

  const errorToast = page.locator('.ocf-toast');
  await Promise.race([
    page.waitForURL(/\/terminal-session\//, { timeout: 240_000 }),
    errorToast.waitFor({ state: 'visible', timeout: 240_000 }),
  ]);
  if (!/\/terminal-session\//.test(page.url())) {
    test.skip(true, 'preview refused by the backend (likely host capacity)');
  }

  // Resuming at the quiz: the briefing reads as done and is never shown.
  await expect(page.getByTestId('scenario-step-title')).toHaveText(QUIZ_STEP, { timeout: 60_000 });
});
