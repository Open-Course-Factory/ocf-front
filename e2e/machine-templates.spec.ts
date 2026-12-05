import { test, expect, type Page, type Route } from '@playwright/test';
import { login } from './helpers/auth';
import { dismissVerificationBanner, navigateViaMenuCategory } from './helpers/ui';

/**
 * A teacher builds a machine template in the six-step wizard, then saves a
 * template that labs use and freezes the current version for them.
 *
 * ocf-core's machine template routes are not merged yet: every
 * /machine-templates call, the platform switch and the plan verdict are
 * answered here at the network layer. Login, menus and organizations are the
 * real backend's. The app speaks French by default, so do the assertions.
 */

const TEACHER_EMAIL = process.env.E2E_ORG_MANAGER_EMAIL || 'nadia@test.ocf';
const PASSWORD = process.env.E2E_PASS || 'OcfTest2026!';

const starter = {
  id: 'tpl-starter', name: 'debian-server', title: 'Debian server', kind: 'server',
  instance_kind: 'container', browser_ready: true, is_public: true, can_manage: false,
  ports: [], disks: [], instance_type: 'S', compatible_instance_types: [{ instance_type: 'debian', os_type: 'deb' }]
};
const inUse = {
  ...starter, id: 'tpl-router', name: 'frr-router', title: 'FRR router', kind: 'router',
  browser_ready: false, is_public: false, can_manage: true, organization_id: 'org-x'
};

interface Calls { created: any[]; patched: any[] }

async function fakeTemplateApi(page: Page): Promise<Calls> {
  const calls: Calls = { created: [], patched: [] };
  const stored = new Map<string, any>([[starter.id, starter], [inUse.id, inUse]]);

  // The platform switch and the plan's verdict, on top of the real answers.
  await page.route('**/api/v1/features', async (route: Route) => {
    const response = await route.fetch();
    const body = await response.json();
    const list = Array.isArray(body) ? body : body.data;
    list.push({ id: 'machine-templates-flag', key: 'machine_templates', enabled: true });
    await route.fulfill({ response, json: body });
  });
  await page.route('**/api/v1/users/me/features**', async (route: Route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), can_author_machine_templates: true } });
  });

  await page.route('**/api/v1/terminals/distributions**', route => route.fulfill({ json: [
    { name: 'debian', description: 'Debian 13', os_type: 'deb', is_global: true, prefix: 'debian', min_size_key: 'XS' }
  ] }));
  await page.route('**/api/v1/terminals/catalog-features', route => route.fulfill({ json: [
    { key: 'network', name: 'Internet access', default_enabled: false, always_available: false, sort_order: 0, min_size_key: 'S' }
  ] }));

  await page.route('**/api/v1/organizations/*/machine-templates', async route => {
    const body = route.request().postDataJSON();
    calls.created.push(body);
    stored.set('tpl-new', { ...body, id: 'tpl-new', can_manage: true });
    await route.fulfill({ status: 201, json: stored.get('tpl-new') });
  });
  await page.route(/\/api\/v1\/machine-templates(\?.*)?$/, route =>
    route.fulfill({ json: { data: [...stored.values()], totalPages: 1 } }));
  await page.route(/\/api\/v1\/machine-templates\/[^/?]+$/, async route => {
    const id = route.request().url().split('/').pop()!;
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON();
      calls.patched.push(body);
      if (id === inUse.id && !body.mode) {
        await route.fulfill({ status: 409, json: { error: { code: 'conflict', message: 'in use', details: {
          labs: [{ id: 'lab-1', name: 'static-routing', title: 'Static routing' }], other_count: 4
        } } } });
        return;
      }
      stored.set(id, { ...stored.get(id), ...body });
      await route.fulfill({ status: 204, body: '' });
      return;
    }
    await route.fulfill({ json: stored.get(id) });
  });
  return calls;
}

async function openTemplatesPage(page: Page): Promise<void> {
  await login(page, TEACHER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await navigateViaMenuCategory(page, 'scenarios', '/machine-templates');
  await expect(page.getByRole('heading', { name: 'Templates de machines' })).toBeVisible();
}

test.describe('Machine templates', () => {
  test('a teacher builds a template in six steps', async ({ page }) => {
    const calls = await fakeTemplateApi(page);
    await openTemplatesPage(page);

    await expect(page.getByTestId('template-group-public')).toContainText('Debian server');
    await page.getByTestId('template-new').click();

    // 1. Base: a container unless the author says otherwise.
    await expect(page.getByTestId('template-instance-kind').getByRole('button', { name: 'Conteneur' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('template-distribution').selectOption('debian');
    await page.getByTestId('template-kind').selectOption('storage');
    await page.getByTestId('template-name').fill('nas');
    await page.getByTestId('template-title').fill('File server');
    await page.getByTestId('template-next').click();

    // 2. Features: the smallest size follows them, read only.
    await expect(page.getByTestId('template-smallest-size')).toHaveValue('XS');
    await page.getByTestId('template-feature-network').check();
    await expect(page.getByTestId('template-smallest-size')).toHaveValue('S');
    await page.getByTestId('template-next').click();

    // 3. Storage: a block disk needs a VM, and the builder never switches on its own.
    await page.getByTestId('template-add-disk').click();
    await expect(page.getByTestId('template-disk-type-0').locator('option[value="block"]')).toBeDisabled();
    await expect(page.getByTestId('template-disk-type-0')).toContainText('Les disques bloc nécessitent une VM');
    await page.locator('#template-disk-path-0').fill('/srv/share');
    await page.getByTestId('template-next').click();

    // 4. Network, 5. Setup and test.
    await page.getByTestId('template-add-port').click();
    await page.getByTestId('template-next').click();
    await page.getByTestId('template-setup-script').fill('apt-get install -y samba');
    await page.getByTestId('template-next').click();

    // 6. Review, then save in the current organization.
    await expect(page.getByTestId('template-summary')).toContainText('File server');
    await page.getByTestId('template-save').click();

    await expect(page).toHaveURL(/\/machine-templates\/tpl-new$/);
    expect(calls.created).toHaveLength(1);
    expect(calls.created[0]).toMatchObject({
      name: 'nas', title: 'File server', kind: 'storage', instance_kind: 'container', instance_type: expect.stringMatching(/^s$/i),
      required_features: '["network"]', setup_script: 'apt-get install -y samba',
      disks: [{ name: 'disk1', size_gb: 8, type: 'filesystem', path: '/srv/share' }],
      ports: [{ name: 'eth0' }],
      compatible_instance_types: [{ instance_type: 'debian', os_type: 'deb', priority: 0 }]
    });
    // An existing template shows the same steps as tabs.
    await expect(page.getByRole('tab', { name: 'Préparation et test' })).toBeVisible();
  });

  test('saving a template labs use freezes the current version for them', async ({ page }) => {
    const calls = await fakeTemplateApi(page);
    await openTemplatesPage(page);

    await page.getByTestId('template-card-frr-router').click();
    await page.getByTestId('template-title').fill('FRR router, OSPF ready');
    await page.getByTestId('template-save').click();

    await expect(page.getByTestId('template-in-use-labs')).toContainText('Static routing');
    await expect(page.getByTestId('template-in-use-labs')).toContainText("et 4 labs dans d'autres organisations");
    await expect(page.getByTestId('template-in-use-freeze')).toBeChecked();
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).last().click();

    await expect(page.getByTestId('template-in-use-labs')).toBeHidden();
    await expect.poll(() => calls.patched.at(-1)).toMatchObject({ mode: 'freeze', title: 'FRR router, OSPF ready' });
  });
});
