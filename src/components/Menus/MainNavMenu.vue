<template>
  <div class="main-menu" :class="{ collapsed: isMenuCollapsed }">
    <nav class="menu-nav">
      <div class="menu-top">
        <ul>
          <li class="ocf-nav-direct-entry">
            <router-link
              to="/welcome"
              class="category-header ocf-nav-direct-link"
              :class="{ 'is-section-active': isOnWelcome }"
              :title="isMenuCollapsed ? tNav('nav.home') : ''"
              @click="handleMenuItemClick()"
            >
              <House class="nav-lucide" :size="20" :stroke-width="2" aria-hidden="true" />
              <span class="menu-text category-title">{{ tNav('nav.home') }}</span>
            </router-link>
          </li>
          <!-- Never disabled: in a personal context the console IS the path to
               creating a team org, so locking the door here would orphan it. -->
          <li v-if="showMyClasses" class="ocf-nav-direct-entry my-classes-entry">
            <router-link
              to="/my-classes"
              class="category-header ocf-nav-direct-link my-classes-header"
              :class="{ 'is-section-active': isInMyClassesSection }"
              :title="isMenuCollapsed ? t('navigation.myClassesTitle') : ''"
              @click="handleMenuItemClick()"
            >
              <Users class="nav-lucide" :size="20" :stroke-width="2" aria-hidden="true" />
              <span class="menu-text category-title">{{ t('navigation.myClasses') }}</span>
            </router-link>
          </li>
          <!-- Beside the classes: a trainer gives a class its paths. -->
          <li v-if="managePage && !learnsHere" class="ocf-nav-direct-entry" data-testid="manage-paths-entry">
            <router-link
              :to="managePage"
              class="category-header ocf-nav-direct-link"
              :class="{ 'is-section-active': route.path === managePage }"
              :title="isMenuCollapsed ? tNav('nav.managePathsTitle') : ''"
              @click="handleMenuItemClick()"
            >
              <ListOrdered class="nav-lucide" :size="20" :stroke-width="2" aria-hidden="true" />
              <span class="menu-text category-title">{{ tNav('nav.managePaths') }}</span>
              <AdminBadge v-if="managePathsAdminOnly && !isMenuCollapsed" icon-only />
            </router-link>
          </li>
          <template v-for="category in filteredTopCategories" :key="category.key">
          <!-- One page to offer: nothing to unfold. -->
          <li v-if="pageAlone(category)" class="ocf-nav-direct-entry" :data-category="category.key">
            <router-link
              :to="category.items[0].route"
              class="category-header ocf-nav-direct-link"
              :class="{ 'is-section-active': isCategoryActive[category.key] }"
              :title="isMenuCollapsed ? category.items[0].title : ''"
              @click="handleMenuItemClick()"
            >
              <component :is="category.icon" class="nav-lucide" :size="20" :stroke-width="2" aria-hidden="true" />
              <span class="menu-text category-title">{{ category.items[0].label }}</span>
            </router-link>
          </li>
          <NavCategory
            v-else
            :categoryKey="category.key"
            :label="category.label"
            :adminOnly="!category.allowedRoles.includes('member')"
            :icon="category.icon"
            :expanded="expandedCategories[category.key]"
            :hasActiveItem="isCategoryActive[category.key]"
            :collapsed="isMenuCollapsed ?? false"
            :disabled="category.disabled"
            :disabledTooltip="category.disabledTooltip"
            :popupStyle="isMenuCollapsed && menuPositions[category.key] ? {
              top: menuPositions[category.key].top + 'px',
              left: menuPositions[category.key].left + 'px'
            } : undefined"
            @toggle="toggleCategory"
          >
            <NavMenuItem
              v-for="item in category.items"
              :key="item.route"
              :to="item.disabled ? '' : item.route"
              :label="item.label"
              :icon="item.icon"
              :tooltip="item.disabled ? item.disabledTooltip : (isMenuCollapsed ? item.title : '')"
              :disabled="category.disabled || item.disabled"
              @click="handleMenuItemClick"
            />
          </NavCategory>
          </template>
          <li v-if="helpDocumentationEnabled" class="ocf-nav-direct-entry">
            <router-link
              to="/help"
              class="category-header ocf-nav-direct-link"
              :class="{ 'is-section-active': isInHelp }"
              :title="isMenuCollapsed ? tNav('nav.help') : ''"
              @click="handleMenuItemClick()"
            >
              <CircleHelp class="nav-lucide" :size="20" :stroke-width="2" aria-hidden="true" />
              <span class="menu-text category-title">{{ tNav('nav.help') }}</span>
            </router-link>
          </li>
        </ul>
      </div>
      <div class="menu-bottom" :class="{ 'bottom-collapsed': isBottomCollapsed }">
        <div class="menu-bottom-toggle" @click="isBottomCollapsed = !isBottomCollapsed">
          <span v-if="!isMenuCollapsed" class="menu-bottom-toggle-label">{{ t('navigation.more') }}</span>
          <ChevronUp class="menu-bottom-toggle-icon" :class="{ rotated: isBottomCollapsed }" :size="20" :stroke-width="2" aria-hidden="true" />
        </div>
        <ul v-show="!isBottomCollapsed">
          <NavCategory
            v-for="category in filteredBottomCategories"
            :key="category.key"
            :categoryKey="category.key"
            :label="category.label"
            :adminOnly="!category.allowedRoles.includes('member')"
            :icon="category.icon"
            :expanded="expandedCategories[category.key]"
            :hasActiveItem="isCategoryActive[category.key]"
            :collapsed="isMenuCollapsed ?? false"
            :disabled="category.disabled"
            :disabledTooltip="category.disabledTooltip"
            :popupStyle="isMenuCollapsed && menuPositions[category.key] ? {
              top: menuPositions[category.key].top + 'px',
              left: menuPositions[category.key].left + 'px'
            } : undefined"
            @toggle="toggleCategory"
          >
            <NavMenuItem
              v-for="item in category.items"
              :key="item.route"
              :to="item.disabled ? '' : item.route"
              :label="item.label"
              :icon="item.icon"
              :tooltip="item.disabled ? item.disabledTooltip : (isMenuCollapsed ? item.title : '')"
              :disabled="category.disabled || item.disabled"
              @click="handleMenuItemClick"
            />
          </NavCategory>
        </ul>
        <!-- Outside the folded list: an administrator must not have to look for it. -->
        <ul v-if="showAdminLink">
          <li class="admin-direct-link">
            <router-link
              to="/admin"
              class="admin-link"
              :title="isMenuCollapsed ? t('navigation.administration') : ''"
            >
              <Shield class="nav-lucide" :size="20" :stroke-width="2" aria-hidden="true" />
              <span class="menu-text">{{ t('navigation.administration') }}</span>
            </router-link>
          </li>
        </ul>
      </div>
    </nav>
  </div>
</template>

<script setup lang="ts">
import NavCategory from './NavCategory.vue'
import type { Component } from 'vue'
import { Archive, Book, House, BookOpen, Building2, CalendarDays, ChevronUp, CircleHelp, CreditCard, FileText, FlaskConical, Gauge, History, IdCard, KeyRound, Layers, LayoutGrid, List, ListOrdered, ListTree, Network, Route, Server, Shield, Tags, Users, Wrench } from 'lucide-vue-next'
import NavMenuItem from './NavMenuItem.vue'
import { useCoursesStore } from '../../stores/courses.ts';
import { useCurrentUserStore } from '../../stores/currentUser.ts';
import { useSchedulesStore } from '../../stores/schedules.ts';
import { useThemesStore } from '../../stores/themes.ts';
import { useGenerationsStore } from '../../stores/generations.ts';
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from "vue-i18n"
import { useTerminalsStore } from '../../stores/terminals.ts';
import { useUserTerminalKeysStore } from '../../stores/userTerminalKeys.ts';
import { useSubscriptionPlansStore } from '../../stores/subscriptionPlans.ts';
import { useBillingAddressesStore } from '../../stores/billingAddresses.ts';
import { usePaymentMethodsStore } from '../../stores/paymentMethods.ts';
import { useInvoicesStore } from '../../stores/invoices.ts';
import { useSubscriptionsStore } from '../../stores/subscriptions.ts';
import { useClassGroupsStore } from '../../stores/classGroups.ts';
import { useSubscriptionBatchesStore } from '../../stores/subscriptionBatches.ts';
import { useOrganizationsStore } from '../../stores/organizations.ts';
import { useFeatureFlags } from '../../composables/useFeatureFlags';
import { useSeatPurchaseEligibility } from '../../composables/useSeatPurchaseEligibility';
import { useScenarioEditorAccess } from '../../composables/useScenarioEditorAccess';
import { usePermissions } from '../../composables/usePermissions';
import { usePermissionsStore } from '../../stores/permissions';
import { useLearnsHere } from '../../composables/useLearnsHere';
import { useMachineTemplatesStore } from '../../stores/machineTemplates';
import { useMenuCategories } from '../../composables/useMenuCategories';
import { useTranslations } from '../../composables/useTranslations';
import { useManagePathsPage } from '../../composables/useManagePathsPage';
import AdminBadge from '../Common/AdminBadge.vue';
import { isAssignedSubscription } from '../../utils/subscriptionHelpers';

// Translations for nav-specific messages (gray-out tooltips)
const { t: tNav } = useTranslations({
  fr: {
    nav: {
      featureAvailableInOrg: "Disponible dans {orgName}. Changez d'organisation pour y accéder",
      featureNotInCurrentOrg: "Non disponible dans cette organisation. Changez d'organisation pour y accéder",
      help: 'Aide',
      home: 'Accueil',
      paths: 'Parcours',
      managePaths: 'Gérer les parcours',
      managePathsTitle: 'Créer les parcours de votre organisation',
      pathsTitle: 'Des suites de labs à faire dans l\'ordre',
    }
  },
  en: {
    nav: {
      featureAvailableInOrg: 'Available in {orgName}. Switch organization to access',
      featureNotInCurrentOrg: 'Not available in current organization. Switch organization to access',
      help: 'Help',
      home: 'Home',
      paths: 'Learning paths',
      managePaths: 'Manage learning paths',
      managePathsTitle: 'Create your organization\'s learning paths',
      pathsTitle: 'Series of labs to play in order',
    }
  }
})

// Permissions store for feature availability checks across orgs
const permissionsStoreInstance = usePermissionsStore()
const machineTemplatesStore = useMachineTemplatesStore()

// Props
const props = defineProps<{
  isMenuCollapsed?: boolean;
}>();

// Needed for i18n
useCoursesStore();
useSchedulesStore();
useThemesStore();
useGenerationsStore();
useTerminalsStore();
useUserTerminalKeysStore();
useSubscriptionPlansStore();
useBillingAddressesStore();
usePaymentMethodsStore();
useInvoicesStore();
useSubscriptionsStore();
useClassGroupsStore();
useSubscriptionBatchesStore();

const organizationsStore = useOrganizationsStore();

// Check if user has only assigned subscriptions (no personal/self-paid)
const subscriptionsStore = useSubscriptionsStore();
const { canBuyPlaces } = useSeatPurchaseEligibility()

const hasOnlyAssignedSubscription = computed(() => {
  return isAssignedSubscription(subscriptionsStore.currentSubscription)
});

// Check if user has infrastructure access (admin or org with incus_ui_enabled)
const hasInfrastructureAccess = computed(() => {
  if (currentUserStore.userRoles?.includes('administrator')) return true
  const userOrgs = organizationsStore.userOrganizations
  return userOrgs.some(org => org.incus_ui_enabled)
})

const currentUserStore = useCurrentUserStore();
const { t } = useI18n();

// Feature flags
const { createReactiveFlag, waitForInitialization } = useFeatureFlags();

// Permissions
const { hasPermission } = usePermissions();

// Scenario editor access (manager / org-owner / admin gating, #213)
const { canAccessScenarioEditor } = useScenarioEditorAccess();

// A learner's menu is their labs, their machines, the help.
const { learnsHere } = useLearnsHere()
const TRAINER_PAGES = new Set(['/lab-editor', '/terminal-sessions', '/machine-templates'])

const { managePage, adminOnly: managePathsAdminOnly } = useManagePathsPage()

// Create reactive computed values for each flag we need to check
const courseConceptionEnabled = createReactiveFlag('course_conception')
const scenariosEnabled = createReactiveFlag('scenarios')
const scenarioConceptionEnabled = createReactiveFlag('scenario_conception')
const themeCustomizationEnabled = createReactiveFlag('theme_customization')
const archiveGenerationsEnabled = createReactiveFlag('archive_generations')
const sshKeyManagementEnabled = createReactiveFlag('ssh_key_management')
const terminalManagementEnabled = createReactiveFlag('terminal_management')
const classGroupsEnabled = createReactiveFlag('class_groups')
const helpDocumentationEnabled = createReactiveFlag('help_documentation')
const machineTemplatesEnabled = createReactiveFlag('machine_templates')

// Track initialization state
const featureFlagsReady = ref(false)

// Helper function to check feature flags reactively
const isFeatureEnabled = (flagName: string): boolean => {
  switch (flagName) {
    case 'course_conception':
      return courseConceptionEnabled.value
    case 'scenarios':
      return scenariosEnabled.value
    case 'scenario_conception':
      return scenarioConceptionEnabled.value
    case 'theme_customization':
      return themeCustomizationEnabled.value
    case 'archive_generations':
      return archiveGenerationsEnabled.value
    case 'ssh_key_management':
      return sshKeyManagementEnabled.value
    case 'terminal_management':
      return terminalManagementEnabled.value
    case 'class_groups':
      return classGroupsEnabled.value
    case 'machine_templates':
      return machineTemplatesEnabled.value
    default:
      return true // Default to enabled for unknown flags
  }
}

// Types for menu items
interface MenuItem {
  route: string
  label: string
  title: string
  icon: Component
  featureFlag?: string
  hideForAssignedOnly?: boolean
  /** Shown to whoever may buy places, as in the account menu. */
  requiresSeatPurchase?: boolean
  requiresScenarioManager?: boolean
  disabled?: boolean
  disabledTooltip?: string
}

interface MenuCategory {
  key: string
  label: string
  icon: Component
  allowedRoles: string[]
  items: MenuItem[]
  featureFlag?: string
  planFeature?: string // Maps to subscription plan feature name for org-aware visibility
  routePrefixes?: string[]
  disabled?: boolean
  disabledTooltip?: string
}

const isBottomCollapsed = ref(true);

// Structure des catégories de menu
const menuCategories = computed((): MenuCategory[] => [
  {
    key: 'courses',
    label: t('navigation.courseDesign'),
    icon: BookOpen,
    // ocf-core gives courses, chapters and the rest of this category to no
    // member: every page in it would answer them with a refusal.
    allowedRoles: ['administrator'],
    featureFlag: 'course_conception',
    items: [
      {
        route: '/courses',
        label: t('courses.pageTitle'),
        title: t('courses.pageTitle'),
        icon: Book
      },
      {
        route: '/course-editor',
        label: t('navigation.courseEditor'),
        title: t('navigation.courseEditorTitle'),
        icon: Network
      },
      {
        route: '/chapters',
        label: t('chapters.pageTitle'),
        title: t('chapters.pageTitle'),
        icon: BookOpen
      },
      {
        route: '/sections',
        label: t('sections.pageTitle'),
        title: t('sections.pageTitle'),
        icon: ListTree
      },
      {
        route: '/pages',
        label: t('pages.pageTitle'),
        title: t('pages.pageTitle'),
        icon: FileText
      },
      {
        route: '/schedules',
        label: t('schedules.pageTitle'),
        title: t('schedules.pageTitle'),
        icon: CalendarDays
      },
      {
        route: '/themes',
        label: t('themes.pageTitle'),
        title: t('themes.pageTitle'),
        icon: IdCard,
        featureFlag: 'theme_customization'
      },
      {
        route: '/generations',
        label: t('generations.pageTitle'),
        title: t('generations.pageTitle'),
        icon: Archive,
        featureFlag: 'archive_generations'
      },
      {
        // AccountKeys shows the SSH keys under this same rule: change both together.
        route: '/account/keys',
        label: t('navigation.sshKeys'),
        title: t('navigation.sshKeysTitle'),
        icon: KeyRound,
        featureFlag: 'ssh_key_management'
      }
    ]
  },
  {
    key: 'scenarios',
    label: t('navigation.scenarios'),
    icon: FlaskConical,
    allowedRoles: ['administrator', 'member'],
    featureFlag: 'scenarios',
    items: [
      {
        route: '/labs',
        label: t('navigation.myLabs'),
        title: t('navigation.myLabsTitle'),
        icon: List
      },
      // A hint only: GET /learning-paths is what says which paths they may read.
      ...(permissionsStoreInstance.hasFeature('learning_paths') || currentUserStore.userRoles?.includes('administrator') ? [{
        route: '/paths',
        label: tNav('nav.paths'),
        title: tNav('nav.pathsTitle'),
        icon: Route
      }] : []),
      {
        route: '/lab-editor',
        label: t('navigation.scenarioEditor'),
        title: t('navigation.scenarioEditorTitle'),
        icon: Network,
        featureFlag: 'scenario_conception',
        requiresScenarioManager: true
      }
    ]
  },
  {
    key: 'machines',
    label: t('navigation.machines'),
    icon: Server,
    allowedRoles: ['administrator', 'member'],
    routePrefixes: ['/terminal-session'],
    items: [
      {
        route: '/my-machines',
        label: t('navigation.myMachines'),
        title: t('navigation.myMachinesTitle'),
        icon: LayoutGrid,
        featureFlag: 'terminal_management'
      },
      {
        route: '/terminal-sessions',
        label: t('navigation.machineHistory'),
        title: t('navigation.machineHistoryTitle'),
        icon: History,
        featureFlag: 'terminal_management'
      },
      // Only for those who build templates somewhere; greyed, with the store's
      // reason, where the current organization does not let them.
      ...(machineTemplatesStore.canAuthorTemplatesSomewhere ? [{
        route: '/machine-templates',
        label: t('navigation.machineTemplates'),
        title: t('navigation.machineTemplatesTitle'),
        icon: Wrench,
        featureFlag: 'machine_templates',
        requiresScenarioManager: true,
        disabled: !machineTemplatesStore.canAuthorTemplates,
        disabledTooltip: machineTemplatesStore.authoringDeniedReason
      }] : [])
    ]
  },
  {
    key: 'organizations',
    label: t('navigation.organizations'),
    icon: Building2,
    allowedRoles: ['administrator', 'member'],
    items: [
      {
        route: '/organizations',
        label: t('navigation.myOrganizations'),
        title: t('navigation.myOrganizationsTitle'),
        icon: Building2
      },
      ...(hasInfrastructureAccess.value ? [{
        route: '/infrastructure',
        label: t('navigation.infrastructure'),
        title: t('navigation.infrastructureTitle'),
        icon: Network
      }] : [])
    ]
  },
  {
    key: 'subscription',
    label: t('navigation.subscriptionLicenses'),
    icon: CreditCard,
    allowedRoles: ['administrator', 'member'],
    items: [
      {
        route: '/account/subscription',
        label: t('navigation.mySubscription'),
        title: t('navigation.mySubscriptionTitle'),
        icon: Gauge
      },
      {
        route: '/account/plans',
        label: t('navigation.availablePlans'),
        title: t('navigation.availablePlansTitle'),
        icon: Tags,
        hideForAssignedOnly: true
      },
      {
        route: '/account/places',
        label: t('navigation.manageLicenses'),
        title: t('navigation.manageLicensesTitle'),
        icon: Layers,
        requiresSeatPurchase: true
      }
    ]
  },
  {
    key: 'admin',
    label: t('navigation.administration'),
    icon: Shield,
    allowedRoles: ['administrator'],
    items: [
      {
        route: '/admin',
        label: t('navigation.adminDashboard'),
        title: t('navigation.adminDashboardTitle'),
        icon: Gauge
      }
    ]
  }
]);


// Catégories filtrées selon le rôle de l'utilisateur et les feature flags
const filteredCategories = computed(() => {
  const { getCurrentActor } = useFeatureFlags();
  const actor = getCurrentActor();
  const userRolesList = actor.roles || [];

  /**
   * Check if user has any of the allowed roles
   * Handles multi-role users (e.g., ["organization:xxx", "organization_manager:xxx", "administrator"])
   */
  const hasAnyAllowedRole = (allowedRoles: string[]): boolean => {
    // Check if ANY user role matches ANY allowed role
    return userRolesList.some(userRole => allowedRoles.includes(userRole));
  };

  return menuCategories.value
    .filter(category => {
      // Vos organisations is for anyone who belongs to a team organisation,
      // learners included and whatever the active context (#457).
      if (category.key === 'organizations' && !organizationsStore.businessOrganizations.length) {
        return false
      }
      // Check role access - user must have at least ONE of the allowed roles
      if (!hasAnyAllowedRole(category.allowedRoles)) {
        return false
      }
      // Check category-level feature flag
      if (category.featureFlag) {
        const flagEnabled = isFeatureEnabled(category.featureFlag)
        if (!flagEnabled) {
          // Feature flag is off — check if the plan feature is available in any org (gray-out)
          if (category.planFeature && permissionsStoreInstance.isFeatureInAnyOrg(category.planFeature)) {
            return true // Keep in list, will be marked disabled in map step
          }
          return false // Not available anywhere — hide completely
        }
      }
      return true
    })
    .map(category => {
      // Determine if category should be disabled (available in another org, not current)
      let disabled = false
      let disabledTooltip = ''

      if (category.planFeature) {
        const inCurrentOrg = permissionsStoreInstance.hasFeature(category.planFeature)
        const inAnyOrg = permissionsStoreInstance.isFeatureInAnyOrg(category.planFeature)

        if (!inCurrentOrg && inAnyOrg) {
          disabled = true
          const orgName = permissionsStoreInstance.getOrgWithFeature(category.planFeature)
          disabledTooltip = orgName
            ? tNav('nav.featureAvailableInOrg', { orgName })
            : tNav('nav.featureNotInCurrentOrg')
        }
      }

      return {
        ...category,
        disabled,
        disabledTooltip,
        items: category.items.filter(item => {
          if (learnsHere.value && TRAINER_PAGES.has(item.route)) return false
          // Hide items marked as not for assigned-only users
          if (item.hideForAssignedOnly && hasOnlyAssignedSubscription.value) {
            return false
          }
          if (item.requiresSeatPurchase && !canBuyPlaces.value) return false
          // Hide items that require scenario-manager access (#213)
          if (item.requiresScenarioManager && !canAccessScenarioEditor.value) {
            return false
          }
          // Check item-level feature flag if it exists
          if (item.featureFlag) {
            return isFeatureEnabled(item.featureFlag)
          }
          // Include items without feature flags
          return true
        })
      }
    })
    .filter(category => category.items.length > 0) // Remove categories with no visible items
});

// Split categories into top (functional) and bottom (utility/admin) sections
// "Mes classes" is the teacher's home, above the categories: for those the
// backend lets see classes, with the classes switch on, and not for a learner.
// The Groupes category it once read this from is gone; the organisation's
// Classes page replaces its pages (#457).
const route = useRoute()

const showMyClasses = computed(() =>
  !learnsHere.value && hasPermission('view_groups') && isFeatureEnabled('class_groups'))

// A class page (/classes/:id/…) is a page OF "Mes classes", not a destination
// beside it: the entry has to stay lit there, or the teacher browses a class
// with nothing selected in the menu. Routes declare their parent entry in their
// meta rather than the menu matching URL prefixes, so moving or adding a class
// page cannot silently unlight the entry.
const isInMyClassesSection = computed(() => route.meta.navParent === 'my-classes')
const isOnWelcome = computed(() => route.path === '/welcome')
const isInHelp = computed(() => route.path.startsWith('/help'))

const pageAlone = (category: MenuCategory) => !category.disabled && category.items.length === 1 && !category.items[0].disabled

const bottomCategoryKeys = new Set(['subscription', 'admin'])

const filteredTopCategories = computed(() =>
  filteredCategories.value.filter(c => !bottomCategoryKeys.has(c.key))
)
const filteredBottomCategories = computed(() =>
  filteredCategories.value.filter(c => bottomCategoryKeys.has(c.key) && c.key !== 'admin')
)

// Admin is rendered as a direct link, not an expandable category
const showAdminLink = computed(() =>
  filteredCategories.value.some(c => c.key === 'admin')
)

// Use shared composable for category expansion, position, active state, and outside click
const {
  expandedCategories,
  menuPositions,
  toggleCategory,
  isCategoryActive,
  handleMenuItemClick
} = useMenuCategories(
  () => menuCategories.value,
  {
    isCollapsed: () => props.isMenuCollapsed ?? false,
    menuSelector: '.main-menu'
  }
)

onMounted(async () => {
  // The plan's features decide the learning paths and templates entries; no
  // page may have asked for them yet.
  permissionsStoreInstance.ensureEffectiveFeaturesLoaded().catch(() => {})
  // Wait for feature flags to be initialized from backend
  await waitForInitialization();
  featureFlagsReady.value = true;
});
</script>

<style scoped>
.main-menu {
  background-color: var(--color-gray-800);
  color: var(--color-white);
  height: 100%;
  padding: var(--spacing-lg);
  animation: fadeIn 0.5s ease-in-out;
  transition: width var(--transition-slow) ease;
  overflow: hidden;
}

.menu-nav {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.menu-top {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.menu-bottom {
  flex-shrink: 0;
  border-top: 1px solid var(--color-gray-600);
}

.menu-bottom-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) var(--spacing-md);
  cursor: pointer;
  color: var(--color-gray-400);
  font-size: var(--font-size-xs);
  user-select: none;
  transition: color var(--transition-slow);
}

.menu-bottom-toggle:hover {
  color: var(--color-white);
}

.menu-bottom-toggle-icon {
  transition: transform var(--transition-slow) ease;
  font-size: 10px;
}

.menu-bottom-toggle-icon.rotated {
  transform: rotate(180deg);
}

/* The lucide icons sit in the 20 px box of the FontAwesome ones. */
.nav-lucide {
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  margin-right: var(--spacing-md);
}

.main-menu.collapsed .nav-lucide {
  margin-right: 0;
}

/* "Mes classes" and "Aide" — direct links dressed exactly like a category
   header, so they read as peers of the categories, not stray items.
   Visual rules mirror NavCategory's .category-header (scoped there, so restated). */
.ocf-nav-direct-entry {
  margin-bottom: var(--spacing-sm);
  position: relative;
}

.ocf-nav-direct-link {
  display: flex;
  align-items: center;
  padding: var(--spacing-md);
  color: var(--color-white);
  background-color: var(--color-gray-700);
  border-radius: var(--border-radius-sm);
  cursor: pointer;
  transition: background-color var(--transition-slow), transform var(--transition-slow);
  user-select: none;
  min-height: 50px;
  box-sizing: border-box;
  text-decoration: none;
}

.ocf-nav-direct-link:hover {
  background-color: var(--color-gray-600);
  transform: translateX(3px);
}

/* Lit on the page itself, and for My classes on every page of a class reached from it. */
.ocf-nav-direct-link.router-link-active,
.ocf-nav-direct-link.is-section-active {
  background-color: var(--color-gray-600);
}

.ocf-nav-direct-link i:first-child {
  width: 20px;
  text-align: center;
  margin-right: var(--spacing-md);
  flex-shrink: 0;
}

.main-menu.collapsed {
  width: 80px;
}

.menu-nav ul {
  list-style-type: none;
  padding: 0;
  margin: 0;
}

/* Hide menu-text in collapsed mode — only in category headers and admin link, not in popup submenus */
.main-menu.collapsed :deep(.category-header .menu-text),
.main-menu.collapsed .admin-link .menu-text {
  opacity: 0;
  width: 0;
  height: 0;
}

/* Animation d'apparition */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .main-menu {
    position: fixed;
    z-index: 1000;
  }
}

/* Administration direct link */
.admin-direct-link {
  margin-top: var(--spacing-sm);
}

.admin-link {
  display: flex;
  align-items: center;
  padding: var(--spacing-md);
  color: var(--color-white);
  text-decoration: none;
  background: linear-gradient(135deg, var(--color-danger) 0%, var(--color-danger-hover) 100%);
  border: var(--border-width-thin) solid var(--color-danger-hover);
  border-radius: var(--border-radius-sm);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: background var(--transition-slow), transform var(--transition-slow);
  min-height: 50px;
  box-sizing: border-box;
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-sm);
}

.admin-link i {
  width: 20px;
  text-align: center;
  margin-right: var(--spacing-md);
  flex-shrink: 0;
}

.admin-link:hover {
  background: linear-gradient(135deg, var(--color-danger-hover) 0%, var(--color-danger-dark) 100%);
  transform: translateX(3px);
}

.admin-link.router-link-active {
  background: linear-gradient(135deg, var(--color-danger-dark) 0%, var(--color-danger-darker) 100%);
}

/* Collapsed mode admin link */
.main-menu.collapsed .admin-link {
  justify-content: center;
  min-height: 50px;
}

.main-menu.collapsed .admin-link i {
  margin: 0;
}

.main-menu.collapsed .admin-link:hover {
  transform: none;
}

.main-menu.collapsed .admin-link:hover::after {
  content: attr(title);
  position: absolute;
  left: 85px;
  top: 50%;
  transform: translateY(-50%);
  background-color: var(--color-bg-dark);
  color: var(--color-text-primary);
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-sm);
  white-space: nowrap;
  z-index: 5000;
  border: var(--border-width-thin) solid var(--color-border-medium);
  box-shadow: var(--shadow-md);
  font-size: var(--font-size-sm);
  pointer-events: none;
}

.admin-direct-link {
  position: relative;
}
</style>