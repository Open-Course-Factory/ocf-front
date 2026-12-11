import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { login } from './helpers/auth';
import { dismissVerificationBanner, navigateViaMenuCategory } from './helpers/ui';
import {
  apiLogin,
  importScenario,
  deleteScenarioById,
  cleanupScenarioSession,
  getMyScenarioSessions,
  endLocalRuns,
  type ApiSession,
} from './helpers/scenarioApi';
import { adminSession } from './helpers/freshUsers';
import { readTerminalText, typeInTerminal, waitForLiveTerminal } from './helpers/xterm';

/**
 * A lab set to run in the learner's browser, played by a learner from the real
 * Labinux pages: the platform switch on, the learner's plan allowing local
 * machines, the run boots in the tab, « Vérifier » fails then passes as the
 * learner types, and the run completes. Then the switch off: the same lab runs
 * in a container, as before local machines existed.
 *
 * The fixture has no flags and no exam: those are refused on a local machine.
 */

const API = process.env.OCF_API_URL || 'http://localhost:8080/api/v1';
const LEARNER_EMAIL = process.env.E2E_USER || 'karim@test.ocf';
const PASSWORD = process.env.E2E_PASS || 'OcfTest2026!';
const STAMP = Date.now().toString(36);
// Two copies of the same lab, both set to run in the browser: one is played with
// the switch on, the other with it off.
const TITLE_SWITCH_ON = `E2E local machine ${STAMP}`;
const TITLE_SWITCH_OFF = `E2E local machine off ${STAMP}`;
const TITLE_RELOAD = `E2E local machine reload ${STAMP}`;
const TITLE_POPOUT = `E2E local machine popout ${STAMP}`;
const TITLE_SLOW_BUILD = `E2E local machine slow build ${STAMP}`;
const TITLE_APT = `E2E local machine apt ${STAMP}`;
const TITLE_APT_OFFLINE = `E2E local machine apt offline ${STAMP}`;
const TITLE_INTERNET = `E2E local machine internet ${STAMP}`;
// A relay (local-machine-relay) started for the internet test: its image, and
// the port it listens on, on this host.
const RELAY_IMAGE = process.env.E2E_RELAY_IMAGE;
const RELAY_PORT = process.env.E2E_RELAY_PORT || '18600';

let admin: ApiSession | null = null;
let learner: ApiSession;
const scenarioIds: string[] = [];
let switchOnScenarioId = '';
let planId = '';
let planSettingBefore = 'off';
// The mirror follows the run's network, which the plan must grant.
let planNetworkBefore: boolean | undefined;

function asAdmin() {
  return { Authorization: `Bearer ${admin!.token}` };
}

// The switch as the spec found it, given back at the end: a stack someone
// is trying by hand keeps the machines it had.
let switchBefore: boolean | undefined;

async function setLocalMachinesSwitch(enabled: boolean): Promise<void> {
  const list = await admin!.api.get(`${API}/features?key=local_machines`, { headers: asAdmin() });
  const flag = (await list.json()).data.find((f: { key: string; enabled: boolean }) => f.key === 'local_machines');
  expect(flag, 'the local machines switch is seeded').toBeTruthy();
  switchBefore ??= flag.enabled;
  const res = await admin!.api.patch(`${API}/features/${flag.id}`, { headers: asAdmin(), data: { enabled } });
  expect(res.ok(), await res.text()).toBeTruthy();
}

async function setPlanNetwork(enabled: boolean): Promise<void> {
  const res = await admin!.api.patch(`${API}/subscription-plans/${planId}`, { headers: asAdmin(), data: { network_access_enabled: enabled } });
  expect(res.ok(), await res.text()).toBeTruthy();
}

async function setPlanLocalMachines(setting: string): Promise<void> {
  const res = await admin!.api.patch(`${API}/subscription-plans/${planId}`, { headers: asAdmin(), data: { local_machines: setting } });
  expect(res.ok(), await res.text()).toBeTruthy();
}

async function launch(page: Page, title: string): Promise<string> {
  await navigateViaMenuCategory(page, 'scenarios', '/labs');
  const card = page.getByTestId('scenario-card').filter({ hasText: title });
  await expect(card).toBeVisible({ timeout: 15_000 });
  await card.getByTestId('scenario-launch-btn').click();
  await page.waitForURL(/\/terminal-session\//, { timeout: 240_000 });
  return page.url().split('/terminal-session/')[1].split(/[?#]/)[0];
}

async function playTheLab(page: Page): Promise<void> {
  const stepTitle = page.getByTestId('scenario-step-title');
  await expect(stepTitle).toHaveText('Créer le fichier', { timeout: 120_000 });
  // The step's foreground script is typed as the shell opens: waited for before
  // anything else is typed, or the two lines interleave.
  await expect.poll(() => readTerminalText(page), { timeout: 120_000 }).toContain('PRET-42');
  await waitForLiveTerminal(page, 60_000);

  await page.getByTestId('scenario-verify-btn').click();
  const result = page.getByTestId('scenario-verify-result');
  await expect(result).toHaveClass(/failed/, { timeout: 60_000 });
  await expect(result.getByTestId('scenario-verify-output')).toContainText('/tmp/bonjour.txt');
  await expect(stepTitle).toHaveText('Créer le fichier');

  await typeInTerminal(page, 'echo bonjour > /tmp/bonjour.txt');
  await page.getByTestId('scenario-verify-btn').click();
  await expect(stepTitle).toHaveText('Lire le fichier', { timeout: 60_000 });

  await typeInTerminal(page, 'cat /tmp/bonjour.txt > /tmp/lu.txt');
  await page.getByTestId('scenario-verify-btn').click();
  await expect(page.getByTestId('scenario-completed')).toBeVisible({ timeout: 60_000 });
}

test.beforeAll(async () => {
  admin = await adminSession();
  learner = await apiLogin(LEARNER_EMAIL, PASSWORD);
  if (!admin) return;

  const current = await learner.api.get(`${API}/user-subscriptions/current`, { headers: { Authorization: `Bearer ${learner.token}` } });
  const subscription = await current.json();
  planId = subscription.subscription_plan_id;
  planSettingBefore = subscription.subscription_plan?.local_machines || 'off';
  planNetworkBefore = subscription.subscription_plan?.network_access_enabled;

  // A reload boots an empty machine: the step's world comes back through the
  // rebuild (its background script), the learner's own file does not.
  scenarioIds.push((await importScenario(admin, null, {
    title: TITLE_RELOAD,
    description: 'Auto-generated by local-machine.spec.ts — safe to delete.',
    is_public: true,
    machine: 'local',
    // The console runs as this uid, not as root, and without the image's sudo.
    session_user: 1000,
    steps: [{
      title: 'Garder le monde',
      step_type: 'terminal',
      text_content: 'Écrivez `moi` dans le fichier `/tmp/moi.txt`, puis cliquez sur « Vérifier ».',
      background_script: 'echo monde > /tmp/monde.txt',
      verify_script: 'test -f /tmp/monde.txt || { echo "le monde manque"; exit 1; }; grep -qx moi /tmp/moi.txt || { echo "/tmp/moi.txt manque"; exit 1; }',
    }],
  })).id);

  // Worked on from a popped-out terminal window, checked from the page.
  scenarioIds.push((await importScenario(admin, null, {
    title: TITLE_POPOUT,
    description: 'Auto-generated by local-machine.spec.ts — safe to delete.',
    is_public: true,
    machine: 'local',
    steps: [{
      title: 'Écrire depuis la fenêtre',
      step_type: 'terminal',
      text_content: 'Ouvrez le terminal dans une fenêtre séparée, puis écrivez `popup` dans `/tmp/popup.txt`.',
      background_script: 'echo monde-$((6*7)) > /tmp/monde.txt',
      verify_script: 'grep -qx popup /tmp/popup.txt || { echo "/tmp/popup.txt manque"; exit 1; }',
    }],
  })).id);

  // A package the image does not have, installed by the learner: once with
  // the network the mirror needs, once without it.
  for (const [title, required_features] of [[TITLE_APT, ['network']], [TITLE_APT_OFFLINE, []]] as [string, string[]][]) {
    scenarioIds.push((await importScenario(admin, null, {
      title,
      description: 'Auto-generated by local-machine.spec.ts — safe to delete.',
      is_public: true,
      machine: 'local',
      required_features,
      steps: [{
        title: 'Installer cowsay',
        step_type: 'terminal',
        text_content: 'Installez le paquet `cowsay` avec apt-get.',
        verify_script: 'test -x /usr/games/cowsay || { echo "cowsay manque"; exit 1; }',
      }],
    })).id);
  }

  scenarioIds.push((await importScenario(admin, null, {
    title: TITLE_INTERNET,
    description: 'Auto-generated by local-machine.spec.ts — safe to delete.',
    is_public: true,
    machine: 'local',
    machine_network: true,
    steps: [{ title: 'Sortir', step_type: 'terminal', text_content: 'Ouvrez une connexion vers example.com.' }],
  })).id);

  // A setup long enough to reload the page while it runs.
  scenarioIds.push((await importScenario(admin, null, {
    title: TITLE_SLOW_BUILD,
    description: 'Auto-generated by local-machine.spec.ts — safe to delete.',
    is_public: true,
    machine: 'local',
    setup_script: 'sleep 10; echo monde > /tmp/monde.txt',
    steps: [{
      title: 'Attendre le monde',
      step_type: 'terminal',
      text_content: 'Cliquez sur « Vérifier ».',
      verify_script: 'test -f /tmp/monde.txt || { echo "le monde manque"; exit 1; }',
    }],
  })).id);

  for (const title of [TITLE_SWITCH_ON, TITLE_SWITCH_OFF]) {
    const { id } = await importScenario(admin, null, {
      title,
      description: 'Auto-generated by local-machine.spec.ts — safe to delete.',
      is_public: true,
      machine: 'local',
      steps: [
        {
          title: 'Créer le fichier',
          step_type: 'terminal',
          text_content: 'Écrivez `bonjour` dans le fichier `/tmp/bonjour.txt`, puis cliquez sur « Vérifier ».',
          verify_script: 'grep -qx bonjour /tmp/bonjour.txt || { echo "/tmp/bonjour.txt ne contient pas bonjour"; exit 1; }',
          // Staged by the launch build while the console is held, typed when the
          // learner's shell opens.
          foreground_script: 'echo PRET-$((40+2))',
        },
        {
          title: 'Lire le fichier',
          step_type: 'terminal',
          text_content: 'Copiez le contenu de `/tmp/bonjour.txt` dans `/tmp/lu.txt`.',
          verify_script: 'cmp -s /tmp/bonjour.txt /tmp/lu.txt || { echo "/tmp/lu.txt est différent"; exit 1; }',
        },
      ],
    });
    scenarioIds.push(id);
    if (title === TITLE_SWITCH_ON) switchOnScenarioId = id;
  }
});

// One live run in the browser per learner: whatever a test leaves, ended or
// failed, must not refuse the next test's launch.
test.afterEach(async () => {
  await endLocalRuns(learner);
})

test.afterAll(async () => {
  if (admin) {
    if (switchBefore !== undefined) await setLocalMachinesSwitch(switchBefore).catch(() => {});
    if (planId) await setPlanLocalMachines(planSettingBefore).catch(() => {});
    if (planId && planNetworkBefore !== undefined) await setPlanNetwork(planNetworkBefore).catch(() => {});
    for (const id of scenarioIds) {
      await cleanupScenarioSession(learner, id).catch(() => {});
      await deleteScenarioById(admin, id);
    }
  }
  await admin?.api.dispose();
  await learner?.api.dispose();
});

test.describe.configure({ mode: 'serial' });

test('switch on, plan allowed: the lab runs in the learner\'s browser, checked through it', async ({ page }) => {
  test.skip(!admin, 'no platform admin to import the fixture — set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');
  test.setTimeout(420_000);
  await setLocalMachinesSwitch(true);
  await setPlanLocalMachines('allowed');

  await login(page, LEARNER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  const terminal = await launch(page, TITLE_SWITCH_ON);
  expect(terminal, 'a local machine names its session local-…').toMatch(/^local-/);

  await playTheLab(page);
  await page.screenshot({ path: test.info().outputPath('local-completed.png'), fullPage: true });

  await expect
    .poll(async () => (await getMyScenarioSessions(learner)).find((s: any) => s.scenario_id === switchOnScenarioId)?.status, { timeout: 30_000 })
    .toBe('completed');
});

test('a reload rebuilds the run at its step on a new machine, and a second tab stands aside', async ({ page, context }) => {
  test.skip(!admin, 'no platform admin to import the fixture — set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');
  test.setTimeout(420_000);
  await setLocalMachinesSwitch(true);
  await setPlanLocalMachines('allowed');

  await login(page, LEARNER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  const first = await launch(page, TITLE_RELOAD);
  const stepTitle = page.getByTestId('scenario-step-title');
  await expect(stepTitle).toHaveText('Garder le monde', { timeout: 120_000 });
  await expect(page.locator('.local-machine-notice')).toBeVisible();
  await waitForLiveTerminal(page, 60_000);
  await typeInTerminal(page, 'echo moi > /tmp/moi.txt');

  // The instructions' window waits for the page, then follows it to its new machine.
  const [instructions] = await Promise.all([page.waitForEvent('popup'), page.getByTestId('instructions-window-btn').click()]);
  await expect(instructions.getByTestId('scenario-step-title')).toHaveText('Garder le monde', { timeout: 30_000 });
  await page.reload();
  await expect(instructions.getByTestId('instructions-window-status')).toHaveText('La page du lab se recharge.');
  await page.waitForURL((url) => /\/terminal-session\/local-/.test(url.pathname) && !url.pathname.endsWith(first), { timeout: 120_000 });
  await expect(instructions.getByTestId('instructions-window-status')).toHaveText(TITLE_RELOAD, { timeout: 120_000 });
  await Promise.all([instructions.waitForEvent('close'), page.getByTestId('instructions-window-btn').click()]);
  await expect(stepTitle).toHaveText('Garder le monde', { timeout: 120_000 });
  await waitForLiveTerminal(page, 120_000);

  // A second tab on the run is told the first one has it. Opening the run's
  // address in a new tab is the learner's own way there: no menu leads to it,
  // and the tab shares the first one's sign-in.
  const second = await context.newPage();
  await second.goto(page.url());
  await expect(second.getByText('Ouvert dans un autre onglet')).toBeVisible({ timeout: 60_000 });
  await second.close();

  // The rebuilt machine's console is the run's user, who has no sudo.
  // (Computed markers: the typed line itself must not match.)
  await typeInTerminal(page, 'echo UID-$(id -u); sudo -n true 2>/dev/null && echo SUDO-$((1))-OUI || echo SUDO-$((0))-NON');
  await expect.poll(() => readTerminalText(page), { timeout: 30_000 }).toMatch(/SUDO-[01]-(OUI|NON)/);
  expect(await readTerminalText(page)).toContain('SUDO-0-NON');
  expect(await readTerminalText(page)).toContain('UID-1000');

  // The world was rebuilt, the learner's file is gone.
  await page.getByTestId('scenario-verify-btn').click();
  const result = page.getByTestId('scenario-verify-result');
  await expect(result).toHaveClass(/failed/, { timeout: 60_000 });
  await expect(result.getByTestId('scenario-verify-output')).toContainText('/tmp/moi.txt manque');

  await typeInTerminal(page, 'echo moi > /tmp/moi.txt');
  await page.getByTestId('scenario-verify-btn').click();
  await expect(page.getByTestId('scenario-completed')).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: test.info().outputPath('local-reload-completed.png'), fullPage: true });
});

test('a popped-out terminal works on the machine of the run page, whose instructions stay in view', async ({ page }) => {
  test.skip(!admin, 'no platform admin to import the fixture — set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');
  test.setTimeout(420_000);
  await setLocalMachinesSwitch(true);
  await setPlanLocalMachines('allowed');

  await login(page, LEARNER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await launch(page, TITLE_POPOUT);
  const stepTitle = page.getByTestId('scenario-step-title');
  await expect(stepTitle).toHaveText('Écrire depuis la fenêtre', { timeout: 120_000 });
  await waitForLiveTerminal(page, 60_000);

  // What the learner did in the page's shell is still there in the window.
  await typeInTerminal(page, 'cd /tmp; MARQUE=abc');
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByTestId('terminal-pop').first().click()]);
  await waitForLiveTerminal(popup, 60_000);
  await typeInTerminal(popup, 'echo $PWD-$MARQUE-$((1+1))');
  await expect.poll(() => readTerminalText(popup), { timeout: 30_000 }).toContain('/tmp-abc-2');
  // The window's shell is on the page's machine: it sees the step's world.
  await typeInTerminal(popup, 'cat /tmp/monde.txt; echo popup > /tmp/popup.txt; echo FAIT-$((1+1))');
  await expect.poll(() => readTerminalText(popup), { timeout: 30_000 }).toContain('FAIT-2');
  expect(await readTerminalText(popup)).toContain('monde-42');

  // The instructions stay in the page, where the check is made.
  await expect(page.getByTestId('terminal-pop-in')).toBeVisible();
  await expect(stepTitle).toHaveText('Écrire depuis la fenêtre');
  await page.getByTestId('scenario-verify-btn').click();
  await expect(page.getByTestId('scenario-completed')).toBeVisible({ timeout: 60_000 });
  await popup.screenshot({ path: test.info().outputPath('local-popout-window.png') });
  await page.screenshot({ path: test.info().outputPath('local-popout-page.png'), fullPage: true });

  await Promise.all([popup.waitForEvent('close'), page.getByTestId('terminal-pop-in').click()]);
});

test('a reload during the first build builds the run again on the new machine', async ({ page }) => {
  test.skip(!admin, 'no platform admin to import the fixture — set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');
  test.setTimeout(420_000);
  await setLocalMachinesSwitch(true);
  await setPlanLocalMachines('allowed');

  await login(page, LEARNER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  const terminal = await launch(page, TITLE_SLOW_BUILD);
  await expect(page.getByTestId('scenario-provisioning-overlay')).toBeVisible({ timeout: 60_000 });
  // Reloaded while the setup runs in the first machine (it sleeps 10 s), not
  // before the machine has started it.
  await page.waitForTimeout(6_000);

  await page.reload();
  // The same run, built from the start on the new machine: no failed setup.
  expect(page.url()).toContain(terminal);
  const stepTitle = page.getByTestId('scenario-step-title');
  await expect(stepTitle).toHaveText('Attendre le monde', { timeout: 180_000 });
  await expect(page.getByTestId('scenario-provisioning-overlay')).toBeHidden({ timeout: 180_000 });
  await page.getByTestId('scenario-verify-btn').click();
  await expect(page.getByTestId('scenario-completed')).toBeVisible({ timeout: 60_000 });
});

// Plan rule 11: the machine has no network but Debian's packages, through the
// platform's mirror (nginx.conf in production, vite here). ocf-core opens it
// while the run's world is built, and after that only when the run has the
// network: the scenario asks for it and the learner's plan grants it.
test('a learner installs a Debian package through the platform\'s mirror', async ({ page }) => {
  test.skip(!admin, 'no platform admin to import the fixture — set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');
  test.setTimeout(420_000);
  await setLocalMachinesSwitch(true);
  await setPlanLocalMachines('allowed');
  await setPlanNetwork(true);

  await login(page, LEARNER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await launch(page, TITLE_APT);
  await expect(page.getByTestId('scenario-step-title')).toHaveText('Installer cowsay', { timeout: 120_000 });
  await waitForLiveTerminal(page, 60_000);

  await typeInTerminal(page, 'apt-get update -q && apt-get install -y -q cowsay; echo APT-$((40+2))-$?');
  await expect.poll(() => readTerminalText(page), { timeout: 240_000 }).toMatch(/APT-42-\d+/);
  expect(await readTerminalText(page)).toContain('APT-42-0');

  await page.getByTestId('scenario-verify-btn').click();
  await expect(page.getByTestId('scenario-completed')).toBeVisible({ timeout: 60_000 });
});

// The same lab without the network: once its world is built, ocf-core closes
// the mirror (core f262ef1c), and apt is refused.
test('a lab without the network gets no Debian packages once it runs', async ({ page }) => {
  test.skip(!admin, 'no platform admin to import the fixture — set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');
  test.setTimeout(420_000);
  await setLocalMachinesSwitch(true);
  await setPlanLocalMachines('allowed');

  await login(page, LEARNER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  await launch(page, TITLE_APT_OFFLINE);
  await expect(page.getByTestId('scenario-step-title')).toHaveText('Installer cowsay', { timeout: 120_000 });
  await waitForLiveTerminal(page, 60_000);

  await typeInTerminal(page, 'apt-get update -q; apt-get install -y -q cowsay; echo APT-$((40+2))-$?');
  await expect.poll(() => readTerminalText(page), { timeout: 240_000 }).toMatch(/APT-42-\d+/);
  const output = await readTerminalText(page);
  expect(output).toContain('403');
  expect(output).not.toContain('APT-42-0');
});

// Design §2: a lab with the internet (machine_network) on a plan with the
// network gets its pool's relays; the relay reaches outside sites and refuses
// private addresses, and pushes what it carried to the connection log.
test('a lab with the internet reaches an outside site through the relay, and no private address', async ({ page }) => {
  test.skip(!admin, 'no platform admin to import the fixture — set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');
  test.skip(!RELAY_IMAGE, 'no relay to run — set E2E_RELAY_IMAGE to a local-machine-relay image');
  test.setTimeout(420_000);
  const publicKey = await admin!.api.get(`${API}/local-machine-relays/public-key`, { headers: asAdmin() });
  test.skip(publicKey.status() === 404, 'ocf-core has no LOCAL_MACHINE_RELAY_SIGNING_KEY');
  await setLocalMachinesSwitch(true);
  await setPlanLocalMachines('allowed');
  await setPlanNetwork(true);

  const pool = await (await admin!.api.post(`${API}/local-machine-relay-pools`, { headers: asAdmin(), data: { name: `e2e-${STAMP}`, is_default: true } })).json();
  const relay = await (await admin!.api.post(`${API}/local-machine-relays`, { headers: asAdmin(), data: { pool_id: pool.id, url: `ws://127.0.0.1:${RELAY_PORT}/` } })).json();
  const container = `e2e-relay-${STAMP}`;
  execFileSync('docker', ['run', '-d', '--rm', '--name', container, '--network', 'host',
    '-e', `RELAY_LISTEN=127.0.0.1:${RELAY_PORT}`, '-e', `RELAY_POOL_ID=${pool.id}`,
    '-e', `RELAY_CORE_URL=${new URL(API).origin}`, '-e', `RELAY_KEY=${relay.key}`,
    '-e', `RELAY_CORE_PUBLIC_KEY=${(await publicKey.json()).public_key}`, RELAY_IMAGE!]);
  try {
    await login(page, LEARNER_EMAIL, PASSWORD);
    await dismissVerificationBanner(page);
    const terminal = await launch(page, TITLE_INTERNET);
    await expect(page.getByTestId('scenario-step-title')).toHaveText('Sortir', { timeout: 120_000 });
    await waitForLiveTerminal(page, 60_000);

    // bash's /dev/tcp: no tool the image may lack. (Computed markers: the
    // typed line itself must not match.)
    await typeInTerminal(page, "exec 3<>/dev/tcp/example.com/80 && printf 'HEAD / HTTP/1.0\\r\\nHost: example.com\\r\\n\\r\\n' >&3 && head -1 <&3; echo WEB-$((40+2))");
    await expect.poll(() => readTerminalText(page), { timeout: 60_000 }).toContain('WEB-42');
    expect(await readTerminalText(page)).toMatch(/HTTP\/1\.[01] \d{3}/);

    // The machine's network stack accepts the guest's connection itself: a
    // refusal shows as a connection that never answers.
    await typeInTerminal(page, "timeout 20 bash -c \"exec 3<>/dev/tcp/10.0.0.1/80 && printf 'HEAD / HTTP/1.0\\r\\n\\r\\n' >&3 && head -1 <&3\" | grep -q HTTP && echo PRIV-$((0+1)) || echo PRIV-$((0))");
    await expect.poll(() => readTerminalText(page), { timeout: 60_000 }).toMatch(/PRIV-[01]/);
    expect(await readTerminalText(page)).toContain('PRIV-0');

    // The relay pushes its records every 30 s.
    await expect.poll(async () => {
      const res = await admin!.api.get(`${API}/local-machine-relay-connections?terminal_id=${terminal}`, { headers: asAdmin() });
      return ((await res.json()).data ?? []).map((c: { dest_name: string, dest_ip: string, verdict: string }) => `${c.dest_name || c.dest_ip} ${c.verdict}`).sort();
    }, { timeout: 90_000, intervals: [5_000] }).toEqual(expect.arrayContaining(['example.com allowed', '10.0.0.1 refused']));
  } finally {
    execFileSync('docker', ['rm', '-f', container]);
    await admin!.api.delete(`${API}/local-machine-relays/${relay.id}`, { headers: asAdmin() }).catch(() => {});
    await admin!.api.delete(`${API}/local-machine-relay-pools/${pool.id}`, { headers: asAdmin() }).catch(() => {});
  }
});

test('switch off: the same lab runs in a container, unchanged', async ({ page }) => {
  test.skip(!admin, 'no platform admin to import the fixture — set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');
  test.setTimeout(420_000);
  await setLocalMachinesSwitch(false);

  await login(page, LEARNER_EMAIL, PASSWORD);
  await dismissVerificationBanner(page);
  const terminal = await launch(page, TITLE_SWITCH_OFF);
  expect(terminal).not.toMatch(/^local-/);

  await playTheLab(page);
  await page.screenshot({ path: test.info().outputPath('incus-completed.png'), fullPage: true });
});
