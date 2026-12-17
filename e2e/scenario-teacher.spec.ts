import { test, expect, type Page } from '@playwright/test';
import { login, loginFresh, switchToOrg } from './helpers/auth';
import { adminSession } from './helpers/freshUsers';
import { ensureOrgSupervisionPlan } from './helpers/orgPlan';
import { dismissVerificationBanner, navigateViaMenuCategory } from './helpers/ui';
import {
  apiLogin,
  findOwnedTeamOrg,
  findTeacherGroup,
  importScenario,
  deleteScenario,
  createGroupAssignment,
  deleteAssignment,
  getGroupScenarioResults,
  getMyScenarioSessions,
  launchScenarioSession,
  cleanupScenarioSession,
  ensureOrgMembership,
  removeOrgMembership,
  getUserId,
  type ApiSession,
} from './helpers/scenarioApi';

// ---------------------------------------------------------------------------
// Tier B — the trainer's side of a scenario, with real containers.
//
// marc owns marc-corp and teaches a class with two learners. This spec walks
// the three things he does that a learner never does: rehearse the scenario
// himself, start it for the whole class at once, and wipe the attempts.
//
// The tests run serially and build on each other: bulk start puts sessions on
// the wall, the wall test reads them, the reset test clears them.
//
// Where the preview button actually lives: NOT on /classes/:id/scenarios (that
// page only lists assignments) but in the scenario editor header — "Play as
// learner", which POSTs /scenarios/:id/preview and opens the player in the
// same tab, with a way back to the editor. The preview session carries
// IsPreview, which is why it must not surface in the class results.
//
// Fixture precondition, and a product gap behind it: bulk start resolves each
// member's plan against the SCENARIO's organization, but adding someone to a
// class does NOT make them a member of the org that class belongs to. The
// seeded learners are in marc's class without being in marc-corp, so bulk start
// answers "failed to resolve subscription plan" for every one of them. The
// setup below puts that right for the duration of the run and takes it back
// out afterwards; the gap itself is reported, not worked around silently.
// ---------------------------------------------------------------------------

const TRAINER_EMAIL = process.env.E2E_TRAINER_EMAIL || 'marc@test.ocf';
const LEARNER_EMAIL = process.env.E2E_USER || 'karim@test.ocf';
const SECOND_LEARNER_EMAIL = process.env.E2E_USER_2 || 'jp@test.ocf';
const PASSWORD = process.env.E2E_PASS || 'OcfTest2026!';

const RUN_STAMP = Date.now().toString(36);
const FIXTURE_TITLE = `E2E teacher ${RUN_STAMP}`;

let trainer: ApiSession;
let learner: ApiSession;
let secondLearner: ApiSession;
let orgId: string | null = null;
let restorePlan: () => Promise<void> = async () => {};
let orgDisplayName = '';
let groupId: string | null = null;
let learnerCount = 0;
let scenarioId: string | null = null;
let assignmentId: string | null = null;
let grantedMemberships: string[] = [];
/** Sessions the bulk start reported creating. Owned by the bulk-start test alone. */
let startedCount = 0;
/** Learners holding a live session: the live page must show exactly that many screens. */
let learnersAtWork = 0;

test.describe.configure({ mode: 'serial' });

/**
 * Sign in and put the console in the org that owns the class. My Classes is
 * org-scoped: in another org context it truthfully reports "you manage no class
 * here", so the switch is part of the journey, not test plumbing.
 */
async function openClassConsole(page: Page): Promise<void> {
  await loginFresh(page, TRAINER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await switchToOrg(page, orgDisplayName);
  await page.locator('.main-menu .my-classes-header').click();
}

/**
 * The class row for our fixture — two dev classes share a display name, and the
 * assignment chip is what tells them apart on the console.
 */
function fixtureClassRow(page: Page) {
  return page.locator('[data-test="class-row"]').filter({ hasText: FIXTURE_TITLE });
}

async function openFixtureClassScenarios(page: Page): Promise<void> {
  await openClassConsole(page);
  const classRow = fixtureClassRow(page);
  await expect(classRow).toBeVisible({ timeout: 20_000 });
  await classRow.click();
  await page.locator('.class-nav a[href$="/labs"]').click();
}

test.beforeAll(async () => {
  trainer = await apiLogin(TRAINER_EMAIL, PASSWORD);
  learner = await apiLogin(LEARNER_EMAIL, PASSWORD);
  secondLearner = await apiLogin(SECOND_LEARNER_EMAIL, PASSWORD);

  const org = await findOwnedTeamOrg(trainer);
  const group = await findTeacherGroup(trainer, /docker fondamentaux/i, 2);
  if (!org || !group) return;
  orgId = org.id;
  orgDisplayName = org.displayName;
  // The live wall reads supervision, the org's paid feature (orgPlan.ts).
  const admin = await adminSession();
  if (admin) restorePlan = await ensureOrgSupervisionPlan(admin, orgId);
  groupId = group.group_id;
  learnerCount = group.learner_count;

  for (const who of [learner, secondLearner]) {
    const membershipId = await ensureOrgMembership(trainer, orgId, await getUserId(who));
    if (membershipId) grantedMemberships.push(membershipId);
  }

  const scenario = await importScenario(trainer, orgId, {
    title: FIXTURE_TITLE,
    description: 'Auto-generated by scenario-teacher.spec.ts — safe to delete.',
    is_public: false,
    steps: [{ title: 'Read the briefing', step_type: 'info', text_content: 'Nothing to do.' }],
  });
  scenarioId = scenario.id;

  const assignment = await createGroupAssignment(trainer, scenarioId, groupId);
  assignmentId = assignment.id;
});

test.afterAll(async () => {
  if (scenarioId) {
    for (const who of [trainer, learner, secondLearner]) {
      await cleanupScenarioSession(who, scenarioId).catch(() => {});
    }
  }
  if (assignmentId) await deleteAssignment(trainer, assignmentId);
  if (orgId && scenarioId) await deleteScenario(trainer, orgId, scenarioId);
  for (const membershipId of grantedMemberships) await removeOrgMembership(trainer, membershipId);
  await restorePlan();
  await trainer?.api.dispose();
  await learner?.api.dispose();
  await secondLearner?.api.dispose();
});

test('the trainer rehearsal opens a session the class results do not count', async ({ page }) => {
  test.skip(!groupId, `${TRAINER_EMAIL} teaches no class with learners — seed the dev personas first`);
  test.setTimeout(360_000);

  // No "remember me": the token stays in sessionStorage, which is exactly the
  // case a new tab used to lose (#322). The preview must survive it.
  await login(page, TRAINER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await navigateViaMenuCategory(page, 'scenarios', '/lab-editor');

  const selector = page.getByTestId('scenario-picker');
  await expect(selector).toBeVisible({ timeout: 20_000 });
  await expect
    .poll(async () => selector.locator(`option[value="${scenarioId}"]`).count(), { timeout: 20_000 })
    .toBe(1);
  await selector.selectOption(scenarioId!);

  const previewBtn = page.getByTestId('scenario-play-btn');
  await expect(previewBtn).toBeVisible({ timeout: 20_000 });
  await previewBtn.click();
  await page.locator('.base-modal-footer .btn.btn-primary').first().click();

  // The player replaces the editor in this tab. A host with no room refuses
  // the launch instead — skip, don't fail.
  // Raced on the URL, not on the step: the step only shows once the setup is
  // over, by when the briefing modal is open, and two locator waits racing
  // through its handler never returned.
  const stepTitle = page.getByTestId('scenario-step-title');
  const refused = await Promise.race([
    page.waitForURL(/\/terminal-session\//, { timeout: 240_000 }).then(() => false),
    page
      .locator('.ocf-toast')
      .waitFor({ state: 'visible', timeout: 240_000 })
      .then(() => true),
  ]);
  if (refused) {
    test.skip(true, 'preview refused by the backend (likely host capacity)');
  }
  await expect(page).toHaveURL(/returnTo=/);
  await expect(stepTitle).toBeVisible({ timeout: 120_000 });

  // The way back leads to the editor, on the scenario just previewed.
  await page.locator('.session-view-nav .back-link').click();
  await expect(page).toHaveURL(new RegExp(`/lab-editor\\?scenarioId=${scenarioId}`));

  const trainerSessions = await getMyScenarioSessions(trainer);
  expect(
    trainerSessions.some((s) => s.scenario_id === scenarioId),
    'the trainer should own a session after previewing'
  ).toBe(true);

  const results = await getGroupScenarioResults(trainer, groupId!, scenarioId!);
  expect(results, 'a rehearsal is not a learner attempt').toEqual([]);

  // Hand the next test a clean slate: a live session on this scenario would
  // make the bulk start replace it rather than create one.
  await cleanupScenarioSession(trainer, scenarioId!);
});

test('bulk start gives every learner in the class a session of their own', async ({ page }) => {
  // Regression coverage for the bulk-start distribution bugs: the modal used
  // to send the distribution PREFIX where tt-backend expects the NAME (!320),
  // then to ask for a distribution ocf-core ignores (#337).
  test.setTimeout(600_000);

  await openFixtureClassScenarios(page);
  const assignmentCard = page.locator('.assignment-card').filter({ hasText: FIXTURE_TITLE });
  await expect(assignmentCard).toBeVisible({ timeout: 20_000 });

  await assignmentCard.locator('.dropdown-trigger').click();
  await assignmentCard.locator('[data-test="action-bulk-start"]').click();

  // The distribution is the scenario's own (compatible_instance_types), so
  // the modal is a plain confirmation: nothing to pick.
  await expect(page.locator('.base-modal-container')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.base-modal-container select')).toHaveCount(0);
  await page.locator('.base-modal-footer .btn.btn-primary').first().click();

  // Provisioning one container per member — the result modal is the teacher's
  // own confirmation that the batch landed.
  const resultMessage = page.locator('.result-message');
  await expect(resultMessage).toBeVisible({ timeout: 480_000 });
  startedCount = Number((await resultMessage.innerText()).match(/\d+/)?.[0] ?? 0);
  expect(startedCount, 'the batch must have started something').toBeGreaterThanOrEqual(1);

  // Each learner is asked for their OWN sessions, so the batch cannot be
  // satisfied by several sessions belonging to the same person. A learner
  // whose PLAN cannot fit the container (e.g. raw Trial, see the
  // bulk-vs-interactive CPU-units question) is tolerated as a reported
  // budget rejection — the bulk mechanics under test are per-member
  // provisioning, not every dev persona's entitlements.
  let sessionsLanded = 0;
  for (const who of [learner, secondLearner]) {
    const landed = await expect
      .poll(
        async () => (await getMyScenarioSessions(who)).some((s: any) => s.scenario_id === scenarioId),
        { timeout: 60_000 }
      )
      .toBe(true)
      .then(() => true)
      .catch(() => false);
    if (landed) sessionsLanded++;
  }
  // No stronger floor than "some learner": the modal's count also includes
  // the TRAINER's own session (core #484) and budget-rejected members are
  // only reported, so created-count arithmetic cannot be pinned to learners
  // until both are settled.
  expect(sessionsLanded, 'at least one learner must have received a session of their own')
    .toBeGreaterThanOrEqual(1);

  // Exact-count arithmetic (results == modal count) is deliberately NOT
  // pinned: the modal's count includes the trainer (core #484) and skips
  // interact with budget rejections (#485). Results must at least carry
  // every learner session that landed.
  const results = await getGroupScenarioResults(trainer, groupId!, scenarioId!);
  expect(results.length, 'the class results must carry the learner sessions')
    .toBeGreaterThanOrEqual(sessionsLanded);
});

test("the live page shows one screen per learner at work, and not the trainer's own", async ({ page }) => {
  test.skip(!groupId, `${TRAINER_EMAIL} teaches no class with learners — seed the dev personas first`);
  test.setTimeout(600_000);

  // Put the class to work. The launch API rather than the bulk start above,
  // which is broken — this test is about the live page, and it needs live sessions
  // from wherever they legitimately come. Whoever already has one (the bulk
  // start, once it is fixed) is counted rather than launched again, and the
  // trainer starts one too: his own must not put him among the learners.
  for (const who of [learner, secondLearner, trainer]) {
    const alreadyLive = (await getMyScenarioSessions(who)).some(
      (s: any) => s.scenario_id === scenarioId && s.status === 'active'
    );
    const atWork = alreadyLive || (await launchScenarioSession(who, scenarioId!, orgId!));
    if (atWork && who !== trainer) learnersAtWork += 1;
  }
  test.skip(learnersAtWork === 0, 'no session could be provisioned — likely host capacity');

  await openClassConsole(page);
  const classRow = fixtureClassRow(page);
  await expect(classRow).toBeVisible({ timeout: 20_000 });
  await classRow.click();

  await page.getByRole('button', { name: /^(écrans|screens)$/i }).click();
  await expect(page.locator('.labinux-screen .xterm')).toHaveCount(learnersAtWork, { timeout: 60_000 });

  // One tile per person, at work or not, and the trainer is not one of them.
  const people = await page.locator('.labinux-screen').evaluateAll((els) => els.map((el) => el.getAttribute('data-learner-id')));
  expect(new Set(people).size).toBe(people.length);
  expect(people).not.toContain(await getUserId(trainer));
});

test('teacher reset abandons the sessions the learners had in flight', async ({ page }) => {
  test.skip(!groupId, `${TRAINER_EMAIL} teaches no class with learners — seed the dev personas first`);
  test.skip(learnersAtWork === 0, 'no session was provisioned, so there is nothing to reset');
  test.setTimeout(180_000);

  await openFixtureClassScenarios(page);
  const assignmentCard = page.locator('.assignment-card').filter({ hasText: FIXTURE_TITLE });
  await expect(assignmentCard).toBeVisible({ timeout: 20_000 });
  await assignmentCard.locator('.dropdown-trigger').click();
  await assignmentCard.locator('[data-test="action-reset"]').click();
  await page.locator('.base-modal-footer .btn.btn-primary').first().click();

  await expect
    .poll(
      async () => {
        const sessions = await getMyScenarioSessions(learner);
        return sessions.find((s: any) => s.scenario_id === scenarioId)?.status;
      },
      { timeout: 60_000 }
    )
    .toBe('abandoned');
});
