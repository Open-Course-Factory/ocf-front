import { test, expect } from '@playwright/test'
import { login } from './helpers/auth'
import { dismissVerificationBanner, navigateViaMenuCategory } from './helpers/ui'
import { demoPause } from './helpers/demo'
import { apiLogin, type ApiSession } from './helpers/paymentApi'
import { deleteClassGroup, reportLeaks } from './helpers/freshUsers'

/**
 * The Classes page of an organisation (board 457; decision 9): a manager adds
 * a group to a class from its menu, opens the class to see it, and the group
 * opens the class pages under "Class › Group". A class with a group says why it
 * cannot be deleted.
 *
 * Local only: it needs a manager of an organisation that can hold classes, and
 * a core with groups inside classes (ocf-core !885). It self-skips otherwise.
 */

const MANAGER_EMAIL = process.env.E2E_TRAINER_EMAIL || 'nadia@test.ocf'
const MANAGER_PASSWORD = process.env.E2E_TRAINER_PASSWORD || 'OcfTest2026!'
const ORG_NAME = process.env.E2E_CLASSES_ORG || 'Shared Test Org'
const API_BASE = process.env.OCF_API_URL || 'http://localhost:8080/api/v1'
const STAMP = Date.now().toString(36)
const CLASS_NAME = `E2E Classe ${STAMP}`
const GROUP_NAME = `Groupe ${STAMP}`

let manager: ApiSession | null = null
let orgId = ''
let classId = ''

const headers = () => ({ Authorization: `Bearer ${manager!.token}` })

test.beforeAll(async () => {
  manager = await apiLogin(MANAGER_EMAIL, MANAGER_PASSWORD).catch(() => null)
  if (!manager) return
  const orgs = await manager.api.get(`${API_BASE}/organizations`, { headers: headers() }).then(r => r.json())
  orgId = (Array.isArray(orgs) ? orgs : orgs.data ?? []).find((o: { display_name: string }) => o.display_name === ORG_NAME)?.id ?? ''
  if (!orgId) return
  const created = await manager.api.post(`${API_BASE}/class-groups`, {
    headers: headers(),
    data: { name: `e2e-classe-${STAMP}`, display_name: CLASS_NAME, organization_id: orgId, organizationID: orgId, max_members: 20 },
  })
  if (created.ok()) classId = (await created.json()).id
})

test.afterAll(async () => {
  const leaks: string[] = []
  if (manager && classId) {
    // A class with groups cannot be deleted: its groups go first.
    const groups = await manager.api.get(`${API_BASE}/organizations/${orgId}/groups`, { headers: headers() }).then(r => r.json()).catch(() => [])
    for (const group of (groups as Array<{ id: string, parent_group_id?: string }>).filter(g => g.parent_group_id === classId)) {
      if (!(await deleteClassGroup(manager, group.id))) leaks.push(`group ${group.id}`)
    }
    if (!(await deleteClassGroup(manager, classId))) leaks.push(`class ${CLASS_NAME} (${classId})`)
  }
  reportLeaks(leaks)
  await manager?.api.dispose()
})

test('a manager adds a group to a class and opens it under the class', async ({ page }) => {
  test.skip(!manager, `could not sign in as ${MANAGER_EMAIL}: seed the dev personas first`)
  test.skip(!classId, `${MANAGER_EMAIL} cannot create a class in ${ORG_NAME} here`)
  test.setTimeout(120_000)

  await login(page, MANAGER_EMAIL, MANAGER_PASSWORD)
  await dismissVerificationBanner(page)
  await navigateViaMenuCategory(page, 'organizations', '/organizations')
  await page.getByTestId('org-card').filter({ hasText: ORG_NAME }).getByRole('link').click()
  await page.locator(`.main-nav-menu a[href="/organizations/${orgId}/classes"]`).click()

  const classRow = page.getByTestId('class-row').filter({ hasText: CLASS_NAME })
  await expect(classRow).toHaveCount(1, { timeout: 20_000 })
  await demoPause(page)

  // Ajouter un groupe, from the class's menu.
  await classRow.getByRole('button', { name: /^(Autres actions sur|More actions on) / }).click()
  await page.getByRole('menuitem').first().click()
  await page.getByTestId('group-name').fill(GROUP_NAME)
  await page.getByTestId('group-name-save').click()

  // The class now opens on its group.
  await expect(classRow).toContainText(/1 (groupe|group)/, { timeout: 20_000 })
  await classRow.getByTestId('class-fold').click()
  const groupRow = page.getByTestId('class-row').filter({ hasText: GROUP_NAME })
  await expect(groupRow).toHaveClass(/is-group/)
  await demoPause(page, 2)

  // A class with a group says why it cannot be deleted.
  await classRow.getByRole('button', { name: /^(Autres actions sur|More actions on) / }).click()
  await page.getByRole('menuitem').last().click()
  await expect(page.getByRole('alertdialog')).toContainText(/1 (groupe|group)/)
  await expect(page.getByTestId('delete-confirm')).toHaveCount(0)
  await page.keyboard.press('Escape')

  // The group has the class pages, under "Class › Group".
  await groupRow.getByRole('link', { name: GROUP_NAME }).click()
  await expect(page.locator('.crumb-current')).toHaveText(`${CLASS_NAME} › ${GROUP_NAME}`, { timeout: 20_000 })
  await expect(page.getByTestId('class-parent')).toHaveAttribute('href', `/classes/${classId}`)
})
