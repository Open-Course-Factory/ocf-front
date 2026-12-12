import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useBaseStore } from './baseStore'
import { useStoreTranslations } from '../composables/useTranslations'
import { createAsyncWrapper } from '../utils/asyncWrapper'
import { usePermissionsStore } from './permissions'
import { useUserMembershipsStore } from './userMemberships'
import axios from 'axios'
import { useSubscriptionsStore } from './subscriptions'
import { classroomRefusalRedirect } from '../router/classroomGuard'
import type { Organization, CreateOrganizationRequest, UpdateOrganizationRequest, ConvertOrganizationToTeamRequest } from '../types'

interface OrganizationBackendConfig {
  allowed_backends: string[]
  default_backend: string
}

/**
 * The one answer to "is this a personal organization": by TYPE (or the
 * `is_personal` flag some listing shapes carry instead), never by member
 * count. Three shapes of this rule used to coexist and disagree (#316);
 * every reader, in this store or elsewhere, goes through here.
 */
export function isPersonalOrganizationRecord(
  organization: { organization_type?: string; is_personal?: boolean } | null | undefined
): boolean {
  if (!organization) return false
  return organization.organization_type === 'personal' || organization.is_personal === true
}

export const useOrganizationsStore = defineStore('organizations', () => {
  const base = useBaseStore()

  // Translations
  const { t } = useStoreTranslations({
    en: {
      organizations: {
        name: 'Organizations',
        singular: 'Organization',
        createSuccess: 'Organization created successfully',
        updateSuccess: 'Organization updated successfully',
        deleteSuccess: 'Organization deleted successfully',
        loadError: 'Failed to load organizations',
        createError: 'Failed to create organization',
        updateError: 'Failed to update organization',
        deleteError: 'Failed to delete organization',
        notFound: 'Organization not found',
        nameRequired: 'Organization name is required',
        displayNameRequired: 'Display name is required',
        convertSuccess: 'Organization converted to team successfully',
        convertError: 'Failed to convert organization to team',
        backendConfigLoadError: 'Failed to load backend configuration',
        backendConfigUpdateError: 'Failed to update backend configuration',
      }
    },
    fr: {
      organizations: {
        name: 'Organisations',
        singular: 'Organisation',
        createSuccess: 'Organisation créée avec succès',
        updateSuccess: 'Organisation mise à jour avec succès',
        deleteSuccess: 'Organisation supprimée avec succès',
        loadError: 'Échec du chargement des organisations',
        createError: 'Échec de la création de l\'organisation',
        updateError: 'Échec de la mise à jour de l\'organisation',
        deleteError: 'Échec de la suppression de l\'organisation',
        notFound: 'Organisation introuvable',
        nameRequired: 'Le nom de l\'organisation est requis',
        displayNameRequired: 'Le nom d\'affichage est requis',
        convertSuccess: 'Organisation convertie en équipe avec succès',
        convertError: 'Échec de la conversion de l\'organisation en équipe',
        backendConfigLoadError: 'Échec du chargement de la configuration des backends',
        backendConfigUpdateError: 'Échec de la mise à jour de la configuration des backends',
      }
    }
  })

  const apiEndpoint = '/organizations'

  // Current organization (for multi-org support)
  const currentOrganizationId = ref<string | null>(null)

  /**
   * The organizations holding the caller's classes, most recently active
   * first. Read from GET /class-groups, the list the backend already scopes to
   * the caller, so no client rule decides which class counts. Activity is the
   * class's `updated_at`, the only date the listing carries.
   */
  const classOrganizationIds = ref<string[]>([])

  // ponytail: one page of 100 (the API maximum); a user in more classes than
  // that lands on the most recent of those 100.
  const loadClassOrganizationIds = async (): Promise<string[]> => {
    try {
      const response = await axios.get('/class-groups', { params: { size: 100 } })
      const classes: { organization_id?: string; updated_at?: string }[] = response.data?.data || []
      const newestFirst = [...classes].sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''))
      return [...new Set(newestFirst.map(c => c.organization_id).filter((id): id is string => !!id))]
    } catch {
      return []
    }
  }

  // Computed properties
  const organizations = computed(() => base.getEntities() as Organization[])

  const personalOrganization = computed(() =>
    organizations.value.find(org => org.organization_type === 'personal')
  )

  const businessOrganizations = computed(() =>
    organizations.value.filter(org => org.organization_type === 'team')
  )

  // User's organizations
  // The backend already filters GET /organizations by membership (MembershipConfig).
  // Non-admin users only receive orgs they own or are a member of.
  // No client-side re-filtering needed — trust the backend response.
  const userOrganizations = computed(() => {
    return organizations.value
  })

  const currentOrganization = computed(() => {
    if (currentOrganizationId.value) {
      const found = userOrganizations.value.find(org => org.id === currentOrganizationId.value)
      if (found) return found
    }
    return userOrganizations.value[0] || null
  })

  /** The organization of the caller's most recently active class, if any. */
  const latestClassOrganization = computed(() =>
    classOrganizationIds.value
      .map(id => userOrganizations.value.find(org => org.id === id))
      .find(org => org !== undefined) ?? null
  )

  /**
   * Where the caller's classes are, when the active organization holds none
   * of them. Pages that would look empty here point to it.
   */
  const classesElsewhereOrganization = computed(() =>
    classOrganizationIds.value.includes(currentOrganization.value?.id ?? '')
      ? null
      : latestClassOrganization.value
  )

  /**
   * Whether the active context is a personal organization, by TYPE alone.
   *
   * Teaching never happens in a personal organization: a plan is bought by the
   * person, but classes live in team organizations they create (product
   * decision, front #315; enforced backend-side in core #475, which turns
   * `can_run_classrooms` off for personal organizations and refuses to create a
   * class in one). A member-count clause once made a second predicate disagree
   * with this one; the navigation and the upgrade banner read this one too.
   */
  const isPersonalOrganizationContext = computed(() =>
    isPersonalOrganizationRecord(currentOrganization.value)
  )

  // Load all organizations for current user (follows cursor pagination to get all pages)
  const loadOrganizations = async (_includes?: string) => {
    base.isLoading.value = true
    base.error.value = ''

    try {
      const classOrganizations = loadClassOrganizationIds()
      const allOrgs: Organization[] = []
      let cursor: string | null = null
      let hasMore = true

      while (hasMore) {
        const params = new URLSearchParams()
        params.append('cursor', cursor || '')
        params.append('limit', '100')

        const response = await axios.get(`${apiEndpoint}?${params}`)
        const data = response.data?.data || response.data || []
        const orgs = Array.isArray(data) ? data : []

        allOrgs.push(...orgs)

        cursor = response.data?.nextCursor || null
        hasMore = response.data?.hasMore || false
      }

      base.entities.splice(0, base.entities.length, ...allOrgs)
      base.lastLoaded.value = new Date()
      classOrganizationIds.value = await classOrganizations
      initCurrentOrganization()
      return allOrgs
    } catch (err: any) {
      base.error.value = t('organizations.loadError')
      throw err
    } finally {
      base.isLoading.value = false
    }
  }

  // Get single organization by ID
  const loadOrganization = async (id: string, _includes?: string) => {
    return await base.getOne(apiEndpoint, id)
  }

  // Create organization
  const createOrganization = async (data: CreateOrganizationRequest) => {
    if (!data.name) throw new Error(t('organizations.nameRequired'))
    if (!data.display_name) throw new Error(t('organizations.displayNameRequired'))

    const created = await base.createEntity(apiEndpoint, data)

    // Creating an organization enrols the creator as its owner, and every
    // "may I manage this?" answer is read off the memberships loaded at
    // startup, which do not know about the membership that was just created.
    // Without this refresh the owner is shown their own new organization with no
    // Import and no Manage button, only "View", until something else reloads them.
    //
    // It belongs here rather than in the page: the membership is a consequence
    // of creating the organization, not of the screen that asked for one.
    // A failed reload is a degraded menu, not a failed creation: the store
    // swallows it and stays unloaded, so the next reader retries.
    const memberships = useUserMembershipsStore()
    memberships.reset()
    await memberships.ensureLoaded()
    const permissionsStore = usePermissionsStore()
    // Same reasoning for the entitlements the navigation reads: the new owner
    // may now see the groups tab, and nothing else is going to re-ask.
    await permissionsStore.refreshEntitlements()

    return created
  }

  // Update organization
  const updateOrganization = async (id: string, data: UpdateOrganizationRequest) => {
    return await base.updateEntity(apiEndpoint, id, data)
  }

  /**
   * Retention delay before an offboarded member is erased (ocf-core#492).
   * Sent alone: the backend accepts it from the owner only, so it must never
   * ride along with a manager's ordinary edit. Null restores the platform
   * default.
   */
  const updateRetentionDays = async (id: string, days: number | null) => {
    return await base.updateEntity(apiEndpoint, id, { retention_days: days })
  }

  // Printed on participation reports (ocf-core#558).
  const updateTrainingIdentity = async (id: string, identity: { siret: string, training_declaration_number: string }) => {
    return await base.updateEntity(apiEndpoint, id, identity)
  }

  const updateRequireServerRuns = async (id: string, required: boolean) => {
    return await base.updateEntity(apiEndpoint, id, { require_server_runs: required })
  }

  // Delete organization
  const deleteOrganization = async (id: string) => {
    return await base.deleteEntity(apiEndpoint, id)
  }

  // Get organization by ID (from store)
  const getOrganizationById = (id: string): Organization | undefined => {
    return organizations.value.find(org => org.id === id)
  }

  // Check if user owns organization
  const isOwner = (organizationId: string, userId: string): boolean => {
    const org = getOrganizationById(organizationId)
    return org?.owner_user_id === userId
  }

  // Convert personal organization to team organization
  const convertToTeamOrganization = async (organizationId: string, newName?: string) => {
    const withAsync = createAsyncWrapper({ isLoading: base.isLoading, error: base.error })

    return await withAsync(
      async () => {
        const data: ConvertOrganizationToTeamRequest = {}
        if (newName) {
          data.name = newName
        }

        const response = await axios.post(
          `/organizations/${organizationId}/convert-to-team`,
          data
        )

        // Refresh organizations list to get updated data
        await loadOrganizations()
        // A team organization may hold classes where the personal one could not.
        await usePermissionsStore().refreshEntitlements()

        return response.data
      },
      'organizations.convertError'
    )
  }

  // Get backend configuration for an organization
  const getOrganizationBackendConfig = async (orgId: string): Promise<OrganizationBackendConfig> => {
    const withAsync = createAsyncWrapper({ isLoading: base.isLoading, error: base.error })

    return await withAsync(
      async () => {
        const response = await axios.get(`/organizations/${orgId}/backends`)
        return response.data as OrganizationBackendConfig
      },
      'organizations.backendConfigLoadError'
    )
  }

  // Update backend configuration for an organization
  const updateOrganizationBackendConfig = async (orgId: string, data: OrganizationBackendConfig): Promise<void> => {
    const withAsync = createAsyncWrapper({ isLoading: base.isLoading, error: base.error })

    await withAsync(
      async () => {
        await axios.put(`/organizations/${orgId}/backends`, data)
      },
      'organizations.backendConfigUpdateError'
    )
  }

  // Set current organization (persists to localStorage)
  const setCurrentOrganization = (organizationId: string) => {
    // Guard against redundant calls
    if (organizationId === currentOrganizationId.value) return

    currentOrganizationId.value = organizationId
    localStorage.setItem('currentOrganizationId', organizationId)

    // Refresh all org-dependent data from single source of truth (stores)
    const subscriptionsStore = useSubscriptionsStore()
    const permissionsStore = usePermissionsStore()

    const refreshPromises = [
      subscriptionsStore.getCurrentSubscription().catch((err: any) => {
        console.warn('Failed to refresh subscription on org switch:', err)
      }),
      permissionsStore.refreshEntitlements(),
      subscriptionsStore.getUsageMetrics().catch((err: any) => {
        console.warn('Failed to refresh usage metrics on org switch:', err)
      }),
    ]

    // After all refreshes, leave the page if the organization just switched to
    // refuses it. Same rule and same destination as the router guard that
    // protects the page on direct navigation and reload (#320): the backend's
    // classroom verdict for the new context, read through classroomRefusalRedirect.
    return Promise.all(refreshPromises).then(async () => {
      try {
        const { default: router } = await import('../router')
        if (router.currentRoute.value.meta.requiresClassroomEntitlement !== true) return
        const redirect = classroomRefusalRedirect(permissionsStore.effectiveFeatures)
        if (redirect) router.push(redirect)
      } catch {
        // Router not available (e.g., during test) — skip redirect
      }
    })
  }

  // Initialize current organization from localStorage, validate against userOrganizations
  const initCurrentOrganization = () => {
    const savedId = localStorage.getItem('currentOrganizationId')
    if (savedId) {
      const exists = userOrganizations.value.find(org => org.id === savedId)
      if (exists) {
        currentOrganizationId.value = savedId
        return
      }
    }
    // Prefer team org over personal when no saved preference exists
    // No choice made by hand: start where the user's classes are. This is not
    // a choice, so it is not saved; the switcher alone writes that key.
    if (latestClassOrganization.value) {
      currentOrganizationId.value = latestClassOrganization.value.id
      return
    }
    const teamOrg = userOrganizations.value.find(org => org.organization_type === 'team')
    if (teamOrg) {
      currentOrganizationId.value = teamOrg.id
    } else if (userOrganizations.value.length > 0) {
      currentOrganizationId.value = userOrganizations.value[0].id
    }
  }

  return {
    // State
    ...base,
    organizations,
    userOrganizations,
    personalOrganization,
    businessOrganizations,
    currentOrganization,
    isPersonalOrganizationContext,
    currentOrganizationId,
    classesElsewhereOrganization,

    // Actions
    loadOrganizations,
    loadOrganization,
    createOrganization,
    updateOrganization,
    deleteOrganization,
    getOrganizationById,
    isOwner,
    convertToTeamOrganization,
    updateRetentionDays,
    updateTrainingIdentity,
    updateRequireServerRuns,
    getOrganizationBackendConfig,
    updateOrganizationBackendConfig,
    setCurrentOrganization,
    initCurrentOrganization,

    // Translations
    t,
  }
})
