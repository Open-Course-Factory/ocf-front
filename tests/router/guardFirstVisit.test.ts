/**
 * A link opened with a valid session and nothing else stored: the router runs
 * before main.ts has loaded the user, so each guard that reads the user loads
 * them first. (Later visits hide it: piniaPluginPersist restores the last
 * user from localStorage.) This drives the real router.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const user = vi.hoisted(() => ({
  isAuthenticated: true,
  needsPasswordChange: false,
  emailVerified: true,
  userId: '',
  userRoles: [] as string[],
  permissions: [] as string[],
  loadUserData: vi.fn(),
  loadPermissions: vi.fn(),
}))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => user }))
// A feature targeted by role, as scenario_conception is: no actor, no feature.
vi.mock('../../src/services/features', () => ({
  featureFlagService: {
    waitForInitialization: vi.fn().mockResolvedValue(undefined),
    isEnabled: (_: string, actor?: { roles: string[] }) => !!actor?.roles.length,
  },
}))
vi.mock('../../src/composables/useSettingsNavigation', () => ({
  useSettingsNavigation: () => ({ storePreviousRoute: vi.fn() }),
}))
vi.mock('../../src/composables/useFeatureFlags', () => ({ getCurrentActorRoles: () => ({ value: { userId: user.userId, roles: user.userRoles } }) }))
vi.mock('../../src/stores/userMemberships', () => ({ useUserMembershipsStore: () => ({ isLoaded: true, ensureLoaded: vi.fn() }) }))
// An administrator without a membership: only their role lets them in.
const isAdmin = () => user.userRoles.includes('administrator')
vi.mock('../../src/composables/useScenarioEditorAccess', () => ({
  useScenarioEditorAccess: () => ({ canAccessScenarioEditor: { get value() { return isAdmin() } } }),
}))
vi.mock('../../src/stores/permissions', () => ({ usePermissionsStore: () => ({ ensureEffectiveFeaturesLoaded: vi.fn().mockResolvedValue(null) }) }))
vi.mock('../../src/stores/machineTemplates', () => ({ useMachineTemplatesStore: () => ({ get canAuthorTemplates() { return isAdmin() }, authoringDeniedReason: 'no' }) }))
vi.mock('../../src/components/Pages/ScenarioEditor.vue', () => ({ default: {} }))
vi.mock('../../src/components/Pages/MachineTemplates.vue', () => ({ default: {} }))

import router from '../../src/router'

async function landOn(path: string) {
  await router.push(path).catch(() => undefined)
  const { name, query } = router.currentRoute.value
  return { name, query }
}

describe('a link opened before the user is known', () => {
  beforeEach(async () => {
    await router.replace('/organizations').catch(() => undefined)
    Object.assign(user, { userId: '', userRoles: [], permissions: [] })
    user.loadUserData.mockReset().mockImplementation(async () => Object.assign(user, { userId: 'user-1', userRoles: ['administrator'] }))
    user.loadPermissions.mockReset().mockImplementation(async () => { user.permissions = ['view_groups'] })
  })

  it.each([
    ['/lab-editor?scenarioId=s1', 'ScenarioEditor'],
    ['/machine-templates', 'MachineTemplates'],
  ])('opens %s, the user loaded once', async (path, name) => {
    expect(await landOn(path)).toMatchObject({ name })
    expect(user.loadUserData).toHaveBeenCalledOnce()
  })

  it('opens the class pages, their permissions loaded', async () => {
    expect(await landOn('/my-classes')).toMatchObject({ name: 'MyClasses' })
    expect(user.loadPermissions).toHaveBeenCalledOnce()
  })

  it('refuses, and still navigates, when the user cannot be loaded', async () => {
    user.loadUserData.mockRejectedValue(new Error('network down'))
    user.loadPermissions.mockRejectedValue(new Error('network down'))

    expect(await landOn('/lab-editor')).toEqual({ name: 'TerminalSessions', query: { error: 'feature_disabled', feature: 'scenario_conception' } })
    expect(await landOn('/my-classes')).toEqual({ name: 'TerminalSessions', query: { error: 'insufficient_permissions' } })
  })

  it('asks nothing for a user already known, nor for a page that does not read them', async () => {
    await landOn('/user-terminal-keys')
    Object.assign(user, { userId: 'user-1', userRoles: ['administrator'], permissions: ['view_groups'] })
    await landOn('/lab-editor')
    await landOn('/my-classes')
    expect(user.loadUserData).not.toHaveBeenCalled()
    expect(user.loadPermissions).not.toHaveBeenCalled()
  })
})
