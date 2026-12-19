/** The pages of an organisation's space (board 457), each with its route. */
export type OrganizationPage = 'overview' | 'members' | 'classes' | 'labs' | 'proofs' | 'plan' | 'settings'

/** The route of each page; the overview keeps the name the old tabbed page had. */
export const ORGANIZATION_PAGE_ROUTES: Record<OrganizationPage, { name: string, path: string }> = {
  overview: { name: 'OrganizationDetail', path: '' },
  members: { name: 'OrganizationMembers', path: 'members' },
  classes: { name: 'OrganizationClasses', path: 'classes' },
  labs: { name: 'OrganizationLabs', path: 'labs' },
  proofs: { name: 'OrganizationTrainingProofs', path: 'training-proofs' },
  plan: { name: 'OrganizationPlan', path: 'plan' },
  settings: { name: 'OrganizationSettings', path: 'settings' },
}

/** The path of a page of an organisation. */
export const organizationPagePath = (organizationId: string, page: OrganizationPage) =>
  ['/organizations', organizationId, ORGANIZATION_PAGE_ROUTES[page].path].filter(Boolean).join('/')
