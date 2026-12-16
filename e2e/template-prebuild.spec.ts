import { test, expect, type Page } from '@playwright/test';
import { login } from './helpers/auth';
import { dismissVerificationBanner, navigateViaMenuCategory } from './helpers/ui';
import { apiLogin, type ApiSession } from './helpers/scenarioApi';
import { adminSession } from './helpers/freshUsers';

/**
 * A teacher follows the Prebuild of a machine template: the template's card
 * says it is prebuilt, and its editor shows each terminal server's build under
 * the test terminal, asked again while one is building, with the setup output.
 *
 * The template is real (ocf-core). Its prebuild fields and its builds route
 * are faked with page.route: the shared integration stack runs an ocf-core
 * without Prebuild (draft MR !804). The platform switch and the plan toggle
 * are turned on for the run and given back as they were. The app speaks
 * French by default.
 */

const API = process.env.OCF_API_URL || 'http://localhost:8080/api/v1';
const TEACHER_EMAIL = process.env.E2E_ORG_MANAGER_EMAIL || 'nadia@test.ocf';
const PASSWORD = process.env.E2E_PASS || 'OcfTest2026!';
const STAMP = Date.now().toString(36);
const TITLE = `E2E prebuilt cache ${STAMP}`;

let admin: ApiSession;
let teacher: ApiSession;
let planId = '';
let planToggleBefore = false;
let switchId = '';
let switchBefore = false;
let templateId = '';

const as = (session: ApiSession) => ({ Authorization: `Bearer ${session.token}` });

async function expectOk(response: { ok(): boolean, text(): Promise<string> }): Promise<void> {
  expect(response.ok(), await response.text()).toBeTruthy();
}

async function setSwitch(enabled: boolean): Promise<void> {
  await expectOk(await admin.api.patch(`${API}/features/${switchId}`, { headers: as(admin), data: { enabled } }));
}

async function setPlanToggle(enabled: boolean): Promise<void> {
  await expectOk(await admin.api.patch(`${API}/subscription-plans/${planId}`, { headers: as(admin), data: { machine_templates_enabled: enabled } }));
}

/** ocf-core's answers, as an ocf-core with Prebuild gives them for this template. */
async function fakePrebuild(page: Page, builds: () => object[]): Promise<void> {
  const prebuilt = (template: any) => template?.id === templateId
    ? { ...template, prebuild: true, builds: builds().map(({ output: _output, ...b }: any) => b) }
    : template;
  await page.route(`**/machine-templates/${templateId}/builds`, route => route.fulfill({ json: { builds: builds() } }));
  await page.route(`**/machine-templates/${templateId}`, async route => {
    const response = await route.fetch();
    await route.fulfill({ response, json: prebuilt(await response.json()) });
  });
  await page.route('**/machine-templates?**', async route => {
    const response = await route.fetch();
    const body = await response.json();
    await route.fulfill({ response, json: { ...body, data: (body.data ?? []).map(prebuilt) } });
  });
}

test.beforeAll(async () => {
  const session = await adminSession();
  expect(session, 'the platform administrator logs in').toBeTruthy();
  admin = session!;
  teacher = await apiLogin(TEACHER_EMAIL, PASSWORD);

  const orgs = await (await teacher.api.get(`${API}/organizations`, { headers: as(teacher) })).json();
  const orgId = (Array.isArray(orgs) ? orgs : orgs.data).find((o: any) => o.organization_type === 'team').id;

  const flag = (await (await admin.api.get(`${API}/features?key=machine_templates`, { headers: as(admin) })).json())
    .data.find((f: any) => f.key === 'machine_templates');
  switchId = flag.id;
  switchBefore = flag.enabled;
  await setSwitch(true);

  const features = await (await teacher.api.get(`${API}/users/me/features?organization_id=${orgId}`, { headers: as(teacher) })).json();
  planId = features.effective_features.id;
  planToggleBefore = features.effective_features.machine_templates_enabled === true;
  await setPlanToggle(true);

  const distributions = await (await teacher.api.get(`${API}/terminals/distributions`, { headers: as(teacher) })).json();
  const created = await teacher.api.post(`${API}/organizations/${orgId}/machine-templates`, {
    headers: as(teacher),
    data: {
      name: `e2e-cache-${STAMP}`, title: TITLE, kind: 'server', instance_kind: 'container',
      instance_type: distributions[0].min_size_key || 's', os_type: distributions[0].os_type || 'deb',
      compatible_instance_types: [{ instance_type: distributions[0].name, os_type: distributions[0].os_type, priority: 0 }],
      setup_script: 'apt-get install -y redis-server'
    }
  });
  await expectOk(created);
  templateId = (await created.json()).id;
});

test.afterAll(async () => {
  if (templateId) await admin.api.delete(`${API}/machine-templates/${templateId}`, { headers: as(admin) }).catch(() => {});
  if (planId) await setPlanToggle(planToggleBefore);
  if (switchId) await setSwitch(switchBefore);
});

test('a teacher follows each terminal server\'s build of a prebuilt template', async ({ page }) => {
  let builds: object[] = [
    { backend: 'main', status: 'ready' },
    { backend: 'spare', status: 'building' },
    { backend: 'old', status: 'unsupported' }
  ];
  await fakePrebuild(page, () => builds);

  await login(page, TEACHER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await navigateViaMenuCategory(page, 'machines', '/machine-templates');
  const card = page.locator('.labinux-list-row').filter({ hasText: TITLE });
  await expect(card.getByTestId('template-prebuilt')).toHaveText('Préconstruit');

  await card.getByRole('link').click();
  const panel = page.getByTestId('template-builds');
  await expect(panel.getByTestId('template-build')).toHaveCount(3);
  await expect(panel).toContainText('En construction');
  await expect(panel).toContainText('Ce serveur de terminaux ne construit pas encore les templates');

  // The spare server finishes with an error: the panel, asked again, shows it and its output.
  builds = [builds[0], { backend: 'spare', status: 'error', message: 'setup script exited with 100', output: 'E: Unable to locate package redis-server' }, builds[2]];
  await expect(panel).toContainText('setup script exited with 100', { timeout: 15_000 });
  await panel.getByTestId('template-build-output').getByText('Afficher la sortie').click();
  await expect(panel.getByTestId('template-build-output').locator('pre')).toContainText('Unable to locate package redis-server');

  // The Summary tab carries the switch and its warning.
  await page.getByRole('tab', { name: 'Récapitulatif' }).click();
  await expect(page.getByTestId('template-prebuild')).toBeChecked();
  await expect(page.getByTestId('template-prebuild-warning')).toContainText('clés SSH');
});
