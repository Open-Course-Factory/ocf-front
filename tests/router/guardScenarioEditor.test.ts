/// <reference types="vitest" />
/**
 * The scenario editor is for scenario managers (#213). The route declares
 * `meta.requiresScenarioManager`, and the router sends anyone who fails
 * `useScenarioEditorAccess().canAccessScenarioEditor` to
 * `/terminal-sessions?error=insufficient_permissions`, where the page shows a
 * toast for that query. This drives the real router.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

const user = vi.hoisted(() => ({
  isAuthenticated: true,
  needsPasswordChange: false,
  emailVerified: true,
  userId: 'user-1',
  userRoles: ['member'],
  permissions: [] as string[],
  loadUserData: vi.fn(),
}))
const canAccess = vi.hoisted(() => ({ value: false }))
const memberships = vi.hoisted(() => ({ isLoaded: true, ensureLoaded: vi.fn() }))
const permissions = vi.hoisted(() => ({ effectiveFeatures: { authors_labs_somewhere: true } as Record<string, boolean> | null }))
const toastShow = vi.hoisted(() => vi.fn())
const subscriptions = vi.hoisted(() => ({ currentSubscription: null as Record<string, unknown> | null, getCurrentSubscription: vi.fn() }))
vi.mock('../../src/stores/subscriptions', () => ({ useSubscriptionsStore: () => subscriptions }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ show: toastShow }) }))

vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => user }))
vi.mock('../../src/services/features', () => ({
  featureFlagService: {
    waitForInitialization: vi.fn().mockResolvedValue(undefined),
    isEnabled: vi.fn().mockReturnValue(true),
  },
}))
vi.mock('../../src/composables/useSettingsNavigation', () => ({
  useSettingsNavigation: () => ({ storePreviousRoute: vi.fn() }),
}))
vi.mock('../../src/composables/useFeatureFlags', () => ({ getCurrentActorRoles: () => ref([]) }))
vi.mock('../../src/composables/useScenarioEditorAccess', () => ({
  useScenarioEditorAccess: () => ({ canAccessScenarioEditor: canAccess }),
}))
vi.mock('../../src/stores/userMemberships', () => ({ useUserMembershipsStore: () => memberships }))
// The plan verdict is part of canAccessScenarioEditor, mocked above: the guard
// only has to wait for it.
vi.mock('../../src/stores/permissions', () => ({
  usePermissionsStore: () => ({ get effectiveFeatures() { return permissions.effectiveFeatures }, ensureEffectiveFeaturesLoaded: () => Promise.resolve(null) }),
}))
// The page itself is not under test; the router only needs something to load.
vi.mock('../../src/components/Pages/ScenarioEditor.vue', () => ({ default: {} }))

import router from '../../src/router'

async function landOn(path: string): Promise<string | undefined> {
  await router.push(path).catch(() => undefined)
  return router.currentRoute.value.name as string | undefined
}

describe('Router guard — scenario editor manager check (#213)', () => {
  beforeEach(async () => {
    canAccess.value = false
    memberships.isLoaded = true
    memberships.ensureLoaded.mockReset()
    permissions.effectiveFeatures = { authors_labs_somewhere: true }
    toastShow.mockReset()
    subscriptions.currentSubscription = null
    subscriptions.getCurrentSubscription.mockReset().mockResolvedValue(undefined)
    // Start away from TerminalSessions, so landing there proves a redirect.
    await router.replace('/organizations').catch(() => undefined)
  })

  it('declares meta.requiresScenarioManager: true on the lab-editor route', () => {
    expect(router.resolve('/lab-editor').meta.requiresScenarioManager).toBe(true)
  })

  it('redirects to TerminalSessions with insufficient_permissions when canAccessScenarioEditor is false', async () => {
    expect(await landOn('/lab-editor')).toBe('TerminalSessions')
    expect(router.currentRoute.value.query).toEqual({ error: 'insufficient_permissions' })
  })

  it('sends someone whose plan writes no labs to the plans, on the one that does, and says why', async () => {
    permissions.effectiveFeatures = { authors_labs_somewhere: false }

    expect(await landOn('/lab-editor')).toBe('AccountPlans')
    expect(router.currentRoute.value.query).toEqual({ highlight: 'authoring' })
    expect(toastShow).toHaveBeenCalledWith('To write your own labs, switch to a paid plan.', 'info', 8000)
  })

  // The verdict that did not load says nothing about the plan: a paying trainer
  // is not sent to pay, and ocf-core still refuses a save the plan does not allow.
  it('lets the page through, with no word of plans, when the plan verdict could not be loaded', async () => {
    permissions.effectiveFeatures = null

    expect(await landOn('/lab-editor')).toBe('ScenarioEditor')
    expect(toastShow).not.toHaveBeenCalled()
  })

  it('sends whoever holds an organization\'s plan, loaded on the way, to their organization rather than to the plans', async () => {
    permissions.effectiveFeatures = { authors_labs_somewhere: false }
    subscriptions.getCurrentSubscription.mockImplementation(async () => {
      subscriptions.currentSubscription = { subscription_type: 'assigned' }
    })

    expect(await landOn('/lab-editor')).toBe('TerminalSessions')
    expect(router.currentRoute.value.query).toEqual({})
    expect(toastShow).toHaveBeenCalledWith('To write your own labs, ask your organization for a plan that includes it.', 'info', 8000)
  })

  it('allows navigation when canAccessScenarioEditor is true', async () => {
    canAccess.value = true

    expect(await landOn('/lab-editor')).toBe('ScenarioEditor')
  })

  it('waits for the memberships before deciding, so a non-manager is not let in on a reload', async () => {
    memberships.isLoaded = false
    memberships.ensureLoaded.mockImplementation(async () => {
      memberships.isLoaded = true
    })

    expect(await landOn('/lab-editor')).toBe('TerminalSessions')
  })

  it('lets the page through when the memberships could not be loaded', async () => {
    memberships.isLoaded = false

    expect(await landOn('/lab-editor')).toBe('ScenarioEditor')
  })

  it('does NOT block routes that do not declare requiresScenarioManager', async () => {
    expect(await landOn('/account/keys')).toBe('AccountKeys')
  })
})
