/**
 * The organisation space (board 457): one page per entry of its menu, under
 * /organizations/:id. The old tabbed page's links (?tab=…) and the old import
 * page still land on the right page; the import is now a dialog of Membres.
 */
import { describe, it, expect } from 'vitest'
import type { RouteLocationNormalized } from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'
import router from '../../src/router'
import { useOrganizationsStore } from '../../src/stores/organizations'

describe('the organisation space routes', () => {
  it.each([
    ['/organizations/org-1', 'OrganizationDetail'],
    ['/organizations/org-1/members', 'OrganizationMembers'],
    ['/organizations/org-1/classes', 'OrganizationClasses'],
    ['/organizations/org-1/labs', 'OrganizationLabs'],
    ['/organizations/org-1/training-proofs', 'OrganizationTrainingProofs'],
    ['/organizations/org-1/plan', 'OrganizationPlan'],
    ['/organizations/org-1/settings', 'OrganizationSettings'],
  ])('%s is a page of the organisation space', (path, name) => {
    const resolved = router.resolve(path)
    expect(resolved.name).toBe(name)
    expect(resolved.meta.requiresAuth).toBe(true)
    expect(resolved.meta.organizationSpace).toBe(true)
  })

  it('sends the old import page to Membres, with the import dialog open', () => {
    const resolved = router.resolve('/organizations/org-1/import')
    const target = resolved.matched[resolved.matched.length - 1]?.redirect
    const location = typeof target === 'function' ? target(resolved as never) : target
    expect(router.resolve(location as never).fullPath).toBe('/organizations/org-1/members?import=1')
  })

  it.each([
    ['members', '/organizations/org-1/members'],
    ['groups', '/organizations/org-1/classes'],
    ['scenarios', '/organizations/org-1/labs'],
    ['qualiopi', '/organizations/org-1/training-proofs'],
    ['subscription', '/organizations/org-1/plan'],
    ['settings', '/organizations/org-1/settings'],
    // Each class page shows its own sessions now (decision 5).
    ['student-sessions', '/organizations/org-1/classes'],
  ])('sends the old tab %s to its page', (tab, path) => {
    const to = router.resolve(`/organizations/org-1?tab=${tab}`) as unknown as RouteLocationNormalized
    const enter = to.matched[to.matched.length - 1].beforeEnter as (to: RouteLocationNormalized) => unknown
    expect(router.resolve(enter(to) as never).fullPath).toBe(path)
  })

  it('opens the overview itself when no tab is named', () => {
    const to = router.resolve('/organizations/org-1') as unknown as RouteLocationNormalized
    const enter = to.matched[to.matched.length - 1].beforeEnter as (to: RouteLocationNormalized) => unknown
    expect(enter(to)).toBe(true)
  })
})

// The old Groupes pages are gone: the organisation's Classes page replaces them.
describe('the old groups pages', () => {
  const redirectOf = (path: string) => {
    const resolved = router.resolve(path)
    const target = resolved.matched[resolved.matched.length - 1]?.redirect
    const location = typeof target === 'function' ? target(resolved as never) : target
    return router.resolve(location as never).fullPath
  }

  it.each(['/class-groups', '/class-groups-hierarchy', '/group-members'])('send %s to the Classes page of the organisation in use', path => {
    setActivePinia(createPinia())
    const organizations = useOrganizationsStore()
    organizations.entities.push({ id: 'org-1', name: 'o', display_name: 'O', organization_type: 'team' } as never)
    organizations.$patch({ currentOrganizationId: 'org-1' } as never)

    expect(redirectOf(path)).toBe('/organizations/org-1/classes')
  })

  it('send to Vos organisations from the personal space', () => {
    setActivePinia(createPinia())
    const organizations = useOrganizationsStore()
    organizations.entities.push({ id: 'me', name: 'me', display_name: 'Me', organization_type: 'personal' } as never)
    organizations.$patch({ currentOrganizationId: 'me' } as never)

    expect(redirectOf('/class-groups')).toBe('/organizations')
  })
})
