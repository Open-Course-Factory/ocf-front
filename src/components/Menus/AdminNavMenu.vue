<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */
-->

<template>
  <NavMenuShell
    :isMenuCollapsed="isMenuCollapsed"
    :headerTitle="t('admin.title')"
    :showHeader="true"
    @back="goBack"
  >
    <ul :class="{ collapsed: isMenuCollapsed }">
      <NavCategory
        v-for="category in adminCategories"
        :key="category.key"
        :categoryKey="category.key"
        :label="category.label"
        :icon="category.icon"
        :expanded="expandedCategories[category.key] ?? false"
        :hasActiveItem="isCategoryActive[category.key] ?? false"
        :collapsed="isMenuCollapsed ?? false"
        :popupStyle="isMenuCollapsed && menuPositions[category.key] ? {
          top: menuPositions[category.key].top + 'px',
          left: menuPositions[category.key].left + 'px'
        } : undefined"
        @toggle="toggleCategory"
      >
        <NavMenuItem
          v-for="item in category.items"
          :key="item.route"
          :to="item.route"
          :label="item.label"
          :icon="item.icon"
          :tooltip="isMenuCollapsed ? item.label : ''"
          @click="handleMenuItemClick"
        />
      </NavCategory>
    </ul>
  </NavMenuShell>
</template>

<script setup lang="ts">
import { BookOpen, Boxes, BrushCleaning, Bug, Building2, CalendarDays, ChartColumn, CirclePlay, Cpu, CreditCard, FileCode, FileInput, Flag, FlaskConical, FolderTree, HeartPulse, Layers, Lightbulb, ListOrdered, Mail, MailCheck, MessageSquareMore, Network, Palette, Receipt, ScrollText, Server, ShieldUser, SlidersHorizontal, Tags, Trophy, UserCog, Users, Waypoints } from 'lucide-vue-next'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useTranslations } from '../../composables/useTranslations'
import { useMenuCategories } from '../../composables/useMenuCategories'
import type { MenuCategory } from '../../composables/useMenuCategories'
import NavMenuShell from './NavMenuShell.vue'
import NavCategory from './NavCategory.vue'
import NavMenuItem from './NavMenuItem.vue'
import { DEFAULT_LANDING_PAGE } from '../../composables/useLandingPage'

const props = withDefaults(defineProps<{
  isMenuCollapsed?: boolean
}>(), {
  isMenuCollapsed: false
})

const router = useRouter()

const { t } = useTranslations({
  en: {
    admin: {
      title: 'Administration',
      categories: {
        billing: 'Billing & Payments',
        system: 'System Management',
        content: 'Content Management',
        scenarios: 'Labs',
        challenges: 'Challenges',
        debug: 'Debug & Monitoring'
      },
      items: {
        distributionCatalog: 'Terminal Distributions',
        machineTemplateCategories: 'Machine Template Categories',
        unkernel: 'unkernel integration',
        localMachineRelayPools: 'Relay pools',
        localMachineRelays: 'Relays',
        localMachineRelayConnections: 'Relay connections',
        platformSettings: 'Platform Settings',
        branding: 'Platform identity',
        subscriptionPlans: 'Subscription Plans',
        allInvoices: 'All Invoices',
        invoiceCleanup: 'Invoice Cleanup',
        organizations: 'Organizations',
        users: 'Users & Impersonation',
        terminalBackends: 'Terminal Backends',
        infrastructure: 'Infrastructure',
        security: 'Security',
        feedbackSettings: 'Feedback Settings',
        bulkImport: 'Bulk Import',
        emailTemplates: 'Email Templates',
        challengeSchedule: 'Schedule',
        challengeLabs: 'Challenge labs',
        challengeSubscribers: 'Subscribers',
        challengeMailings: 'E-mails sent',
        challengeStats: 'Statistics',
        scenarios: 'Labs',
        planHealth: 'Plan Health',
        scenarioHealth: 'Lab Health',
        scenarioSteps: 'Lab Steps',
        scenarioStepHints: 'Lab Step Hints',
        scenarioSessions: 'Lab Sessions',
        projectFiles: 'Project Files',
        observability: 'Observability',
        featureFlags: 'Feature Flags',
        designSystem: 'Design System'
      }
    }
  },
  fr: {
    admin: {
      title: 'Administration',
      categories: {
        billing: 'Facturation & Paiements',
        system: 'Gestion du Système',
        content: 'Gestion du Contenu',
        scenarios: 'Labs',
        challenges: 'Défis',
        debug: 'Débogage & Surveillance'
      },
      items: {
        distributionCatalog: 'Distributions des terminaux',
        machineTemplateCategories: 'Catégories de templates de machines',
        unkernel: 'Intégration unkernel',
        localMachineRelayPools: 'Groupes de relais',
        localMachineRelays: 'Relais',
        localMachineRelayConnections: 'Connexions des relais',
        platformSettings: 'Paramètres de la plateforme',
        branding: 'Identité de la plateforme',
        subscriptionPlans: 'Plans d\'Abonnement',
        allInvoices: 'Toutes les Factures',
        invoiceCleanup: 'Nettoyage des Factures',
        organizations: 'Organisations',
        users: 'Utilisateurs & Incarnation',
        terminalBackends: 'Backends Terminal',
        infrastructure: 'Infrastructure',
        security: 'Sécurité',
        feedbackSettings: 'Paramètres de Feedback',
        bulkImport: 'Importation Groupée',
        emailTemplates: 'Modèles d\'Email',
        challengeSchedule: 'Calendrier',
        challengeLabs: 'Labs de défi',
        challengeSubscribers: 'Abonnés',
        challengeMailings: 'E-mails envoyés',
        challengeStats: 'Statistiques',
        scenarios: 'Labs',
        planHealth: 'Santé des forfaits',
        scenarioHealth: 'Santé des labs',
        scenarioSteps: 'Étapes de Lab',
        scenarioStepHints: 'Indices des Étapes',
        scenarioSessions: 'Sessions de Lab',
        projectFiles: 'Fichiers Projet',
        observability: 'Observabilité',
        featureFlags: 'Drapeaux de Fonctionnalités',
        designSystem: 'Système de Design'
      }
    }
  }
})

const adminCategories = computed<MenuCategory[]>(() => [
  {
    key: 'billing',
    label: t('admin.categories.billing'),
    icon: CreditCard,
    items: [
      {
        route: '/admin/subscription-plans',
        label: t('admin.items.subscriptionPlans'),
        icon: Tags
      },
      {
        route: '/admin/plan-health',
        label: t('admin.items.planHealth'),
        icon: HeartPulse
      },
      {
        route: '/admin/invoices',
        label: t('admin.items.allInvoices'),
        icon: Receipt
      },
      {
        route: '/admin/invoice-cleanup',
        label: t('admin.items.invoiceCleanup'),
        icon: BrushCleaning
      }
    ]
  },
  {
    key: 'system',
    label: t('admin.categories.system'),
    icon: Server,
    items: [
      {
        route: '/admin/organizations',
        label: t('admin.items.organizations'),
        icon: Building2
      },
      {
        route: '/admin/users',
        label: t('admin.items.users'),
        icon: UserCog
      },
      {
        route: '/admin/terminal-metrics',
        label: t('admin.items.terminalBackends'),
        icon: Server
      },
      {
        route: '/admin/infrastructure',
        label: t('admin.items.infrastructure'),
        icon: Network
      },
      {
        route: '/admin/security',
        label: t('admin.items.security'),
        icon: ShieldUser
      },
      {
        route: '/admin/feedback-settings',
        label: t('admin.items.feedbackSettings'),
        icon: MessageSquareMore
      },
      {
        route: '/admin/distribution-catalog',
        label: t('admin.items.distributionCatalog'),
        icon: Layers
      },
      {
        route: '/admin/machine-template-categories',
        label: t('admin.items.machineTemplateCategories'),
        icon: FolderTree
      },
      {
        route: '/admin/unkernel',
        label: t('admin.items.unkernel'),
        icon: Cpu
      },
      {
        route: '/admin/local-machine-relay-pools',
        label: t('admin.items.localMachineRelayPools'),
        icon: Boxes
      },
      {
        route: '/admin/local-machine-relays',
        label: t('admin.items.localMachineRelays'),
        icon: Waypoints
      },
      {
        route: '/admin/local-machine-relay-connections',
        label: t('admin.items.localMachineRelayConnections'),
        icon: ScrollText
      },
      {
        route: '/admin/branding',
        label: t('admin.items.branding'),
        icon: Palette
      },
      {
        route: '/admin/platform-settings',
        label: t('admin.items.platformSettings'),
        icon: SlidersHorizontal
      }
    ]
  },
  {
    key: 'content',
    label: t('admin.categories.content'),
    icon: BookOpen,
    items: [
      {
        route: '/admin/bulk-import',
        label: t('admin.items.bulkImport'),
        icon: FileInput
      },
      {
        route: '/admin/email-templates',
        label: t('admin.items.emailTemplates'),
        icon: Mail
      }
    ]
  },
  {
    key: 'scenarios',
    label: t('admin.categories.scenarios'),
    icon: FlaskConical,
    items: [
      {
        route: '/admin/labs',
        label: t('admin.items.scenarios'),
        icon: FlaskConical
      },
      {
        route: '/admin/lab-health',
        label: t('admin.items.scenarioHealth'),
        icon: HeartPulse
      },
      {
        route: '/admin/lab-steps',
        label: t('admin.items.scenarioSteps'),
        icon: ListOrdered
      },
      {
        route: '/admin/lab-step-hints',
        label: t('admin.items.scenarioStepHints'),
        icon: Lightbulb
      },
      {
        route: '/admin/lab-sessions',
        label: t('admin.items.scenarioSessions'),
        icon: CirclePlay
      },
      {
        route: '/admin/project-files',
        label: t('admin.items.projectFiles'),
        icon: FileCode
      }
    ]
  },
  {
    key: 'challenges',
    label: t('admin.categories.challenges'),
    icon: Trophy,
    items: [
      {
        route: '/admin/challenges',
        label: t('admin.items.challengeSchedule'),
        icon: CalendarDays
      },
      {
        route: '/admin/challenge-labs',
        label: t('admin.items.challengeLabs'),
        icon: FlaskConical
      },
      {
        route: '/admin/challenge-subscribers',
        label: t('admin.items.challengeSubscribers'),
        icon: Users
      },
      {
        route: '/admin/challenge-mailings',
        label: t('admin.items.challengeMailings'),
        icon: MailCheck
      },
      {
        route: '/admin/challenge-stats',
        label: t('admin.items.challengeStats'),
        icon: ChartColumn
      }
    ]
  },
  {
    key: 'debug',
    label: t('admin.categories.debug'),
    icon: Bug,
    items: [
      {
        route: '/admin/observability',
        label: t('admin.items.observability'),
        icon: HeartPulse
      },
      {
        route: '/debug/feature-flags',
        label: t('admin.items.featureFlags'),
        icon: Flag
      },
      {
        route: '/debug/design-system',
        label: t('admin.items.designSystem'),
        icon: Palette
      }
    ]
  }
])

const {
  expandedCategories,
  menuPositions,
  toggleCategory,
  isCategoryActive,
  handleMenuItemClick
} = useMenuCategories(
  () => adminCategories.value,
  {
    isCollapsed: () => props.isMenuCollapsed,
    menuSelector: '.nav-menu-shell'
  }
)

function goBack() {
  router.push(DEFAULT_LANDING_PAGE)
}
</script>
