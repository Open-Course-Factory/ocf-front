<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */
-->

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Loader2, TriangleAlert } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import { useClassGroupsStore } from '../../stores/classGroups'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useTeacherGroupsStore } from '../../stores/teacherGroups'
import { useUserMembershipsStore } from '../../stores/userMemberships'
import { isRoleAtLeast } from '../../utils/roles'
import { useTranslations } from '../../composables/useTranslations'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { useGroupMembers } from '../../composables/useGroupMembers'
import { provideClassContext } from '../../composables/useClassContext'
import { CLASS_PAGE_NAMES } from '../../router/classPages'
import { userService, type User } from '../../services/domain/user'
import type { ClassGroup } from '../../types'
import type { Organization } from '../../types/organization'
import PageFrame from '../Common/PageFrame.vue'
import Button from '../UI/Button.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import { DEFAULT_LANDING_PAGE } from '../../composables/useLandingPage'

// The refresh rate the "Mes classes" console promises for the same counters.
// Asking for data no older than that reuses the console's own request instead
// of issuing one per class page.
const LIVE_COUNT_MAX_AGE_MS = 30000

const route = useRoute()
const router = useRouter()
const groupStore = useClassGroupsStore()
const currentUser = useCurrentUserStore()
const teacherGroups = useTeacherGroupsStore()
const { isEnabled } = useFeatureFlags()
const { isAdmin: isPlatformAdmin } = useAdminViewMode()

const { t } = useTranslations({
  en: {
    classLayout: {
      myClasses: 'My classes',
      navLabel: 'Class pages',
      pageLive: 'Live',
      pageMembers: 'Learners',
      pageScenarios: 'Prepare',
      pageResults: 'Results',
      pageSettings: 'Settings',
      connected: '{live}/{total} connected',
      loading: 'Loading the class…',
      loadError: 'Failed to load this class',
      backToClasses: 'Back to my classes',
      viewingAsAdmin: 'Viewing as administrator'
    }
  },
  fr: {
    classLayout: {
      myClasses: 'Mes classes',
      navLabel: 'Pages de la classe',
      pageLive: 'En direct',
      pageMembers: 'Apprenants',
      pageScenarios: 'Préparer',
      pageResults: 'Bilan',
      pageSettings: 'Réglages',
      connected: '{live}/{total} connectés',
      loading: 'Chargement de la classe…',
      loadError: 'Échec du chargement de la classe',
      backToClasses: 'Retour à mes classes',
      viewingAsAdmin: 'Vue en tant qu’administrateur'
    }
  }
})

interface ClassPageLink {
  name: string
  /** Its tab; a page opened from another one has none, and keeps that tab lit. */
  labelKey?: string
  under?: string
  /** Only an owner, a manager or a platform admin may open it. */
  managerOnly: boolean
}

/**
 * The pages of a class, in the order of the work: prepare, gather, follow, take
 * stock.
 *
 * One declaration drives three things — which links are drawn, which pages the
 * guard below turns away, and where a turned-away caller lands. A page cannot be
 * linked and unguarded, nor guarded and unreachable.
 */
const CLASS_PAGES: ClassPageLink[] = [
  { name: CLASS_PAGE_NAMES.scenarios, labelKey: 'classLayout.pageScenarios', managerOnly: true },
  { name: CLASS_PAGE_NAMES.members, labelKey: 'classLayout.pageMembers', managerOnly: false },
  { name: CLASS_PAGE_NAMES.live, labelKey: 'classLayout.pageLive', managerOnly: true },
  { name: CLASS_PAGE_NAMES.results, labelKey: 'classLayout.pageResults', managerOnly: true },
  { name: CLASS_PAGE_NAMES.participation, under: CLASS_PAGE_NAMES.results, managerOnly: true },
  { name: CLASS_PAGE_NAMES.commands, under: CLASS_PAGE_NAMES.results, managerOnly: true },
  { name: CLASS_PAGE_NAMES.settings, managerOnly: true }
]

const group = ref<ClassGroup | null>(null)
const ownerUser = ref<User | null>(null)
const organization = ref<Organization | null>(null)
const isLoading = ref(true)
const error = ref('')
const membersLoaded = ref(false)
const memberCountDelta = ref(0)

const groupId = computed(() => (route.params.id as string) || '')
const subgroups = computed<ClassGroup[]>(() => group.value?.subGroups || group.value?.sub_groups || [])
const parentClass = computed<ClassGroup | null>(() => group.value?.parent_group || group.value?.parentGroup || null)

const isOwner = computed(() => !!group.value && group.value.owner_user_id === currentUser.userId)

// An organization's managers manage every class of it without a seat on the
// roster, like ocf-core's CanUserManageGroup and its GroupRole gate.
const membershipsStore = useUserMembershipsStore()
const isOrgManager = computed(() =>
  !!group.value?.organization_id && membershipsStore.canManageOrg(group.value.organization_id)
)

const groupMembers = useGroupMembers({
  groupId,
  currentUserId: computed(() => currentUser.userId),
  canManageMembers: computed(() => isPlatformAdmin.value || isOwner.value || isOrgManager.value)
})

const isManager = computed(() => {
  const membership = groupMembers.members.value.find(member => member.user_id === currentUser.userId)
  return isRoleAtLeast(membership?.role, 'manager')
})

const canManageClass = computed(() => isPlatformAdmin.value || isOwner.value || isOrgManager.value || isManager.value)
// Deleting is the creator's and the organization managers' call; a co-trainer
// may archive the class but not delete it (decided 2026-10-08). The same people
// rank as a class owner, so they alone may name one (ClassMembersPage).
const canDeleteClass = computed(() => isPlatformAdmin.value || isOwner.value || isOrgManager.value)

/**
 * Whether the caller's rights are settled.
 *
 * A platform admin, the class owner and the organization's managers are proven
 * by the class payload itself;
 * a manager can only be recognised by finding themselves in the roster, which
 * arrives later. Waiting for the roster in the first two cases would reserve an
 * owner's own pages for a round trip they do not need.
 */
const isRoleResolved = computed(() => isPlatformAdmin.value || isOwner.value || isOrgManager.value || membersLoaded.value)

/**
 * The banner as the caller sees it. While the role is unsettled every link is
 * drawn, the privileged ones as inert placeholders in their final position, so
 * nothing appears under the cursor of a teacher already reaching for a page.
 */
const bannerPages = computed(() =>
  CLASS_PAGES
    .filter(page => page.labelKey && (!page.managerOnly || canManageClass.value || !isRoleResolved.value))
    .map(page => ({ name: page.name, label: t(page.labelKey!), reserved: page.managerOnly && !canManageClass.value }))
)

/** The lit tab: the page's own, or the one it was opened from. */
const currentTab = computed(() => CLASS_PAGES.find(page => page.name === route.name)?.under ?? route.name)

/**
 * Where a caller goes when the page they asked for is not theirs to open: the
 * first page they can, in the order the banner lists them. That is the live
 * class for a teacher and the roster for a learner — one rule, no special case.
 */
const fallbackPage = computed(() =>
  CLASS_PAGES.find(page => !page.managerOnly || canManageClass.value)
)

const memberCount = computed(() => {
  const roster = membersLoaded.value
    ? groupMembers.members.value.length
    : group.value?.member_count ?? 0
  return roster + memberCountDelta.value
})

const liveSessionCount = computed(() => teacherGroups.liveSessionCountOf(groupId.value))

/**
 * The class as the banner counts it: its APPRENANTS (issue #480), from the same
 * console payload the live count above comes from, so numerator and denominator
 * are computed over one population.
 *
 * The roster answers only for a backend that does not report the apprenants yet,
 * and for a class the caller merely attends — where the label is hidden anyway.
 * It counts the teaching staff, which is why it is the fallback and not the rule.
 */
const learnerCount = computed(() =>
  teacherGroups.learnerCountOf(groupId.value) ?? memberCount.value
)

/**
 * "7/12 connectés", or empty while the live count is unknown — for a class the
 * caller does not teach it stays unknown, since the console endpoint only
 * answers for the classes they manage. The slot is held either way.
 */
const connectedLabel = computed(() => {
  if (liveSessionCount.value === undefined || !group.value) return ''
  return t('classLayout.connected', { live: liveSessionCount.value, total: learnerCount.value })
})

const connectedPlaceholder = computed(() => t('classLayout.connected', { live: 0, total: 0 }))

async function loadClass(): Promise<void> {
  const data = await groupStore.getOne(groupId.value, ['ParentGroup', 'SubGroups', 'SubGroups.Members'])
  group.value = data

  if (data.owner_user_id) {
    try {
      ownerUser.value = await userService.getUserById(data.owner_user_id)
    } catch (err) {
      console.error('Failed to load class owner:', err)
      ownerUser.value = null
    }
  }

  if (data.organization_id) {
    try {
      const response = await axios.get(`/organizations/${data.organization_id}`)
      organization.value = response.data
    } catch (err) {
      console.error('Failed to load class organization:', err)
      organization.value = null
    }
  }
}

async function loadRoster(): Promise<void> {
  try {
    await groupMembers.loadMembers()
  } finally {
    membersLoaded.value = true
  }
}

/**
 * Refetches the class and its roster.
 *
 * It ends the loading state but never starts one: a page refreshing after it
 * saved the class must not replace what the teacher is looking at with a
 * spinner. Opening a class is the case where there IS nothing worth keeping, and
 * the two callers below say so by blanking the page themselves first.
 */
async function reload(): Promise<void> {
  error.value = ''
  memberCountDelta.value = 0

  try {
    await loadClass()
  } catch (err: any) {
    // A class the caller may not open is a wrong door, not a message to sit and
    // read: send them back to the console. Anything else — network, server —
    // stays on screen saying what happened.
    const status = err?.response?.status
    if (status === 403 || status === 404) {
      router.replace('/my-classes')
      return
    }
    error.value = err?.response?.data?.error_message || err?.message || t('classLayout.loadError')
    return
  } finally {
    isLoading.value = false
  }

  await loadRoster()
}

function applyMemberCountDelta(delta: number): void {
  // The roster behind the banner count is this layout's own fetch; a page adding
  // or removing a member changes ITS list, not this one. Carrying the difference
  // keeps the banner honest without refetching a roster for a number.
  memberCountDelta.value += delta

  // The apprenant count is core's to compute — a delta cannot know whether the
  // person just added is a learner or an assistant. useGroupMembers marks the
  // console cache stale on every membership change, so asking for it again is
  // what moves the banner's denominator; without this the class the teacher is
  // filling right now would keep answering with the count it opened on.
  teacherGroups.ensureLoaded(LIVE_COUNT_MAX_AGE_MS)
}

provideClassContext({
  groupId,
  group,
  subgroups,
  ownerUser,
  organization,
  memberCount,
  isPlatformAdmin,
  isOwner,
  isManager,
  isOrgManager,
  canManageClass,
  canDeleteClass,
  reload,
  applyMemberCountDelta
})

/** Turns a caller away from a page their role does not open, once it is known. */
function enforcePageAccess(): void {
  if (!isRoleResolved.value) return

  const page = CLASS_PAGES.find(candidate => candidate.name === route.name)
  if (!page || !page.managerOnly || canManageClass.value) return

  router.replace(
    fallbackPage.value
      ? { name: fallbackPage.value.name, params: { id: groupId.value } }
      : '/my-classes'
  )
}

onMounted(async () => {
  if (!isEnabled('class_groups')) {
    router.push(DEFAULT_LANDING_PAGE)
    return
  }

  // `isLoading` already starts true: this is the first paint of the class.
  teacherGroups.ensureLoaded(LIVE_COUNT_MAX_AGE_MS)
  await reload()
})

// Another class entirely — subgroup links, the parent link, browser back and
// forward. Nothing of the class being left may survive into the one arriving,
// its name in the banner least of all.
watch(groupId, async () => {
  isLoading.value = true
  group.value = null
  ownerUser.value = null
  organization.value = null
  // The roster goes too, not just the flag: kept, it would answer "is the caller
  // a manager here?" about the class they just left, and briefly offer the
  // teaching pages of a class they only attend.
  membersLoaded.value = false
  groupMembers.members.value = []
  teacherGroups.ensureLoaded(LIVE_COUNT_MAX_AGE_MS)
  await reload()
})

watch([() => route.name, isRoleResolved, canManageClass], enforcePageAccess)
</script>

<template>
  <PageFrame class="class-layout">
    <!-- The only chrome every page of a class shares. -->
    <div class="class-banner">
      <router-link to="/my-classes" class="crumb-link">{{ t('classLayout.myClasses') }}</router-link>
      <div class="labinux-class-title">
        <!-- A group reads under its class: "Linux B3 › Groupe A" (decision 9). -->
        <h1 v-if="group" class="crumb-current">
          <template v-if="parentClass"><router-link :to="`/classes/${parentClass.id}`" class="labinux-class-parent" data-testid="class-parent">{{ parentClass.display_name }}</router-link> › </template>{{ group.display_name }}
        </h1>
        <span v-else class="crumb-skeleton" :aria-label="t('classLayout.loading')"></span>

        <AdminBadge
          v-if="isPlatformAdmin && !isOwner && !isManager"
          :tooltip="t('classLayout.viewingAsAdmin')"
        />

        <!-- Always drawn, hidden until the count is known: the banner must not
             grow a line under the teacher once the console cache answers. -->
        <span class="banner-live" :class="{ 'is-pending': !connectedLabel }">
          <span class="banner-live-dot" aria-hidden="true"></span>
          {{ connectedLabel || connectedPlaceholder }}
        </span>
        <!-- Its place is kept while the role is unsettled. -->
        <Button v-if="canManageClass || !isRoleResolved" variant="ghost" :class="{ 'is-pending': !canManageClass }" :to="`/classes/${groupId}/settings`" :aria-current="route.name === CLASS_PAGE_NAMES.settings ? 'page' : undefined" data-testid="class-settings">{{ t('classLayout.pageSettings') }}</Button>
      </div>

      <nav class="class-nav" :aria-label="t('classLayout.navLabel')" :aria-busy="!isRoleResolved">
        <template v-for="page in bannerPages" :key="page.name">
          <span v-if="page.reserved" class="cnav cnav-reserved">{{ page.label }}</span>
          <router-link
            v-else
            class="cnav"
            :to="{ name: page.name, params: { id: groupId } }"
            :aria-current="currentTab === page.name ? 'page' : undefined"
          >{{ page.label }}</router-link>
        </template>
      </nav>
    </div>

    <div v-if="isLoading" class="class-state">
      <Loader2 :size="24" class="ocf-spin" aria-hidden="true" />
      {{ t('classLayout.loading') }}
    </div>

    <div v-else-if="error" class="class-state class-state-error">
      <TriangleAlert :size="24" aria-hidden="true" />
      <p>{{ error }}</p>
      <router-link to="/my-classes" class="btn btn-primary">
        {{ t('classLayout.backToClasses') }}
      </router-link>
    </div>

    <!--
      Keyed by class id so a page is torn down and rebuilt when the teacher moves
      to another class (subgroup links, browser back/forward). The pages load
      their data on mount only, and a class change is a param change, which by
      itself reuses the page component. The load below does blank the page in
      passing, but only when it is slow enough to paint — the key is what makes
      the rebuild independent of that timing.
    -->
    <div v-else-if="group" class="class-page">
      <router-view :key="groupId" />
    </div>
  </PageFrame>
</template>

<style scoped>
/* The banner and the page under it bring their own room. */
.class-layout {
  gap: 0;
}

.class-banner {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.crumb-link {
  align-self: flex-start;
  padding: 6px 0;
  font-size: var(--font-size-control);
  color: var(--color-link);
  text-decoration: none;
}

.crumb-link:hover {
  text-decoration: underline;
}

.labinux-class-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm) var(--spacing-md);
  min-height: 44px;
}

.crumb-current {
  margin: 0;
  font-size: var(--font-size-2xl);
  color: var(--color-text-primary);
}

.labinux-class-parent {
  color: var(--color-link);
  text-decoration: none;
}

/* Holds the class name's line while it loads, so the banner never grows. */
.crumb-skeleton {
  display: inline-block;
  width: 12rem;
  height: 1em;
  border-radius: var(--border-radius-sm);
  background: var(--color-bg-tertiary);
}

.banner-live {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin-left: auto;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-success-text);
  font-variant-numeric: tabular-nums;
}

/* Reserved, not removed: the slot keeps its width while the count is unknown. */
.is-pending {
  visibility: hidden;
}

.banner-live-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--border-radius-full);
  background: var(--color-success);
}

.class-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  border-bottom: var(--border-width-medium) solid var(--color-border-light);
}

.cnav {
  display: inline-flex;
  align-items: center;
  min-height: 46px;
  margin-bottom: calc(-1 * var(--border-width-medium));
  padding: 0 18px;
  border-bottom: var(--border-width-medium) solid transparent;
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.cnav:hover {
  color: var(--color-text-primary);
}

.cnav:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}

/* Styled off the ARIA state so what the page announces and what it looks like
   cannot drift apart. */
.cnav[aria-current='page'] {
  border-bottom-color: var(--color-primary);
  color: var(--color-link);
}

/* A page whose availability is still being determined: it holds its final
   position but must not read or behave as usable yet. */
.cnav-reserved,
.cnav-reserved:hover {
  color: var(--color-text-muted);
  opacity: 0.55;
  cursor: default;
}

.class-page {
  padding: var(--spacing-md) 0;
}

.class-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-2xl);
  gap: var(--spacing-md);
  color: var(--color-text-secondary);
}

.class-state svg {
  color: var(--color-primary);
}

.class-state-error svg {
  color: var(--color-danger);
}

@media (max-width: 768px) {
  .banner-live {
    margin-left: 0;
  }

  .cnav {
    padding: 0 10px;
  }
}

</style>
