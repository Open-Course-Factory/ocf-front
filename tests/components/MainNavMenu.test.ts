/**
 * What the sidebar offers a user, read off the mounted menu.
 *
 * The four inputs that decide it are stubbed — feature flags, the user's
 * permissions, the scenario-editor access and the classroom verdict — and the
 * rest is real: stores, i18n, the category and item components, router links.
 *
 * Route-level facts (a page's required permission, its parent entry) are in
 * tests/router/classRoutes.test.ts, which resolves the real routes.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { computed, ref } from 'vue'

const roles = ref<string[]>(['member'])
const disabledFlags = ref<string[]>([])
const permissions = ref<string[]>([])
const canAccessScenarioEditor = ref(false)
const canRunClassrooms = ref(false)
const deniedReason = ref<string | null>(null)

vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({
    createReactiveFlag: (name: string) => computed(() => !disabledFlags.value.includes(name)),
    waitForInitialization: () => Promise.resolve(),
    getCurrentActor: () => ({ roles: roles.value }),
  }),
}))
vi.mock('../../src/composables/usePermissions', () => ({
  usePermissions: () => ({ hasPermission: (name: string) => permissions.value.includes(name) }),
}))
vi.mock('../../src/composables/useScenarioEditorAccess', () => ({
  useScenarioEditorAccess: () => ({ canAccessScenarioEditor }),
}))
vi.mock('../../src/composables/useClassroomEntitlement', () => ({
  useClassroomEntitlement: () => ({ canRunClassrooms, deniedReason }),
}))

import i18n from '../../src/i18n'
import MainNavMenu from '../../src/components/Menus/MainNavMenu.vue'
import { useCurrentUserStore } from '../../src/stores/currentUser'
import { useOrganizationsStore } from '../../src/stores/organizations'
import { usePermissionsStore } from '../../src/stores/permissions'
import { useUserMembershipsStore } from '../../src/stores/userMemberships'

let pinia: Pinia

async function mountMenu({ at = '/', locale = 'en', collapsed = false } = {}) {
  i18n.global.locale.value = locale as 'en' | 'fr'
  const page = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/classes/:id/live', component: page, meta: { navParent: 'my-classes' } },
      { path: '/:anything(.*)*', component: page },
    ],
  })
  await router.push(at)
  const wrapper = mount(MainNavMenu, {
    props: { isMenuCollapsed: collapsed },
    global: { plugins: [pinia, router, i18n] },
  })
  await flushPromises()
  return wrapper
}

type Menu = Awaited<ReturnType<typeof mountMenu>>
const linkTo = (menu: Menu, path: string) => menu.find(`a[href="${path}"]`)
const groupsCategory = (menu: Menu) => menu.find('[data-category="groups"]')

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  roles.value = ['member']
  disabledFlags.value = []
  permissions.value = ['view_groups']
  canAccessScenarioEditor.value = true
  canRunClassrooms.value = true
  deniedReason.value = null
})

describe('the home entry', () => {
  it('comes first, leads to the welcome page, and stays lit there', async () => {
    const menu = await mountMenu({ at: '/welcome', locale: 'fr' })

    const first = menu.get('.menu-top a')
    expect(first.attributes('href')).toBe('/welcome')
    expect(first.text()).toBe('Accueil')
    expect(first.classes()).toContain('is-section-active')
  })
})

describe('the course design entry', () => {
  // The server refuses every page of it to anyone else.
  it('is an administrator\'s alone, and says so', async () => {
    expect((await mountMenu()).find('[data-category="courses"]').exists()).toBe(false)

    roles.value = ['administrator']
    const courses = (await mountMenu()).find('[data-category="courses"]')

    expect(courses.find('.admin-badge').exists()).toBe(true)
  })
})

describe('the administration entry', () => {
  it('is in sight of an administrator without opening "More", and of nobody else', async () => {
    expect(linkTo(await mountMenu(), '/admin').exists()).toBe(false)

    roles.value = ['administrator']
    const menu = await mountMenu()

    const folded = menu.findAll('.menu-bottom ul').filter(list => (list.element as HTMLElement).style.display === 'none')
    expect(folded.length).toBe(1)
    expect(folded[0].find('a[href="/admin"]').exists()).toBe(false)
    expect(linkTo(menu, '/admin').exists()).toBe(true)
  })
})

describe('the scenario editor entry', () => {
  it('is offered to a user who may edit scenarios', async () => {
    const menu = await mountMenu()

    expect(linkTo(menu, '/lab-editor').exists()).toBe(true)
  })

  it('is absent for a user who may not, while the scenarios they can play stay', async () => {
    canAccessScenarioEditor.value = false

    const menu = await mountMenu()

    expect(linkTo(menu, '/lab-editor').exists()).toBe(false)
    expect(linkTo(menu, '/labs').exists()).toBe(true)
  })

  it('is absent when scenario authoring is switched off, whoever asks', async () => {
    disabledFlags.value = ['scenario_conception']

    const menu = await mountMenu()

    expect(linkTo(menu, '/lab-editor').exists()).toBe(false)
    expect(linkTo(menu, '/labs').exists()).toBe(true)
  })
})

describe('the classroom entries', () => {
  it.each([
    ['en', 'My classes', 'Your classes'],
    ['fr', 'Mes classes', 'Vos classes'],
  ])('puts "My classes" above the categories, under the home entry, named in %s', async (locale, name, tooltip) => {
    const menu = await mountMenu({ locale, collapsed: true })

    const myClasses = linkTo(menu, '/my-classes')
    expect(myClasses.text()).toBe(name)
    expect(myClasses.attributes('title')).toContain(tooltip)
    expect(menu.findAll('a').slice(0, 2).map(link => link.attributes('href'))).toEqual(['/welcome', '/my-classes'])
  })

  // The Groupes pages left with their category: the organisation's Classes
  // page replaces them (#457).
  it('offer no Groupes category any more', async () => {
    const menu = await mountMenu()

    expect(groupsCategory(menu).exists()).toBe(false)
    expect(linkTo(menu, '/class-groups').exists()).toBe(false)
    expect(linkTo(menu, '/class-groups-hierarchy').exists()).toBe(false)
  })

  it('leave "My classes" out for a user who cannot see classes', async () => {
    permissions.value = []

    expect(linkTo(await mountMenu(), '/my-classes').exists()).toBe(false)
  })

  it('keep "My classes" open in a personal organization, the way to a team', async () => {
    canRunClassrooms.value = false
    deniedReason.value = 'personal_organization'

    expect(linkTo(await mountMenu(), '/my-classes').exists()).toBe(true)
  })

  it('keep "My classes" lit on a page of a class, not only on the console', async () => {
    const onClassPage = await mountMenu({ at: '/classes/g-1/live' })
    const elsewhere = await mountMenu({ at: '/labs' })

    expect(linkTo(onClassPage, '/my-classes').classes()).toContain('is-section-active')
    expect(linkTo(elsewhere, '/my-classes').classes()).not.toContain('is-section-active')
  })
})

describe('the machine templates entry', () => {
  const templatesEntry = (menu: Menu) =>
    menu.findAll('.nav-menu-item').find(item => item.text() === 'Machine Templates')

  it('is greyed with the reason when the user cannot build templates here', async () => {
    usePermissionsStore().effectiveFeatures = { authors_machine_templates_somewhere: true } as never
    const menu = await mountMenu()

    const entry = templatesEntry(menu)!
    expect(entry.classes()).toContain('nav-menu-item--disabled')
    expect(entry.attributes('title')).toBe('Included in some plans')
    expect(linkTo(menu, '/machine-templates').exists()).toBe(false)
  })

  it('is absent when the platform switch is off', async () => {
    disabledFlags.value = ['machine_templates']

    const menu = await mountMenu()

    expect(templatesEntry(menu)).toBeUndefined()
  })
})

describe('the machines section', () => {
  const machinesCategory = (menu: Menu) => menu.find('[data-category="machines"]')

  it('offers my machines and their history to every member, and holds the templates entry instead of the labs', async () => {
    canAccessScenarioEditor.value = false

    const menu = await mountMenu()

    expect(machinesCategory(menu).findAll('a').map(a => a.attributes('href')).slice(0, 2)).toEqual(['/my-machines', '/terminal-sessions'])
    const labs = menu.find('[data-category="scenarios"]')
    expect(labs.findAll('.nav-menu-item').some(item => item.text() === 'Machine Templates')).toBe(false)
  })

  it('leaves the templates entry out for a learner, who builds templates nowhere', async () => {
    usePermissionsStore().effectiveFeatures = { authors_machine_templates_somewhere: false } as never

    const menu = await mountMenu()

    expect(menu.findAll('.nav-menu-item').some(item => item.text() === 'Machine Templates')).toBe(false)
    expect(linkTo(menu, '/my-machines').exists()).toBe(true)
  })

  it('holds the greyed templates entry for a teacher who cannot build templates here', async () => {
    usePermissionsStore().effectiveFeatures = { authors_machine_templates_somewhere: true } as never
    const menu = await mountMenu()

    expect(machinesCategory(menu).findAll('.nav-menu-item').some(item => item.text() === 'Machine Templates')).toBe(true)
  })

  it('leaves my machines and their history out while terminal management is off', async () => {
    disabledFlags.value = ['terminal_management']

    const menu = await mountMenu()

    expect(linkTo(menu, '/my-machines').exists()).toBe(false)
  })

  it('keeps my machines while the platform switch for machine templates is off, without the templates', async () => {
    disabledFlags.value = ['machine_templates']

    const menu = await mountMenu()

    expect(linkTo(menu, '/my-machines').exists()).toBe(true)
    expect(machinesCategory(menu).text()).not.toContain('Machine Templates')
  })
})

describe('a learner\'s menu', () => {
  const inTeam = (role: string) => {
    const organizations = useOrganizationsStore()
    organizations.entities.push({ id: 'team', name: 'team', display_name: 'Team', owner_user_id: 'someone', organization_type: 'team', is_active: true } as never)
    useUserMembershipsStore().$patch({ isLoaded: true, orgMemberships: [{ organization_id: 'team', role }], groupMemberships: [{ group_id: 'g', role: 'member' }] } as never)
  }
  const offered = (menu: Menu) => menu.find('.menu-top').findAll('a').map(link => link.attributes('href'))

  // Their organisations stay reachable (decision on #457): a learner reads
  // who to contact and their classes in the organisation's space.
  it('is their home, their labs, their machines, their organisations and the help, each one click away', async () => {
    inTeam('member')

    const menu = await mountMenu({ locale: 'fr' })

    expect(offered(menu)).toEqual(['/welcome', '/labs', '/my-machines', '/organizations', '/help'])
    expect(linkTo(menu, '/labs').text()).toBe('Mes labs')
    // The page it opens is "Vos organisations": the menu names it in sentence case too.
    expect(linkTo(menu, '/organizations').text()).toBe('Mes organisations')
  })

  it.each([
    ['a teacher of the organization', () => inTeam('teacher')],
    ['a member who runs a class', () => { inTeam('member'); useUserMembershipsStore().$patch({ groupMemberships: [{ group_id: 'g', role: 'manager' }] } as never) }],
    ['an administrator', () => { inTeam('member'); useCurrentUserStore().$patch({ userRoles: ['administrator'] } as never) }]
  ])('is not the menu of %s', async (_who, arrange) => {
    arrange()

    expect(offered(await mountMenu())).toEqual(expect.arrayContaining(['/my-classes', '/lab-editor', '/terminal-sessions', '/organizations']))
  })
})

describe('the entry to Vos organisations', () => {
  const team = { id: 'team', name: 'team', display_name: 'Team', owner_user_id: 'someone', organization_type: 'team', is_active: true }
  const personal = { id: 'me', name: 'me', display_name: 'Me', owner_user_id: 'u', organization_type: 'personal', is_active: true }
  const offered = (menu: Menu) => menu.findAll('a').map(link => link.attributes('href'))

  it('is offered from the personal space to someone who belongs to a team organisation', async () => {
    const organizations = useOrganizationsStore()
    organizations.entities.push(personal as never, team as never)
    organizations.$patch({ currentOrganizationId: 'me' } as never)

    expect(offered(await mountMenu())).toContain('/organizations')
  })

  it('is not offered to someone who belongs to no team organisation', async () => {
    useOrganizationsStore().entities.push(personal as never)

    expect(offered(await mountMenu())).not.toContain('/organizations')
  })
})

describe('the help entry', () => {
  it.each([
    ['en', 'Help'],
    ['fr', 'Aide'],
  ])('is one link to the help home, last in the menu, named in %s', async (locale, name) => {
    const menu = await mountMenu({ locale })

    const help = linkTo(menu, '/help')
    expect(help.text()).toBe(name)
    expect(menu.find('.menu-top').findAll('a').at(-1)!.attributes('href')).toBe('/help')
    expect(menu.find('a[href^="/help/"]').exists()).toBe(false)
  })

  it('is absent when the help is switched off', async () => {
    disabledFlags.value = ['help_documentation']

    const menu = await mountMenu()

    expect(linkTo(menu, '/help').exists()).toBe(false)
  })

  it('stays lit on every help page', async () => {
    const onArticle = await mountMenu({ at: '/help/labs/getting-started' })
    const elsewhere = await mountMenu({ at: '/labs' })

    expect(linkTo(onArticle, '/help').classes()).toContain('is-section-active')
    expect(linkTo(elsewhere, '/help').classes()).not.toContain('is-section-active')
  })
})

describe('the learning paths entry', () => {
  it('shows when the plan follows learning paths, and only then', async () => {
    usePermissionsStore().effectiveFeatures = { effective_features: { features: ['learning_paths'] } } as never
    expect(linkTo(await mountMenu(), '/paths').exists()).toBe(true)

    usePermissionsStore().effectiveFeatures = { effective_features: { features: [] } } as never
    expect(linkTo(await mountMenu(), '/paths').exists()).toBe(false)
  })

  it('asks for the plan\'s features itself, which no page may have loaded yet', async () => {
    const permissionsStore = usePermissionsStore()
    permissionsStore.ensureEffectiveFeaturesLoaded = vi.fn(async () => {
      permissionsStore.effectiveFeatures = { effective_features: { features: ['learning_paths'] } } as never
      return permissionsStore.effectiveFeatures
    })
    expect(linkTo(await mountMenu(), '/paths').exists()).toBe(true)
  })
})

describe('the manage learning paths entry', () => {
  const entry = (menu: Menu) => menu.find('[data-testid="manage-paths-entry"]')

  it('leads a trainer to their organization\'s paths, beside their classes', async () => {
    const menu = await mountMenu()
    expect(entry(menu).find('a').attributes('href')).toBe('/manage-paths')
    expect(entry(menu).find('.admin-badge').exists()).toBe(false)
    expect((entry(menu).element.previousElementSibling as HTMLElement).classList).toContain('my-classes-entry')
  })

  it('leads an administrator who does not teach here to the platform\'s paths, with the admin badge', async () => {
    canRunClassrooms.value = false
    useCurrentUserStore().userRoles = ['administrator']
    const menu = await mountMenu()
    expect(entry(menu).find('a').attributes('href')).toBe('/admin/learning-paths')
    expect(entry(menu).find('.admin-badge').exists()).toBe(true)
  })

  it('is not offered to a learner', async () => {
    canRunClassrooms.value = false
    expect(entry(await mountMenu()).exists()).toBe(false)
  })
})
