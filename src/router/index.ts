/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.

 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.

 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 * 
 * See the LICENSE file for more information.
 */

import { createRouter, createWebHistory, RouteRecordRaw, type RouteLocation } from 'vue-router';
import { useCurrentUserStore } from '../stores/currentUser';
import { classroomRefusalRedirect } from './classroomGuard';
import { featureFlagService } from '../services/features';
import { useSettingsNavigation } from '../composables/useSettingsNavigation';
import { getCurrentActorRoles } from '../composables/useFeatureFlags';
import { useScenarioEditorAccess } from '../composables/useScenarioEditorAccess';
import { useAdminViewMode } from '../composables/useAdminViewMode';
import { useUserMembershipsStore } from '../stores/userMemberships';
import { COMPANY } from '../config/company';
import Layout from '../components/Layout.vue';
import Courses from '../components/Pages/Courses.vue';
import Chapters from '../components/Pages/Chapters.vue';
import Sections from '../components/Pages/Sections.vue';
import Pages from '../components/Pages/Pages.vue';
import Schedules from '../components/Pages/Schedules.vue';
import CourseDetails from '../components/Pages/CourseDetails.vue';
import ChapterDetails from '../components/Pages/ChapterDetails.vue';
import SectionDetails from '../components/Pages/SectionDetails.vue';
import CourseEditor from '../components/Pages/CourseEditor.vue';
import User from '../components/Pages/User.vue';
import Generations from '../components/Pages/Generations.vue';
import Themes from '../components/Pages/Themes.vue';
import UserTerminalKeys from '../components/Pages/UserTerminalKeys.vue';
import ClassGroups from '../components/Pages/ClassGroups.vue';
import GroupMembers from '../components/Pages/GroupMembers.vue';
import { classPageForRetiredTab, CLASS_PAGE_NAMES, pageForAnalyticsLink } from './classPages';
import GroupHierarchyEditor from '../components/Pages/GroupHierarchyEditor.vue';
import Organizations from '../components/Pages/Organizations.vue';
import OrganizationDetail from '../components/Pages/OrganizationDetail.vue';
import BulkImport from '../components/Pages/BulkImport.vue';
import { labPathRedirects } from './labPathRedirects';

const basicRoutes = [
  // Marketing lives on www.labinux.com. A signed-in user is sent on by the guard on Login.
  { path: '/', redirect: { name: 'Login' } },
  ...labPathRedirects,
  { path: '/login', name: 'Login', component: () => import('../components/Pages/Login.vue'), meta: { requiresAuth: false } },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../components/Pages/Register.vue'),
    meta: { requiresAuth: false }
  },
  // Prices moved to the marketing site; keep old links and indexed URLs working.
  {
    path: '/pricing',
    component: { render: () => null },
    meta: { requiresAuth: false },
    // Let the navigation through so the app's first navigation still completes.
    beforeEnter: () => {
      window.location.replace(`${COMPANY.website}/tarifs`);
    }
  },
  {
    path: '/verify-email',
    name: 'VerifyEmail',
    component: () => import('../components/Pages/VerifyEmail.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/password-reset',
    name: 'PasswordReset',
    component: () => import('../components/Pages/PasswordReset.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: () => import('../components/Pages/PasswordReset.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/reset-password',
    name: 'ResetPassword',
    component: () => import('../components/Pages/PasswordReset.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/force-change-password',
    name: 'ForceChangePassword',
    component: () => import('../components/Pages/ForcePasswordChange.vue'),
    meta: { requiresAuth: true }
  },
  // Legal notices (public, no auth required)
  {
    path: '/legal',
    name: 'Legal',
    component: () => import('../components/Pages/Legal.vue'),
    meta: { requiresAuth: false }
  },
  // Terms of service (public, no auth required): a buyer has to be able to read
  // them BEFORE paying, not only in the signup modal.
  {
    path: '/terms',
    name: 'Terms',
    component: () => import('../components/Pages/Terms.vue'),
    meta: { requiresAuth: false }
  },
  // Privacy policy (public, no auth required)
  {
    path: '/privacy',
    name: 'Privacy',
    component: () => import('../components/Pages/Privacy.vue'),
    meta: { requiresAuth: false }
  },
  // Public help route for non-authenticated users
  {
    path: '/help-public',
    name: 'HelpPublicLayout',
    component: () => import('../components/Pages/HelpPublicLayout.vue'),
    meta: { requiresAuth: false },
    // The article routes are added under this one by registerHelpRoutes.
    children: [
      { path: '', name: 'HelpPublic', component: () => import('../components/Pages/Help.vue'), meta: { requiresAuth: false } }
    ]
  },
  // The weekly public challenges: played without an account, in the browser.
  {
    path: '/challenges',
    name: 'PublicChallenges',
    component: () => import('../components/Pages/PublicChallenges.vue'),
    meta: { requiresAuth: false }
  },
  // The links of the challenge e-mails: confirm an address, leave the list,
  // see the times kept. The token in ?t= is the link's own.
  ...([
    ['/challenges/confirm', 'PublicChallengeConfirm', 'confirm'],
    ['/challenges/unsubscribe', 'PublicChallengeUnsubscribe', 'unsubscribe'],
    ['/challenges/my-times', 'PublicChallengeTimes', 'results']
  ] as const).map(([path, name, mode]) => ({
    path,
    name,
    component: () => import('../components/Pages/PublicChallengeEmail.vue'),
    props: { mode },
    meta: { requiresAuth: false }
  })),
  {
    path: '/challenges/:number(\\d+)',
    name: 'PublicChallenge',
    component: () => import('../components/Pages/PublicChallenge.vue'),
    meta: { requiresAuth: false }
  },
  // The challenges' first, French URLs: links already shared or mailed keep working.
  ...([
    ['/defis', '/challenges'],
    ['/defis/confirmer', '/challenges/confirm'],
    ['/defis/desinscription', '/challenges/unsubscribe'],
    ['/defis/mes-temps', '/challenges/my-times']
  ] as const).map(([path, target]) => ({ path, redirect: (to: RouteLocation) => ({ path: target, query: to.query }) })),
  {
    path: '/defi/:number(\\d+)',
    redirect: (to: RouteLocation) => ({ path: `/challenges/${to.params.number}`, query: to.query })
  },
  // Route spéciale pour l'affichage du terminal en iframe (sans layout)
  {
    path: '/terminal/:sessionId',
    name: 'TerminalViewer',
    component: () => import('../components/Pages/TerminalPage.vue'),
    meta: { 
      requiresAuth: true,
      isIframe: true // Marquer cette route comme étant pour iframe
    }
  },
  // A lab's instructions in their own window: the lab's page tells it which run, and whose.
  {
    path: '/lab-instructions/:runId',
    name: 'LabInstructionsWindow',
    component: () => import('../components/Pages/LabInstructionsWindow.vue'),
    meta: { requiresAuth: false }
  },
  // Route alternative avec query parameters
  {
    path: '/terminal-view',
    name: 'TerminalViewerQuery',
    component: () => import('../components/Pages/TerminalPage.vue'),
    meta: { 
      requiresAuth: true,
      isIframe: true
    }
  },
  {
    path: '/',
    name: 'Layout',
    component: Layout,
    meta: { requiresAuth: true },
    children: [
      //{ path: 'dashboard', name: 'Dashboard', component: Dashboard, meta: { requiresAuth: true } },
      { path: 'courses', name: 'Courses', component: Courses, meta: { requiresAuth: true, requiresFeature: 'course_conception' } },
      { path: 'course-editor', name: 'CourseEditor', component: CourseEditor, meta: { requiresAuth: true, requiresFeature: 'course_conception', collapseNav: true } },
      { path: 'machine-templates', name: 'MachineTemplates', component: () => import('../components/Pages/MachineTemplates.vue'), meta: { requiresAuth: true, requiresTemplateAuthoring: true } },
      { path: 'machine-templates/:id', name: 'MachineTemplateEditor', component: () => import('../components/Pages/MachineTemplateEditor.vue'), meta: { requiresAuth: true, requiresTemplateAuthoring: true, collapseNav: true, keepMounted: true } },
      { path: 'lab-editor', name: 'ScenarioEditor', component: () => import('../components/Pages/ScenarioEditor.vue'), meta: { requiresAuth: true, requiresFeature: 'scenario_conception', requiresScenarioManager: true, collapseNav: true } },
      { path: 'chapters', name: 'Chapters', component: Chapters, meta: { requiresAuth: true, requiresFeature: 'course_conception' } },
      { path: 'sections', name: 'Sections', component: Sections, meta: { requiresAuth: true, requiresFeature: 'course_conception' } },
      { path: 'pages', name: 'Pages', component: Pages, meta: { requiresAuth: true, requiresFeature: 'course_conception' } },
      { path: 'schedules', name: 'Schedules', component: Schedules, meta: { requiresAuth: true } },
      { path: 'themes', name: 'Themes', component: Themes, meta: { requiresAuth: true } },
      { path: 'generations', name: 'Generations', component: Generations, meta: { requiresAuth: true } },
      { path: 'my-machines', name: 'MyMachines', component: () => import('../components/Pages/MyMachines.vue'), meta: { requiresAuth: true, requiresFeature: 'terminal_management' } },
      // Bookmarks and links in old e-mails: one page now starts any machine.
      { path: 'terminal-creation', redirect: '/my-machines' },
      { path: 'machine-catalogue', redirect: '/my-machines' },
      { path: 'terminal-sessions', name: 'TerminalSessions', component: () => import('../components/Pages/MachineHistory.vue'), meta: { requiresAuth: true } },
      { path: 'labs', name: 'MyLabs', component: () => import('../components/Pages/MyLabs.vue'), meta: { requiresAuth: true } },
      { path: 'terminal-session/:sessionId', name: 'TerminalSessionView', component: () => import('../components/Pages/TerminalSessionView.vue'), meta: { requiresAuth: true, collapseNav: true, labPage: true } },
      { path: 'user-terminal-keys', name: 'UserTerminalKeys', component: UserTerminalKeys, meta: { requiresAuth: true, isSettings: true } },
      // The teaching console lists the classes the caller owns or manages
      // across every organization, so it carries no org-scoped classroom
      // entitlement the way the group CRUD pages below do — the endpoint is
      // self-scoped and a teacher must be able to reach their classes whatever
      // organization context they happen to be in.
      { path: 'my-classes', name: 'MyClasses', component: () => import('../components/Pages/MyClasses.vue'), meta: { requiresAuth: true, requiredPermissions: ['view_groups'], navParent: 'my-classes' } },
      { path: 'class-groups', name: 'ClassGroups', component: ClassGroups, meta: { requiresAuth: true, requiredPermissions: ['view_groups'], requiresClassroomEntitlement: true } },
      { path: 'class-groups-hierarchy', name: 'GroupHierarchyEditor', component: GroupHierarchyEditor, meta: { requiresAuth: true, requiredPermissions: ['view_groups'], requiresClassroomEntitlement: true } },
      // The eight-tab class page became the five real pages below. This path
      // only exists to carry the links already in the wild to their new home.
      { path: 'class-groups/:id', redirect: to => classPageForRetiredTab(String(to.params.id), to.query) },
      // A class is several pages sharing one banner, not one page with eight tabs.
      // `navParent` keeps the sidebar's "Mes classes" entry lit on all of them:
      // they are pages OF the console, not siblings of it.
      // No classroom entitlement here, like my-classes: that asks whether the
      // caller may CREATE classes in the ACTIVE organization, which turned away
      // a co-trainer who is a plain org member and anyone whose active org is
      // not the class's. ocf-core decides per class, and ClassLayout sends a
      // 403 or 404 back to /my-classes.
      {
        path: 'classes/:id',
        component: () => import('../components/Class/ClassLayout.vue'),
        meta: {
          requiresAuth: true,
          requiredPermissions: ['view_groups'],
          navParent: 'my-classes'
        },
        children: [
          { path: '', redirect: to => ({ name: CLASS_PAGE_NAMES.live, params: { id: to.params.id } }) },
          { path: 'live', name: CLASS_PAGE_NAMES.live, component: () => import('../components/Class/ClassLivePage.vue') },
          { path: 'members', name: CLASS_PAGE_NAMES.members, component: () => import('../components/Class/ClassMembersPage.vue') },
          { path: 'labs', name: CLASS_PAGE_NAMES.scenarios, component: () => import('../components/Class/ClassScenariosPage.vue') },
          { path: 'results', name: CLASS_PAGE_NAMES.results, component: () => import('../components/Class/ClassResultsPage.vue') },
          { path: 'commands', name: CLASS_PAGE_NAMES.commands, component: () => import('../components/Class/ClassCommandsPage.vue') },
          { path: 'analytics', redirect: to => pageForAnalyticsLink(String(to.params.id), to.query) },
          { path: 'participation', name: CLASS_PAGE_NAMES.participation, component: () => import('../components/Class/ClassParticipationPage.vue') },
          { path: 'settings', name: CLASS_PAGE_NAMES.settings, component: () => import('../components/Class/ClassSettingsPage.vue') }
        ]
      },
      { path: 'group-members', name: 'GroupMembers', component: GroupMembers, meta: { requiresAuth: true, requiredPermissions: ['view_groups'], requiresClassroomEntitlement: true } },

      // Organization routes
      { path: 'organizations', name: 'Organizations', component: Organizations, meta: { requiresAuth: true } },
      { path: 'organizations/:id', name: 'OrganizationDetail', component: OrganizationDetail, meta: { requiresAuth: true } },
      { path: 'organizations/:id/import', name: 'BulkImport', component: BulkImport, meta: { requiresAuth: true } },
      {
        path: 'infrastructure',
        name: 'Infrastructure',
        component: () => import('../components/Pages/Admin/AdminIncusUI.vue'),
        meta: { requiresAuth: true, collapseNav: true }
      },
      { path: 'course/:id', name: 'CourseDetails', component: CourseDetails, meta: { requiresAuth: true, requiresFeature: 'course_conception' } },
      { path: 'chapter/:id', name: 'ChapterDetails', component: ChapterDetails, meta: { requiresAuth: true, requiresFeature: 'course_conception' } },
      { path: 'section/:id', name: 'SectionDetails', component: SectionDetails, meta: { requiresAuth: true, requiresFeature: 'course_conception' } },
      {
        path: 'user',
        meta: { requiresAuth: true },
        children: [{ path: '', component: User }],
      },
      // User Settings Routes
      {
        path: 'settings/navigation',
        name: 'SettingsNavigation',
        component: () => import('../components/UI/SettingsPageWrapper.vue'),
        props: { componentName: 'NavigationSettings' },
        meta: { requiresAuth: true, isSettings: true }
      },
      {
        path: 'settings/localization',
        name: 'SettingsLocalization',
        component: () => import('../components/UI/SettingsPageWrapper.vue'),
        props: { componentName: 'LocalizationSettings' },
        meta: { requiresAuth: true, isSettings: true }
      },
      {
        path: 'settings/ui',
        name: 'SettingsUI',
        component: () => import('../components/UI/SettingsPageWrapper.vue'),
        props: { componentName: 'UISettings' },
        meta: { requiresAuth: true, isSettings: true }
      },
      {
        path: 'settings/notifications',
        name: 'SettingsNotifications',
        component: () => import('../components/UI/SettingsPageWrapper.vue'),
        props: { componentName: 'NotificationSettings' },
        meta: { requiresAuth: true, isSettings: true }
      },
      {
        path: 'settings/security',
        name: 'SettingsSecurity',
        component: () => import('../components/UI/SettingsPageWrapper.vue'),
        props: { componentName: 'SecuritySettings' },
        meta: { requiresAuth: true, isSettings: true }
      },
      {
        path: 'settings/ssh-keys',
        name: 'SettingsSSHKeys',
        component: () => import('../components/UI/SettingsPageWrapper.vue'),
        props: { componentName: 'SSHKeysSettings' },
        meta: { requiresAuth: true, isSettings: true }
      },
      { path: 'subscription-plans', name: 'SubscriptionPlans', component: () => import('../components/Pages/SubscriptionPlansCustomer.vue'), meta: { requiresAuth: true } },
      { path: 'admin/subscription-plans', name: 'AdminSubscriptionPlans', component: () => import('../components/Pages/SubscriptionPlans.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'admin/platform-settings', name: 'AdminPlatformSettings', component: () => import('../components/Pages/Admin/PlatformSettings.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'admin/branding', name: 'AdminBranding', component: () => import('../components/Pages/Admin/BrandingSettings.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'admin/unkernel', name: 'AdminUnkernelIntegration', component: () => import('../components/Pages/Admin/UnkernelIntegration.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'admin/local-machine-relay-pools', name: 'AdminLocalMachineRelayPools', component: () => import('../components/Pages/Admin/LocalMachineRelayPools.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'admin/local-machine-relays', name: 'AdminLocalMachineRelays', component: () => import('../components/Pages/Admin/LocalMachineRelays.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'admin/local-machine-relay-connections', name: 'AdminLocalMachineRelayConnections', component: () => import('../components/Pages/Admin/LocalMachineRelayConnections.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'admin/distribution-catalog', name: 'AdminDistributionCatalog', component: () => import('../components/Pages/Admin/DistributionCatalog.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
      { path: 'billing-addresses', name: 'BillingAddresses', component: () => import('../components/Pages/BillingAddresses.vue'), meta: { requiresAuth: true, isSettings: true, requiresEmailVerification: true } },
      { path: 'payment-methods', name: 'PaymentMethods', component: () => import('../components/Pages/PaymentMethods.vue'), meta: { requiresAuth: true, isSettings: true, requiresEmailVerification: true } },
      { path: 'invoices', name: 'Invoices', component: () => import('../components/Pages/Invoices.vue'), meta: { requiresAuth: true } },
      { path: 'subscription-dashboard', name: 'SubscriptionDashboard', component: () => import('../components/Pages/SubscriptionDashboard.vue'), meta: { requiresAuth: true } },

      // Bulk License Management Routes
      {
        path: 'bulk-license-purchase',
        name: 'BulkLicensePurchase',
        component: () => import('../components/Pages/BulkLicensePurchase.vue'),
        meta: { requiresAuth: true, requiresEmailVerification: true }
      },
      {
        path: 'license-management',
        name: 'LicenseManagement',
        component: () => import('../components/Pages/LicenseManagementDashboard.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'license-management/:id',
        name: 'BatchDetails',
        component: () => import('../components/Pages/BatchDetails.vue'),
        meta: { requiresAuth: true }
      },

      // Route pour le succès de paiement (retour depuis Stripe)
      { 
        path: 'checkout-success', 
        name: 'CheckoutSuccess', 
        component: () => import('../components/Flows/CheckoutSuccess.vue'), 
        meta: { requiresAuth: true }
      },

      // Route pour l'annulation de paiement (retour depuis Stripe)
      {
        path: 'checkout-canceled',
        name: 'CheckoutCanceled',
        component: () => import('../components/Flows/CheckoutCanceled.vue'),
        meta: { requiresAuth: true }
      },

      // Debug routes (admin only)
      {
        path: 'debug/feature-flags',
        name: 'FeatureFlagsDebug',
        component: () => import('../components/Debug/FeatureFlagsDebug.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'debug/design-system',
        name: 'DesignSystemAudit',
        component: () => import('../components/Debug/DesignSystemAudit.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },

      // Admin routes
      {
        path: 'admin',
        name: 'AdminDashboard',
        component: () => import('../components/Pages/Admin/AdminDashboard.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/bulk-import',
        name: 'AdminBulkImport',
        component: () => import('../components/Pages/Admin/BulkImportAdmin.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/terminal-metrics',
        name: 'AdminTerminalMetrics',
        component: () => import('../components/Pages/Admin/TerminalMetrics.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/terminal-backends',
        redirect: '/admin/terminal-metrics'
      },
      {
        path: 'admin/infrastructure',
        name: 'AdminInfrastructure',
        component: () => import('../components/Pages/Admin/AdminIncusUI.vue'),
        meta: { requiresAuth: true, collapseNav: true }
      },
      {
        path: 'admin/organizations',
        name: 'AdminOrganizations',
        component: () => import('../components/Pages/Admin/AdminOrganizations.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/users',
        name: 'AdminUsers',
        component: () => import('../components/Pages/Admin/AdminUsers.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/invoice-cleanup',
        name: 'AdminInvoiceCleanup',
        component: () => import('../components/Pages/Admin/InvoiceCleanup.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/security',
        name: 'AdminSecurity',
        component: () => import('../components/Pages/Admin/Security.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/observability',
        name: 'AdminObservability',
        component: () => import('../components/Pages/Admin/AdminObservability.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/challenges',
        name: 'AdminChallenges',
        component: () => import('../components/Pages/Admin/Challenges.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/challenge-labs',
        name: 'AdminChallengeLabs',
        component: () => import('../components/Pages/Admin/Scenarios.vue'),
        props: { kind: 'challenge' },
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/challenge-subscribers',
        name: 'AdminChallengeSubscribers',
        component: () => import('../components/Pages/Admin/ChallengeSubscribers.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/challenge-mailings',
        name: 'AdminChallengeMailings',
        component: () => import('../components/Pages/Admin/ChallengeMailings.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/challenge-stats',
        name: 'AdminChallengeStats',
        component: () => import('../components/Pages/Admin/ChallengeStats.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/plan-health',
        name: 'AdminPlanHealth',
        component: () => import('../components/Pages/Admin/PlanHealth.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/lab-health',
        name: 'AdminScenarioHealth',
        component: () => import('../components/Pages/Admin/ScenarioHealth.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/labs',
        name: 'AdminScenarios',
        component: () => import('../components/Pages/Admin/Scenarios.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/lab-steps',
        name: 'AdminScenarioSteps',
        component: () => import('../components/Pages/Admin/ScenarioSteps.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/machine-template-categories',
        name: 'AdminMachineTemplateCategories',
        component: () => import('../components/Pages/Admin/MachineTemplateCategories.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/lab-step-hints',
        name: 'AdminScenarioStepHints',
        component: () => import('../components/Pages/Admin/ScenarioStepHints.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/lab-sessions',
        name: 'AdminScenarioSessions',
        component: () => import('../components/Pages/Admin/ScenarioSessions.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/project-files',
        name: 'AdminProjectFiles',
        component: () => import('../components/Pages/Admin/ProjectFiles.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/feedback-settings',
        name: 'FeedbackSettings',
        component: () => import('../components/Pages/FeedbackSettings.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/email-templates',
        name: 'EmailTemplates',
        component: () => import('../components/Pages/EmailTemplates.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/email-templates/new',
        name: 'EmailTemplateCreate',
        component: () => import('../components/Pages/EmailTemplateEditor.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },
      {
        path: 'admin/email-templates/:id/edit',
        name: 'EmailTemplateEdit',
        component: () => import('../components/Pages/EmailTemplateEditor.vue'),
        meta: { requiresAuth: true, requiresAdmin: true }
      },

      // Help and Documentation (main page only; article routes are dynamically registered)
      {
        path: 'help',
        name: 'Help',
        component: () => import('../components/Pages/Help.vue'),
        meta: { requiresAuth: true }
      }
    ],
  },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: () => import('../components/Pages/NotFound.vue'), meta: { requiresAuth: false } },
];

const router = createRouter({
  history: createWebHistory(),
  routes: basicRoutes as RouteRecordRaw[],
});

router.beforeEach(async (to, from) => {
  const currentUserStore = useCurrentUserStore();
  const { storePreviousRoute } = useSettingsNavigation();

  // Store previous route when entering settings
  if (to.meta.isSettings && !from.meta.isSettings) {
    storePreviousRoute(from);
  }

  // Redirect authenticated users away from login/register pages (but allow password reset)
  if (to.name === 'Login' || to.name === 'Register') {
    if (currentUserStore.isAuthenticated) {
      return { name: 'MyMachines' };
    }
  }

  // Always allow password reset and email verification pages (even for authenticated users)
  if (to.name === 'PasswordReset' || to.name === 'ForgotPassword' || to.name === 'ResetPassword' || to.name === 'VerifyEmail') {
    return true;
  }

  // Allow ForceChangePassword page itself
  if (to.name === 'ForceChangePassword') {
    return true;
  }

  // Force password change: block ALL authenticated routes until password is changed
  if (currentUserStore.needsPasswordChange) {
    return { name: 'ForceChangePassword' };
  }

  // Allow access if requiresAuth is explicitly false (public routes)
  if (to.meta.requiresAuth === false) {
    return true;
  }

  // Check authentication for protected routes
  if (to.matched.some(record => record.meta.requiresAuth)) {
    if (!currentUserStore.isAuthenticated) {
      return { name: 'Login' };
    }
  }

  // On the first page the router runs before main.ts has loaded the user: the
  // guards below would refuse whoever has no user saved from an earlier visit.
  // A failed load leaves no role, which refuses the page instead of breaking
  // navigation.
  const readsUser = to.matched.some(({ meta }) =>
    meta.requiresAdmin || meta.requiresFeature || meta.requiresScenarioManager || meta.requiresTemplateAuthoring);
  if (readsUser && currentUserStore.userRoles.length === 0) {
    await currentUserStore.loadUserData().catch(() => undefined);
  }

  // Platform-operator pages. The menu hides them; a typed URL must not open
  // them either.
  if (to.matched.some(record => record.meta.requiresAdmin)) {
    if (!useAdminViewMode().isAdmin.value) {
      return { name: 'TerminalSessions', query: { error: 'insufficient_permissions' } };
    }
  }

  // Wait for feature flags to initialize before checking (cached after first call)
  await featureFlagService.waitForInitialization();

  // Check feature flags (deep link protection) with per-route caching
  // One feature, or several that must all be on.
  const requiredFeatures = [to.meta.requiresFeature ?? []].flat() as string[];
  // Use centralized helper for consistent role handling
  const actor = currentUserStore.userId ? getCurrentActorRoles().value : undefined;
  for (const requiredFeature of requiredFeatures) {
    if (!featureFlagService.isEnabled(requiredFeature, actor)) {
      console.warn(`🏴 Access denied: Feature "${requiredFeature}" is disabled`);
      // Like the sibling guards (requiresAdmin, requiredPermissions). Login would
      // bounce a signed-in user on by path and drop the query.
      return {
        name: 'TerminalSessions',
        query: { error: 'feature_disabled', feature: requiredFeature }
      };
    }
  }

  // Entitlement gating is the classroom verdict below (requiresClassroomEntitlement),
  // enforced here on navigation and reload, and again by the organizations store
  // on an in-app switch, through the same classroomRefusalRedirect (#320).

  // Check permissions (if route requires specific permissions)
  const requiredPermissions = to.meta.requiredPermissions as string[] | undefined;
  if (requiredPermissions && requiredPermissions.length > 0) {
    // Not loaded yet on the first page, as the user above.
    if (currentUserStore.permissions.length === 0) {
      await currentUserStore.loadPermissions().catch(() => undefined);
    }

    const hasAnyPermission = requiredPermissions.some(permission =>
      currentUserStore.permissions.includes(permission)
    );

    if (!hasAnyPermission) {
      console.warn(`❌ Access denied to ${to.path}: Missing required permissions`, requiredPermissions);
      // Redirect to dashboard or home
      return {
        name: 'TerminalSessions', // Default page for authenticated users
        query: { error: 'insufficient_permissions' }
      };
    }

  }

  // Classroom pages follow the backend's verdict for the current context, like
  // the sidebar entry that leads to them. A URL is not a way around a locked tab.
  if (to.meta.requiresClassroomEntitlement === true) {
    const { usePermissionsStore } = await import('../stores/permissions');
    const features = await usePermissionsStore().ensureEffectiveFeaturesLoaded().catch(() => null);
    const redirect = classroomRefusalRedirect(features);
    if (redirect) {
      return redirect;
    }
  }

  // Scenario editor manager check (#213) — gates routes that declare
  // `requiresScenarioManager: true`. Mirrors the redirect target used by
  // the `requiredPermissions` branch above so the `TerminalSessions` toast
  // handler picks up `error=insufficient_permissions`.
  if (to.meta.requiresScenarioManager) {
    // Decide on the server's answer, not on a page still loading. A request
    // that failed is no answer either: let the page through rather than lock a
    // teacher out — ocf-core refuses whatever the user may not do.
    const memberships = useUserMembershipsStore()
    await memberships.ensureLoaded()
    const { canAccessScenarioEditor } = useScenarioEditorAccess()
    if (memberships.isLoaded && !canAccessScenarioEditor.value) {
      console.warn(`❌ Access denied to ${to.path}: not a scenario manager`);
      return {
        name: 'TerminalSessions',
        query: { error: 'insufficient_permissions' }
      };
    }
  }

  // Machine template pages: the store's one rule (switch, teacher role, plan
  // verdict for the current organization), decided once memberships and the
  // verdict are in, as the menu decides whether to show the page.
  if (to.meta.requiresTemplateAuthoring) {
    const { usePermissionsStore } = await import('../stores/permissions');
    const { useMachineTemplatesStore } = await import('../stores/machineTemplates');
    await Promise.all([
      useUserMembershipsStore().ensureLoaded(),
      usePermissionsStore().ensureEffectiveFeaturesLoaded().catch(() => null)
    ]);
    const templates = useMachineTemplatesStore();
    if (!templates.canAuthorTemplates) {
      // The query alone is shown nowhere: say why, as the greyed menu entry does.
      const { useToast } = await import('../composables/useToast');
      useToast().show(templates.authoringDeniedReason, 'info', 8000);
      return { name: 'TerminalSessions', query: { error: 'insufficient_permissions' } };
    }
  }

  // Check email verification for payment-related routes.
  //
  // `emailVerified` is a snapshot taken by loadUserData() at login or boot, so
  // it goes stale the moment the user verifies anywhere else — in a second tab,
  // or before signing in. A stale `false` used to be terminal: the guard sent
  // the user to VerifyEmail, whose token was already spent, and a resend for an
  // already-verified address is silently dropped by the backend, so nothing in
  // the SPA ever re-read the flag. The only escape was a full page reload.
  //
  // So ask the backend before blocking. That costs one request, and only on the
  // path that was about to deny access.
  if (to.meta.requiresEmailVerification && !currentUserStore.emailVerified) {
    try {
      await currentUserStore.refreshVerificationStatus();
    } catch (err: any) {
      console.warn('📧 Could not confirm verification status, keeping the cached value:', err?.message || err);
    }
  }

  if (to.meta.requiresEmailVerification && !currentUserStore.emailVerified) {
    console.warn(`📧 Access denied to ${to.path}: Email not verified`);
    return {
      name: 'VerifyEmail',
      query: { redirect: to.fullPath }
    };
  }
});

// Handle chunk load failures after deployment (new build = new chunk hashes)
// When a lazy-loaded route chunk no longer exists, reload the page to get the new index.html
router.onError((error, to) => {
  if (
    error.message.includes('Failed to fetch dynamically imported module') ||
    error.message.includes('Importing a module script failed') ||
    error.message.includes('error loading dynamically imported module')
  ) {
    window.location.assign(to.fullPath)
  }
})

export default router;
