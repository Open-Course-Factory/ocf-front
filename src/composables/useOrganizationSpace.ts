/**
 * The organisation space (board 457): the organisation the page is about, what
 * the person may do in it, and the pages of its menu. The menu and the pages
 * share one load, so the menu never shows a page the page itself would refuse.
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isPersonalOrganizationRecord, useOrganizationsStore } from '../stores/organizations'
import { usePermissionsStore } from '../stores/permissions'
import { useUserMembershipsStore } from '../stores/userMemberships'
import { useAdminViewMode } from './useAdminViewMode'
import type { Organization } from '../types'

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

// One space open at a time: the menu and the page read the same state.
const organization = ref<Organization | null>(null)
const isLoaded = ref(false)
// "May this person run classes in THIS organisation?", from the backend. False
// until it has answered: absent is not yes.
const canRunClassrooms = ref(false)
let loadedId = ''
let pending: Promise<void> | null = null

export function resetOrganizationSpace() {
  organization.value = null
  isLoaded.value = false
  canRunClassrooms.value = false
  loadedId = ''
  pending = null
}

export function useOrganizationSpace() {
  const route = useRoute()
  const organizationsStore = useOrganizationsStore()
  const permissionsStore = usePermissionsStore()
  const membershipsStore = useUserMembershipsStore()
  const { isAdmin } = useAdminViewMode()

  const organizationId = computed(() => String(route.params.id ?? ''))
  const role = computed(() => membershipsStore.getOrgRole(organizationId.value))
  const canManage = computed(() => permissionsStore.canManageOrganization(organizationId.value))
  const isOwner = computed(() => permissionsStore.isOrganizationOwner(organizationId.value))
  // Instructors author the labs and run the classes without managing the
  // organisation (ocf-core opens lab authoring at teacher).
  const canTeach = computed(() => canManage.value || membershipsStore.canAuthorInOrg(organizationId.value))
  // Decision 7: the badge says the administrator role is why a page is open,
  // so it never shows to a member of the organisation.
  const showAdminBadge = computed(() => isAdmin.value && !role.value)

  const pages = computed<OrganizationPage[]>(() => [
    'overview',
    'members',
    ...(canTeach.value && canRunClassrooms.value ? ['classes' as const] : []),
    ...(canTeach.value ? ['labs' as const] : []),
    ...(canManage.value && canRunClassrooms.value ? ['proofs' as const] : []),
    ...(canManage.value ? ['plan' as const, 'settings' as const] : []),
  ])

  async function fetchSpace(id: string) {
    isLoaded.value = false
    // An organisation that cannot be read (deleted, not a member) leaves the
    // space empty: the overview says so.
    const [org] = await Promise.all([
      organizationsStore.loadOrganization(id).catch(() => null),
      membershipsStore.loadMemberships(),
      permissionsStore.classroomVerdictFor(id).catch(() => false)
        .then(allowed => { canRunClassrooms.value = allowed === true }),
    ])
    organization.value = org
    isLoaded.value = true
  }

  /** Loads the organisation of the route, once per organisation. */
  function load(): Promise<void> {
    return organizationId.value === loadedId && pending ? pending : reload()
  }

  /** Reads the organisation again, after a change to it. */
  function reload(): Promise<void> {
    loadedId = organizationId.value
    pending = fetchSpace(loadedId)
    return pending
  }

  return {
    organizationId,
    organization,
    isLoaded,
    role,
    canManage,
    isOwner,
    canTeach,
    canRunClassrooms,
    showAdminBadge,
    pages,
    load,
    reload,
  }
}

/**
 * A page of the space: it loads the organisation, and sends the person to the
 * overview when the menu would not offer them this page (a bookmark, a link from
 * a colleague). The personal space is no organisation (decision 2): its plan and
 * settings are in Mon compte.
 */
export function useOrganizationPage(page: OrganizationPage) {
  const space = useOrganizationSpace()
  const router = useRouter()
  const isOpen = computed(() => space.isLoaded.value && space.pages.value.includes(page))

  watch([space.isLoaded, space.pages, space.organization], ([loaded, pages, org]) => {
    if (!loaded) return
    if (isPersonalOrganizationRecord(org)) {
      router.replace('/account/subscription')
    } else if (!pages.includes(page)) {
      router.replace({ name: ORGANIZATION_PAGE_ROUTES.overview.name, params: { id: space.organizationId.value } })
    }
  }, { immediate: true })
  space.load()

  return { ...space, isOpen }
}
