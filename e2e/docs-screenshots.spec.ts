import { test, expect, type Browser, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { login } from './helpers/auth';
import { waitForLiveTerminal, typeInTerminal } from './helpers/xterm';
import { apiLogin } from './helpers/paymentApi';
import { DOCS_PASSWORD, LEARNERS, NETWORK_LAB_TITLE, NETWORK_LEARNER, QUIZ_LEARNER, TRAINER, ensureDocsFixture, setMachineSwitches, type DocsFixture, type LiveSet } from './helpers/docsFixture';
import { EXAMPLE_SCENARIOS } from '../src/utils/scenarioAiPrompt';

/**
 * Documentation screenshots.
 *
 * Not a test of the product — a camera pointed at it. One run writes every
 * screenshot the help pages and the pitch deck embed, in both locales, from
 * the "Université Labinux" fixture, so a UI change is followed by
 * `npm run docs:screenshots` and a commit rather than by an afternoon of
 * manual captures.
 *
 * Output: public/help/screenshots/<locale>/<name>.png, served as-is by the SPA
 * and referenced from the help pages as `/help/screenshots/{locale}/{name}.png`.
 *
 * Lives in the `docs` Playwright project, which the default `chromium` project
 * ignores: the E2E suite stays green without a fixture-bearing database.
 */

const OUT_DIR = 'public/help/screenshots';
const LOCALES = ['fr', 'en'] as const;
type Locale = (typeof LOCALES)[number];

type Persona = 'public' | 'trainer' | 'learner' | 'quiz-learner' | 'network-learner' | 'admin';

interface Screen {
  name: string;
  /** undefined = the fixture could not provide what this screen needs; it is skipped. */
  path: string | ((f: DocsFixture) => string | undefined);
  as: Persona;
  /** Pause before the shot, for pages whose data lands after networkidle. */
  settle?: number;
  fullPage?: boolean;
  /** Anything to do on the page before the shot (open a modal, pick a tab…). */
  prepare?: (page: Page) => Promise<void>;
  /** Needs running terminals: without one selected, a `SHOT=` run launches none. */
  live?: LiveSet;
  /** Photographed as on a platform whose machine switches are off. */
  machinesOff?: true;
}

const API_BASE = process.env.OCF_API_URL || 'http://localhost:8080/api/v1';
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || '1.supervisor@test.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'test';

const CREDENTIALS: Record<Exclude<Persona, 'public'>, { email: string; password: string }> = {
  trainer: { email: TRAINER.email, password: DOCS_PASSWORD },
  learner: { email: LEARNERS[0].email, password: DOCS_PASSWORD },
  'quiz-learner': { email: QUIZ_LEARNER.email, password: DOCS_PASSWORD },
  'network-learner': { email: NETWORK_LEARNER.email, password: DOCS_PASSWORD },
  admin: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
};

/** The lab editor, which gains each machine's settings with the machine switches: the help shows the one its reader has. */
const EDITOR_SCREENS: Screen[] = [
  { name: 'scenario-editor', path: '/lab-editor', as: 'trainer', prepare: openOwnScenario },
  {
    name: 'scenario-verify-checks',
    path: '/lab-editor',
    as: 'trainer',
    prepare: async (page) => {
      await openOwnScenario(page);
      await page.locator('#tab-verify').click();
      await page.getByTestId('verify-template-menu').click();
      await page.waitForTimeout(500);
    },
  },
  {
    name: 'scenario-step-library',
    path: '/lab-editor',
    as: 'trainer',
    prepare: async (page) => {
      await openOwnScenario(page);
      await page.getByTestId('rail-strip-library').click();
      await page.locator('[data-testid^="step-library-scenario-"]', { hasText: /gameshell/i }).first().click();
      const picks = page.locator('[data-testid^="step-library-pick-"]');
      await picks.nth(1).waitFor({ state: 'visible', timeout: 10_000 });
      await picks.nth(1).check();
      await picks.nth(2).check();
      await page.locator('[data-testid^="step-library-preview-"]').nth(2).click();
      await page.waitForTimeout(800);
    },
  },
];

const SCREENS: Screen[] = [
  // Public
  { name: 'login', path: '/login', as: 'public' },
  { name: 'register', path: '/register', as: 'public' },

  // Trainer — day-to-day
  // The class first: its terminals go quiet a couple of minutes after the warm-up.
  { name: 'my-classes', path: '/my-classes', as: 'trainer' },
  { name: 'class-live', path: (f) => `/classes/${f.classId}/live`, as: 'trainer', fullPage: true, live: 'class' },
  { name: 'class-wall', path: (f) => `/classes/${f.classId}/live?view=wall`, as: 'trainer', settle: 4_000, fullPage: true, live: 'class' },
  { name: 'class-members', path: (f) => `/classes/${f.classId}/members`, as: 'trainer' },
  {
    name: 'class-scenarios',
    path: (f) => `/classes/${f.classId}/labs`,
    as: 'trainer',
    // One of the labs under a course; the next language finds it there.
    prepare: async (page) => {
      if (await page.getByTestId('rename-course').count()) return;
      await page.getByTestId('new-course').click();
      await page.locator('#labinux-course-name').fill('Linux');
      await page.locator('.labinux-course-lab').first().click();
      await page.getByTestId('save-course').click();
      await page.getByTestId('rename-course').waitFor();
    },
  },
  {
    name: 'class-analytics',
    path: (f) => `/classes/${f.classId}/analytics`,
    as: 'trainer',
    settle: 2_500,
    // The per-scenario analytics calls occasionally fail on a busy dev stack; the page offers a retry.
    prepare: async (page) => {
      const retry = page.getByRole('button', { name: /réessayer|retry/i });
      if (await retry.isVisible().catch(() => false)) {
        await retry.click();
        await page.waitForTimeout(2_500);
      }
    },
  },
  { name: 'class-settings', path: (f) => `/classes/${f.classId}/settings`, as: 'trainer' },
  { name: 'terminal-sessions', path: '/terminal-sessions', as: 'trainer' },
  { name: 'my-machines', path: '/my-machines', as: 'trainer', fullPage: true },
  {
    name: 'terminal-advanced-options',
    path: '/my-machines',
    as: 'trainer',
    fullPage: true,
    prepare: async (page) => {
      await page.locator('.collapsible-header', { hasText: /options avanc|advanced options/i }).first().click();
    },
  },
  {
    // The session was started with the network feature, so the chip is unlocked;
    // exposing a port here is exactly what a learner does to show a web app.
    name: 'terminal-exposed-port',
    live: 'class',
    path: (f) => f.trainerTerminalId && `/terminal-session/${f.trainerTerminalId}`,
    as: 'trainer',
    prepare: async (page) => {
      await acknowledgeRecordingNotice(page);
      await waitForLiveTerminal(page, 30_000)
        .then(() => typeInTerminal(page, 'clear && perl -MIO::Socket::INET -e \'$s=IO::Socket::INET->new(LocalPort=>8080,Listen=>5,Reuse=>1);while($c=$s->accept){print $c "HTTP/1.0 200 OK\\r\\nContent-Type: text/html\\r\\n\\r\\n<h1>Hello from my session</h1>";close $c}\' &'))
        .then(() => typeInTerminal(page, 'clear'))
        .catch(() => {});
      await page.getByTestId('exposed-ports-chip').click();
      const input = page.locator('#exposed-port-input');
      if (await input.isVisible().catch(() => false)) {
        const entries = page.locator('.exposed-port-entry');
        if ((await entries.count()) === 0) {
          await input.fill('8080');
          await page.locator('.ports-form button[type="submit"]').click();
          await entries.first().waitFor({ state: 'visible', timeout: 15_000 }).catch(() => {});
          // The success toast sits over the header; let it go before the shot.
          await page.locator('.ocf-toast').waitFor({ state: 'hidden', timeout: 8_000 }).catch(() => {});
        }
      }
      await acknowledgeRecordingNotice(page);
      await page.waitForTimeout(500);
    },
  },
  {
    name: 'terminal-session',
    live: 'class',
    path: (f) => f.trainerTerminalId && `/terminal-session/${f.trainerTerminalId}`,
    as: 'trainer',
    prepare: async (page) => {
      await acknowledgeRecordingNotice(page);
      await waitForLiveTerminal(page, 30_000)
        .then(() => typeInTerminal(page, 'clear && cat /etc/os-release | head -3 && nproc && free -h'))
        .catch(() => {});
      await page.waitForTimeout(800);
    },
  },
  ...EDITOR_SCREENS.map((s) => ({ ...s, machinesOff: true as const })),
  ...EDITOR_SCREENS.map((s) => ({ ...s, name: `${s.name}-machines` })),
  { name: 'scenario-ai-create', path: '/lab-editor', as: 'trainer', prepare: (page) => openAiCreate(page) },
  {
    name: 'scenario-ai-prompt',
    path: '/lab-editor',
    as: 'trainer',
    prepare: async (page) => {
      await openAiCreate(page);
      await page.getByTestId('scenario-ai-next').click();
      await page.getByTestId('scenario-ai-step-prompt').waitFor({ timeout: 10_000 });
    },
  },
  {
    name: 'my-machines-template',
    path: '/my-machines',
    as: 'trainer',
    settle: 2_000,
    prepare: async (page) => {
      await page.getByTestId('ready-machines').locator('.labinux-machine-tile').first().click();
    },
  },
  {
    // A copy of the public router: the same form as a new template's, filled in.
    name: 'machine-template-editor',
    path: (f) => f.routerTemplateId && `/machine-templates/new?from=${f.routerTemplateId}`,
    as: 'trainer',
    prepare: async (page) => {
      await page.locator('#tab-setup').click();
      await page.waitForTimeout(800);
    },
  },
  {
    name: 'lab-network-editor',
    path: '/lab-editor',
    as: 'trainer',
    prepare: async (page) => {
      const picker = page.getByTestId('scenario-picker');
      const lab = await picker.locator('option', { hasText: NETWORK_LAB_TITLE }).first().getAttribute('value');
      await picker.selectOption(lab);
      await page.getByTestId('lab-editor-workspace').waitFor({ state: 'visible', timeout: 15_000 });
      await showNetworkDrawing(page);
    },
  },
  { name: 'scenarios-catalogue', path: '/labs', as: 'trainer', fullPage: true },
  { name: 'my-scenarios', path: '/my-labs', as: 'trainer' },
  { name: 'organizations', path: '/organizations', as: 'trainer' },
  { name: 'organization-detail', path: (f) => `/organizations/${f.orgId}`, as: 'trainer', fullPage: true },
  { name: 'organization-members', path: (f) => `/organizations/${f.orgId}?tab=members`, as: 'trainer', fullPage: true },
  {
    // The manager-only tabs are not URL-addressable before the membership has loaded; click it like a user.
    name: 'organization-scenarios',
    path: (f) => `/organizations/${f.orgId}`,
    as: 'trainer',
    prepare: async (page) => {
      await page.locator('.tabs-header .tab', { hasText: /\blabs\b/i }).click();
      await page.waitForTimeout(1_500);
    },
  },
  { name: 'organization-subscription', path: (f) => `/organizations/${f.orgId}?tab=subscription`, as: 'trainer', fullPage: true },
  { name: 'organization-import', path: (f) => `/organizations/${f.orgId}/import`, as: 'trainer', fullPage: true },
  { name: 'subscription-dashboard', path: '/subscription-dashboard', as: 'trainer', fullPage: true },
  {
    name: 'subscription-usage-panel',
    path: '/subscription-dashboard',
    as: 'trainer',
    fullPage: true,
    prepare: (page) => expandUsagePanel(page),
  },
  { name: 'subscription-plans', path: '/subscription-plans', as: 'trainer', fullPage: true },
  { name: 'invoices', path: '/invoices', as: 'trainer' },
  { name: 'settings-ssh-keys', path: '/settings/ssh-keys', as: 'trainer' },
  { name: 'settings-ui', path: '/settings/ui', as: 'trainer' },
  { name: 'settings-security', path: '/settings/security', as: 'trainer', fullPage: true },
  { name: 'settings-notifications', path: '/settings/notifications', as: 'trainer' },
  { name: 'settings-localization', path: '/settings/localization', as: 'trainer' },
  { name: 'help', path: '/help', as: 'trainer', fullPage: true },

  // Learner
  { name: 'learner-scenarios', path: '/labs', as: 'learner', fullPage: true },
  { name: 'learner-my-scenarios', path: '/my-labs', as: 'learner' },
  { name: 'learner-terminal-sessions', path: '/terminal-sessions', as: 'learner' },
  { name: 'learner-my-machines', path: '/my-machines', as: 'learner', fullPage: true },
  {
    name: 'learner-scenario-player',
    live: 'class',
    path: (f) => f.learnerTerminalId && `/terminal-session/${f.learnerTerminalId}`,
    as: 'learner',
    // GameShell opens on a briefing step, so the terminal may not be live yet:
    // a shot of the briefing is still the player. Type only if the shell answers.
    prepare: async (page) => {
      await acknowledgeRecordingNotice(page);
      // `clear` first: the liveness probe leaves its marker on screen.
      await waitForLiveTerminal(page, 20_000)
        .then(() => typeInTerminal(page, 'clear && ls -la'))
        .catch(() => {});
      await page.waitForTimeout(800);
    },
  },
  {
    // A quiz step takes the whole player; one answer picked, the way a learner is mid-quiz.
    name: 'learner-quiz',
    live: 'class',
    path: (f) => f.quizTerminalId && `/terminal-session/${f.quizTerminalId}`,
    as: 'quiz-learner',
    prepare: async (page) => {
      await acknowledgeRecordingNotice(page);
      await page.getByTestId('quiz-card').waitFor({ state: 'visible', timeout: 30_000 });
      await page.getByTestId('quiz-option').nth(1).click();
      await page.waitForTimeout(500);
    },
  },

  {
    name: 'lab-network-run',
    live: 'network',
    path: (f) => f.networkTerminalId && `/terminal-session/${f.networkTerminalId}`,
    as: 'network-learner',
    prepare: async (page) => {
      await page.getByTestId('lab-run-workspace').waitFor({ state: 'visible', timeout: 60_000 });
      await acknowledgeRecordingNotice(page);
      await showNetworkDrawing(page);
      await waitForLiveTerminal(page, 30_000);
      await typeInTerminal(page, 'clear && hostname && ip link');
      await page.waitForTimeout(800);
    },
  },

  // Platform administration
  { name: 'admin-dashboard', path: '/admin', as: 'admin', fullPage: true },
  { name: 'admin-users', path: '/admin/users', as: 'admin' },
  { name: 'admin-organizations', path: '/admin/organizations', as: 'admin' },
  { name: 'admin-scenarios', path: '/admin/labs', as: 'admin' },
  { name: 'admin-scenario-health', path: '/admin/lab-health', as: 'admin' },
  { name: 'admin-plan-health', path: '/admin/plan-health', as: 'admin' },
  { name: 'admin-subscription-plans', path: '/admin/subscription-plans', as: 'admin' },
  { name: 'admin-distribution-catalog', path: '/admin/distribution-catalog', as: 'admin', fullPage: true },
  { name: 'admin-terminal-metrics', path: '/admin/terminal-metrics', as: 'admin' },
  { name: 'admin-platform-settings', path: '/admin/platform-settings', as: 'admin', fullPage: true },
];

/**
 * Language and theme are account settings: Layout.vue applies whatever
 * /users/me/settings says after login, over anything localStorage holds. So
 * the persona is put in the right locale the way a user would — in Settings.
 */
async function setPreferences(email: string, password: string, locale: Locale): Promise<void> {
  const session = await apiLogin(email, password);
  // An imported account has no settings row until something reads them; GET creates the defaults.
  await session.api.get(`${API_BASE}/users/me/settings`, { headers: { Authorization: `Bearer ${session.token}` } });
  const res = await session.api.patch(`${API_BASE}/users/me/settings`, {
    headers: { Authorization: `Bearer ${session.token}` },
    data: { preferred_language: locale, theme: 'light' },
  });
  if (!res.ok()) throw new Error(`PATCH /users/me/settings failed for ${email}: ${res.status()}`);
  await session.api.dispose();
}

/**
 * tt-backend leaves one `su -l adventurer` shell behind per console attach and
 * never reaps it; after a dozen page loads the XS container can no longer fork
 * and every Verify fails. Until that is fixed, start the warm-up from a clean
 * container. Best effort: without incus on this machine, nothing happens.
 */
function clearStaleShells(terminalId: string): void {
  try {
    const names = execFileSync('incus', ['list', '-c', 'n', '--format', 'csv'], { encoding: 'utf-8' });
    const container = names.split('\n').find((n) => n.endsWith(terminalId));
    if (!container) return;
    // Killing the current shell makes the console hub open a fresh one later, and the
    // wall would then show an empty prompt — so only intervene when the pile is real.
    const count = Number(execFileSync('incus', ['exec', container, '--', 'sh', '-c', 'pgrep -fc "su -l adventurer" || true'], { encoding: 'utf-8' }));
    if (count <= 4) return;
    execFileSync('incus', ['exec', container, '--', 'sh', '-c', 'pkill -f "su -l adventurer"; pkill -u adventurer bash; true']);
  } catch {
    /* no incus here, or the container is gone — the warm-up will say so on its own */
  }
}

async function pageLocale(page: Page): Promise<Locale> {
  return ((await page.evaluate(() => localStorage.getItem('ocf-user-locale'))) as Locale) || 'fr';
}

/** The editor on the organization's own scenario, in the locale being photographed: editable, not a read-only platform one. */
async function openOwnScenario(page: Page): Promise<void> {
  const select = page.getByTestId('scenario-picker');
  await select.waitFor({ state: 'visible', timeout: 10_000 });
  const title = EXAMPLE_SCENARIOS[await pageLocale(page)].title;
  const value = await select.locator('option', { hasText: title }).first().getAttribute('value');
  if (value) await select.selectOption(value);
  await page.getByTestId('outline-scenario-card').waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(1_500);
}

/** A lab's network drawing, narrow enough to leave the terminal or the settings their room. */
async function showNetworkDrawing(page: Page): Promise<void> {
  const drawing = page.locator('#tab-map-drawing');
  // The editor opens the panel by itself once the lab is read; a run on a screen this wide leaves it folded.
  await drawing.waitFor({ state: 'visible', timeout: 5_000 }).catch(() => page.getByTestId('lab-run-map-fold').click());
  await drawing.click();
  await page.waitForTimeout(1_500);
}

const AI_BRIEF: Record<Locale, string> = {
  fr: "Mettre en ligne un site statique avec nginx : installer le paquet, déposer la page d'accueil, vérifier que le port 80 répond. Un drapeau caché dans les journaux pour finir.",
  en: 'Serve a static site with nginx: install the package, drop the home page, check that port 80 answers. A flag hidden in the logs to finish.',
};

/** "Create with AI", step 1 filled the way a teacher would: what to write, for whom, where. */
async function openAiCreate(page: Page): Promise<void> {
  await page.getByTestId('scenario-picker').waitFor({ state: 'visible', timeout: 10_000 });
  await page.getByTestId('scenario-import-menu').click();
  await page.getByTestId('scenario-import-menu-ai').click();
  await page.locator('#ai-description').fill(AI_BRIEF[await pageLocale(page)]);
  await page.locator('#ai-step-count').fill('4');
  await page.locator('.ocf-ai-types input[value="flag"]').check();
  const destination = page.locator('#ai-destination');
  const school = await destination.locator('option', { hasText: 'Labinux' }).first().getAttribute('value');
  if (school) await destination.selectOption(school);
  await page.waitForTimeout(500);
}

/** "My usage" is collapsed on some pages and open on others; end up open either way. */
async function expandUsagePanel(page: Page): Promise<void> {
  const limits = page.locator('[data-testid="usage-limits"]');
  if (!(await limits.isVisible().catch(() => false))) {
    await page.locator('[data-testid="terminal-usage-panel"] .collapsible-header').click();
  }
  await limits.waitFor({ state: 'visible', timeout: 10_000 }).catch(() => {});
  await page.waitForTimeout(800);
}

/**
 * Nothing here scrolls the document: the public pages scroll inside <body>,
 * the app shell inside its content pane. A full-page capture would clip both
 * to one viewport. Let every scroll container grow for the shot, then scroll
 * through the page once so the sections that reveal on scroll are revealed.
 */
async function prepareFullPage(page: Page): Promise<void> {
  await page.evaluate(() => {
    const grow = (el: HTMLElement) => {
      el.style.setProperty('overflow', 'visible', 'important');
      el.style.setProperty('height', 'auto', 'important');
      el.style.setProperty('max-height', 'none', 'important');
    };
    document.querySelectorAll<HTMLElement>('*').forEach((el) => {
      if (el.scrollTop > 0) el.scrollTop = 0;
      const { overflowY } = getComputedStyle(el);
      const isPane = el.clientHeight >= window.innerHeight / 2; // a content pane, not a card with its own scrollbar
      if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight && isPane) {
        // The pane and every ancestor that pins it to the viewport height.
        for (let node: HTMLElement | null = el; node && node !== document.body; node = node.parentElement) grow(node);
      }
    });
  });
  await page.addStyleTag({ content: 'html, body { height: auto !important; overflow: visible !important; }' });
  await page.evaluate(async () => {
    const step = window.innerHeight / 2;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(800);
}

/** The recording notice is acknowledged once per account; a documentation shot shows the terminal, not the notice. */
async function acknowledgeRecordingNotice(page: Page): Promise<void> {
  await page.locator('.recording-notice-dismiss').first().click({ timeout: 3_000 }).catch(() => {});
}

// `SHOT=class-live,class-wall npm run docs:screenshots` retakes only those screens.
const only = process.env.SHOT?.split(',').filter(Boolean);
const selected = only?.length ? SCREENS.filter((s) => only.includes(s.name)) : SCREENS;

const byPersona = new Map<Persona, Screen[]>();
for (const screen of selected) {
  byPersona.set(screen.as, [...(byPersona.get(screen.as) || []), screen]);
}

test.describe.configure({ mode: 'serial' });

let fixture: DocsFixture;

test.beforeAll(async () => {
  // Ten machines started one after the other on a cold host.
  test.setTimeout(600_000);
  fixture = await ensureDocsFixture(new Set(selected.flatMap((s) => s.live ?? [])));
});

/**
 * A class where nobody has typed anything is not a class. Two learners work
 * through the first GameShell steps the way a learner does — in the player,
 * typing in the real terminal, pressing Verify, opening a hint — so the live
 * view has positions and hint counts, and the wall has output in its tiles.
 * Runs before every trainer pass, resuming from wherever each learner is.
 */
async function warmUpLearners(browser: Browser): Promise<void> {
  for (const [index, learner] of LEARNERS.slice(0, 2).entries()) {
    const terminalId = fixture.learnerTerminalIds[index];
    if (!terminalId) continue;
    clearStaleShells(terminalId);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await login(page, learner.email, DOCS_PASSWORD);
    await page.goto(`/terminal-session/${terminalId}`, { waitUntil: 'networkidle', timeout: 30_000 });
    await acknowledgeRecordingNotice(page);
    const stepTitle = () => page.getByTestId('scenario-step-title').innerText().catch(() => '');
    await waitForLiveTerminal(page, 60_000).catch(() => {});
    if (/Adventure Begins|aventure commence/.test(await stepTitle())) {
      await typeInTerminal(page, 'ls');
      await typeInTerminal(page, 'pwd');
      await page.waitForTimeout(1_500); // let the shell finish and record its position before the check runs
      await page.getByTestId('scenario-verify-btn').click();
      await page.waitForTimeout(4_000);
    }
    if (/Climb the Tower|Grimper la tour/.test(await stepTitle())) {
      await typeInTerminal(page, 'ls');
      if (index === 1) {
        await page.getByTestId('hint-reveal-next').first().click({ timeout: 5_000 }).catch(() => {});
      }
      // The world is generated in the session's language. Short commands only:
      // a long line gets its keystrokes reordered on the way to the shell.
      await typeInTerminal(page, 'cd ~/Castle/Main_tower/*/*/* 2>/dev/null || cd ~/Chateau/*/*/*/*');
      await typeInTerminal(page, 'pwd');
      await page.waitForTimeout(1_500); // let the shell finish and record its position before the check runs
      await page.getByTestId('scenario-verify-btn').click();
      await page.waitForTimeout(4_000);
    }
    if (/Cellar|cave/i.test(await stepTitle())) {
      await typeInTerminal(page, 'cd ~/Castle/Cellar 2>/dev/null || cd ~/Chateau/Cave');
      await typeInTerminal(page, 'ls');
      await page.waitForTimeout(1_500); // let the shell finish and record its position before the check runs
      await page.getByTestId('scenario-verify-btn').click();
      await page.waitForTimeout(4_000);
    }
    // The first learner goes one step further, so the class is not on a single line.
    if (index === 0 && /Return to the World|Retour/.test(await stepTitle())) {
      await typeInTerminal(page, 'cd ~');
      await page.waitForTimeout(1_500); // let the shell finish and record its position before the check runs
      await page.getByTestId('scenario-verify-btn').click();
      await page.waitForTimeout(4_000);
    }
    // Leave the screen the way a learner would: a look around, in a few commands
    // that stay on the wall tile (about eight lines are visible there).
    await typeInTerminal(page, 'clear');
    await typeInTerminal(page, 'pwd');
    await typeInTerminal(page, 'ls');
    await typeInTerminal(page, index === 0 ? 'ls -l Chateau' : 'ls -a');
    await typeInTerminal(page, index === 0 ? 'cat .gsh_pwd' : 'whoami');
    await page.waitForTimeout(1_000);
    await context.close();
  }
}

for (const locale of LOCALES) {
  for (const [persona, screens] of byPersona) {
    test(`${locale} — ${persona} (${screens.length} screens)`, async ({ browser }) => {
      test.setTimeout(60_000 + screens.length * 30_000 + (persona === 'trainer' ? 240_000 : 0));
      // The learners' terminals go quiet a few minutes after they disconnect, so
      // the class is warmed up right before the trainer looks at it.
      if (persona === 'trainer') await warmUpLearners(browser);

      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale });
      // Both preferences are read from localStorage at boot; seeding them here
      // is what a user does once in Settings, without the round trip.
      await context.addInitScript((loc: Locale) => {
        localStorage.setItem('ocf-user-locale', loc);
        localStorage.setItem('theme', 'light');
        // By default a lab's drawing takes half the window: too wide beside a terminal in a picture.
        localStorage.setItem('lab-map-drawing-width', '360');
      }, locale);
      const page = await context.newPage();

      if (persona !== 'public') {
        const { email, password } = CREDENTIALS[persona];
        await setPreferences(email, password, locale);
        await login(page, email, password);
      }

      const failures: string[] = [];
      for (const screen of screens) {
        const path = typeof screen.path === 'function' ? screen.path(fixture) : screen.path;
        if (!path) {
          console.warn(`skipping ${screen.name}: fixture has nothing to show for it`);
          continue;
        }
        try {
          if (screen.machinesOff) await setMachineSwitches(false);
          await page.goto(path, { waitUntil: 'networkidle', timeout: 30_000 });
          await page.waitForTimeout(screen.settle ?? 1_000);
          await screen.prepare?.(page);
          if (screen.fullPage) await prepareFullPage(page);
          await page.screenshot({
            path: `${OUT_DIR}/${locale}/${screen.name}.png`,
            fullPage: screen.fullPage ?? false,
            animations: 'disabled',
          });
        } catch (e) {
          failures.push(`${screen.name} (${path}): ${(e as Error).message.split('\n')[0]}`);
        } finally {
          if (screen.machinesOff) await setMachineSwitches(true);
        }
      }
      await context.close();

      expect(failures, `screens that could not be captured:\n${failures.join('\n')}`).toEqual([]);
    });
  }
}
