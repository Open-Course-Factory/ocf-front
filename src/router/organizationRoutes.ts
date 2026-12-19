import type { RouteLocationNormalized, RouteRecordRaw } from 'vue-router'
import { ORGANIZATION_PAGE_ROUTES, organizationPagePath, type OrganizationPage } from './organizationPages'
import { isPersonalOrganizationRecord, useOrganizationsStore } from '../stores/organizations'

/**
 * An organisation's space (board 457): one page per entry of its menu.
 * `organizationSpace` puts a page under the organisation's menu (Layout.vue).
 */
const space = { requiresAuth: true, organizationSpace: true }

const PAGES: Record<OrganizationPage, RouteRecordRaw['component']> = {
  overview: () => import('../components/Pages/OrganizationOverview.vue'),
  members: () => import('../components/Pages/OrganizationMembers.vue'),
  classes: () => import('../components/Pages/OrganizationClasses.vue'),
  labs: () => import('../components/Pages/OrganizationLabs.vue'),
  proofs: () => import('../components/Pages/OrganizationTrainingProofs.vue'),
  plan: () => import('../components/Pages/OrganizationPlan.vue'),
  settings: () => import('../components/Pages/OrganizationSettings.vue'),
}

/** The tabs of the old organisation page, and the page each one became. */
const OLD_TABS: Record<string, OrganizationPage> = {
  overview: 'overview',
  members: 'members',
  groups: 'classes',
  scenarios: 'labs',
  qualiopi: 'proofs',
  subscription: 'plan',
  settings: 'settings',
  // Each class page shows its own sessions (decision 5).
  'student-sessions': 'classes',
}

function sendOldTabToItsPage(to: RouteLocationNormalized) {
  const page = OLD_TABS[String(to.query.tab ?? '')]
  if (!page || page === 'overview') return true
  const { tab: _tab, ...query } = to.query
  return { name: ORGANIZATION_PAGE_ROUTES[page].name, params: to.params, query, hash: to.hash }
}

/**
 * Where the old Groupes pages went: the Classes page of the organisation in
 * use, or Vos organisations from the personal space, which holds no class.
 */
function classesOfCurrentOrganization() {
  const organization = useOrganizationsStore().currentOrganization
  return organization && !isPersonalOrganizationRecord(organization)
    ? organizationPagePath(organization.id, 'classes')
    : '/organizations'
}

export const organizationRoutes: RouteRecordRaw[] = [
  { path: 'organizations', name: 'Organizations', component: () => import('../components/Pages/Organizations.vue'), meta: { requiresAuth: true } },
  ...(Object.keys(PAGES) as OrganizationPage[]).map((page): RouteRecordRaw => ({
    path: ['organizations/:id', ORGANIZATION_PAGE_ROUTES[page].path].filter(Boolean).join('/'),
    name: ORGANIZATION_PAGE_ROUTES[page].name,
    component: PAGES[page],
    meta: space,
    ...(page === 'overview' ? { beforeEnter: sendOldTabToItsPage } : {}),
  })),
  // The import is a dialog of Membres now; ?import=1 opens it.
  { path: 'organizations/:id/import', redirect: to => ({ name: ORGANIZATION_PAGE_ROUTES.members.name, params: to.params, query: { ...to.query, import: '1' } }) },
  ...['class-groups', 'class-groups-hierarchy', 'group-members'].map((path): RouteRecordRaw => ({ path, redirect: classesOfCurrentOrganization })),
]
