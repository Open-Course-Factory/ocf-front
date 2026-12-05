/// <reference types="vitest" />
/**
 * The machine template pages follow one rule, the store's canAuthorTemplates
 * (switch, teacher role, plan verdict), decided once the memberships and the
 * plan verdict for the current organization are in: a deep link is refused
 * exactly where the menu hides the page.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

const user = vi.hoisted(() => ({
  isAuthenticated: true,
  needsPasswordChange: false,
  emailVerified: true,
  userId: 'user-1',
  userRoles: [] as string[],
  permissions: [] as string[],
  loadUserData: vi.fn(),
}))
const verdict = vi.hoisted(() => ({ canAuthorTemplates: false, authoringDeniedReason: 'Included in some plans' }))
const toast = vi.hoisted(() => ({ show: vi.fn() }))
const memberships = vi.hoisted(() => ({ isLoaded: true, ensureLoaded: vi.fn() }))
const permissions = vi.hoisted(() => ({ ensureEffectiveFeaturesLoaded: vi.fn() }))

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
vi.mock('../../src/stores/userMemberships', () => ({ useUserMembershipsStore: () => memberships }))
vi.mock('../../src/stores/permissions', () => ({ usePermissionsStore: () => permissions }))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => toast }))
vi.mock('../../src/stores/machineTemplates', () => ({ useMachineTemplatesStore: () => verdict }))
vi.mock('../../src/components/Pages/MachineTemplates.vue', () => ({ default: {} }))
vi.mock('../../src/components/Pages/MachineTemplateEditor.vue', () => ({ default: {} }))

import router from '../../src/router'

async function landOn(path: string): Promise<string | undefined> {
  await router.push(path).catch(() => undefined)
  return router.currentRoute.value.name as string | undefined
}

describe('Router guard — machine templates', () => {
  beforeEach(async () => {
    verdict.canAuthorTemplates = false
    permissions.ensureEffectiveFeaturesLoaded.mockReset().mockResolvedValue(null)
    await router.replace('/organizations').catch(() => undefined)
  })

  it('refuses a deep link to a template when the user may not author templates', async () => {
    expect(await landOn('/machine-templates/t-1')).toBe('TerminalSessions')
    expect(router.currentRoute.value.query).toEqual({ error: 'insufficient_permissions' })
  })

  it('decides once the plan verdict is in', async () => {
    permissions.ensureEffectiveFeaturesLoaded.mockImplementation(async () => {
      verdict.canAuthorTemplates = true
    })
    expect(await landOn('/machine-templates')).toBe('MachineTemplates')
  })
  it('says why it refused the page', async () => {
    await landOn('/machine-templates')
    expect(toast.show).toHaveBeenCalledWith('Included in some plans', 'info', expect.any(Number))
  })
})
