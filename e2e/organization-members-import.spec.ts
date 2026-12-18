import { test, expect } from '@playwright/test'
import { login } from './helpers/auth'
import { dismissVerificationBanner, navigateViaMenuCategory } from './helpers/ui'
import { demoPause } from './helpers/demo'
import { apiLogin, type ApiSession } from './helpers/paymentApi'
import {
  adminSession,
  buildLearnersCsv,
  deleteOrganization,
  deleteUsersByEmail,
  freshUser,
  reportLeaks,
} from './helpers/freshUsers'

/**
 * The import is a dialog of Membres now (board 457, decision 4): an owner
 * reaches it from the organisation's menu, Labinux checks the file first, then
 * imports it, and the people appear in the member list. The class picked in the
 * dialog is covered by the unit tests: a new organisation holds none yet.
 *
 * Local only, like the rest of the org suite: the owner's plan must allow
 * organisations, and the spec self-skips otherwise.
 */

const OWNER_EMAIL = process.env.E2E_TRAINER_EMAIL || 'nadia@test.ocf'
const OWNER_PASSWORD = process.env.E2E_TRAINER_PASSWORD || 'OcfTest2026!'
const API_BASE = process.env.OCF_API_URL || 'http://localhost:8080/api/v1'
const STAMP = Date.now().toString(36)
const ORG_DISPLAY_NAME = `E2E Import ${STAMP}`
const LEARNERS = [freshUser('import', STAMP, 1), freshUser('import', STAMP, 2)]

let owner: ApiSession | null = null
let orgId = ''

test.beforeAll(async () => {
  owner = await apiLogin(OWNER_EMAIL, OWNER_PASSWORD).catch(() => null)
  if (!owner) return
  const headers = { Authorization: `Bearer ${owner.token}` }
  const org = await owner.api.post(`${API_BASE}/organizations`, { headers, data: { name: `e2e-import-${STAMP}`, display_name: ORG_DISPLAY_NAME } })
  if (org.ok()) orgId = (await org.json()).id
})

test.afterAll(async () => {
  const leaks: string[] = []
  if (owner && orgId && !(await deleteOrganization(owner, orgId))) leaks.push(`organization ${ORG_DISPLAY_NAME} (${orgId})`)
  const admin = await adminSession()
  if (admin) {
    const emails = LEARNERS.map(l => l.email)
    const deleted = await deleteUsersByEmail(admin, emails)
    leaks.push(...emails.filter(e => !deleted.includes(e)).map(e => `user ${e}`))
    await admin.api.dispose()
  }
  reportLeaks(leaks)
  await owner?.api.dispose()
})

test('an owner imports a file of learners from Membres', async ({ page }) => {
  test.skip(!owner, `could not sign in as ${OWNER_EMAIL}: seed the dev personas first`)
  test.skip(!orgId, `${OWNER_EMAIL}'s plan does not allow creating an organisation`)
  test.setTimeout(120_000)

  await login(page, OWNER_EMAIL, OWNER_PASSWORD)
  await dismissVerificationBanner(page)
  await navigateViaMenuCategory(page, 'organizations', '/organizations')

  await page.getByTestId('org-card').filter({ hasText: ORG_DISPLAY_NAME }).getByRole('link').click()
  await page.locator(`.main-nav-menu a[href="/organizations/${orgId}/members"]`).click()
  await demoPause(page)
  await page.getByTestId('members-import').click()

  await page.getByTestId('import-file').setInputFiles({
    name: 'learners.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(buildLearnersCsv(LEARNERS), 'utf-8'),
  })

  // The dry run says what the import will do before anything is created.
  await expect(page.getByTestId('import-report')).toContainText(/2/, { timeout: 60_000 })
  const confirm = page.getByTestId('import-confirm')
  await expect(confirm).toBeEnabled()
  await demoPause(page, 2)
  await confirm.click()

  const result = page.getByTestId('import-result')
  await expect(result).toBeVisible({ timeout: 60_000 })
  await expect(result.locator('.labinux-notice.is-danger')).toHaveCount(0)
  await page.locator('.base-modal-footer .labinux-btn.is-primary').click()

  for (const learner of LEARNERS) {
    const row = page.getByTestId('member-row').filter({ hasText: learner.email })
    await expect(row).toHaveCount(1, { timeout: 20_000 })
  }
})
