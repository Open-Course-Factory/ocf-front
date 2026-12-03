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

import { UserCog } from 'lucide-vue-next'
import type { useHelpRegistryStore } from '../stores/helpRegistry'

export function registerAccountHelp(store: ReturnType<typeof useHelpRegistryStore>) {
  store.registerSection({
    id: 'account',
    title: {
      en: 'Account',
      fr: 'Compte'
    },
    description: {
      en: 'Subscription, billing, roles, settings and appearance.',
      fr: 'Abonnement, facturation, rôles, paramètres et apparence.'
    },
    icon: UserCog,
    items: [
      {
        route: 'account/subscription',
        component: () => import('../components/Pages/Help/AccountSubscription.vue'),
        title: {
          en: 'Subscription and plans',
          fr: 'Abonnement et plans'
        },
        description: {
          en: 'The plans, subscribing or changing plan.',
          fr: 'Les formules, souscrire ou changer de plan.'
        }
      },
      {
        route: 'account/billing',
        component: () => import('../components/Pages/Help/AccountBilling.vue'),
        title: {
          en: 'Billing and payments',
          fr: 'Facturation et paiements'
        },
        description: {
          en: 'Invoices, billing addresses, payment methods.',
          fr: 'Factures, adresses de facturation, moyens de paiement.'
        }
      },
      {
        route: 'account/roles-and-permissions',
        component: () => import('../components/Pages/Help/RolesAndPermissions.vue'),
        title: {
          en: 'Roles and permissions',
          fr: 'Rôles et permissions'
        },
        description: {
          en: 'Who can do what, on the platform, in an organisation and in a class.',
          fr: 'Qui peut faire quoi, sur la plateforme, dans une organisation et dans une classe.'
        }
      },
      {
        route: 'account/settings',
        component: () => import('../components/Pages/Help/SettingsPreferences.vue'),
        title: {
          en: 'Settings and preferences',
          fr: 'Paramètres et préférences'
        },
        description: {
          en: 'Landing page, language, notifications, password.',
          fr: 'Page d’accueil, langue, notifications, mot de passe.'
        }
      },
      {
        route: 'account/themes',
        component: () => import('../components/Pages/Help/DarkModeThemes.vue'),
        title: {
          en: 'Dark mode and themes',
          fr: 'Mode sombre et thèmes'
        },
        description: {
          en: 'Light, dark or automatic theme.',
          fr: 'Thème clair, sombre ou automatique.'
        }
      },
      {
        route: 'account/permissions-reference',
        component: () => import('../components/Pages/Help/PermissionsReference.vue'),
        title: {
          en: 'API permissions reference',
          fr: 'Référence des permissions API'
        },
        description: {
          en: 'For integrators: every API endpoint and its access rule.',
          fr: 'Pour les intégrateurs : chaque endpoint de l\'API et sa règle d\'accès.'
        }
      },
      {
        route: 'account/third-party-notices',
        component: () => import('../components/Pages/Help/ThirdPartyNotices.vue'),
        title: {
          en: 'Third-party software',
          fr: 'Logiciels tiers'
        },
        description: {
          en: 'The free software Labinux uses, its licences, and where to find its source code.',
          fr: 'Les logiciels libres que Labinux utilise, leurs licences et l\'endroit où trouver leur code source.'
        }
      }
    ]
  })
}
