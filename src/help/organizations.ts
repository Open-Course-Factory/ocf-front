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

import { Building2 } from 'lucide-vue-next'
import type { useHelpRegistryStore } from '../stores/helpRegistry'

export function registerOrganizationsHelp(store: ReturnType<typeof useHelpRegistryStore>) {
  store.registerSection({
    id: 'organizations',
    title: {
      en: 'Organisations',
      fr: 'Organisations'
    },
    description: {
      en: 'Personal and team organisations, members and roles, bulk import and learner seats.',
      fr: 'Organisations personnelles et d\'équipe, membres et rôles, import groupé et sièges apprenant.'
    },
    icon: Building2,
    items: [
      {
        route: 'organizations/overview',
        component: () => import('../components/Pages/Help/AccountOrganizations.vue'),
        title: {
          en: 'Organisations',
          fr: 'Organisations'
        },
        description: {
          en: 'Personal or team organisation, switching between them, the members.',
          fr: 'Organisation personnelle ou d\'équipe, passer de l\'une à l\'autre, les membres.'
        }
      },
      {
        route: 'groups/management',
        component: () => import('../components/Pages/Help/GroupManagement.vue'),
        title: {
          en: 'Classes and groups',
          fr: 'Classes et groupes'
        },
        description: {
          en: "An organization's Classes page, and the groups of a class.",
          fr: "La page Classes d'une organisation, et les groupes d'une classe."
        }
      },
      {
        route: 'organizations/bulk-import',
        component: () => import('../components/Pages/Help/BulkImport.vue'),
        title: {
          en: 'Importing members',
          fr: 'Importer des membres'
        },
        description: {
          en: 'The accounts of a group of people from one CSV file, imported from Members.',
          fr: 'Les comptes d\'un groupe de personnes depuis un fichier CSV, importé depuis Membres.'
        }
      },
      {
        route: 'licenses/bulk-purchase',
        component: () => import('../components/Pages/Help/BulkLicenses.vue'),
        title: {
          en: 'Bulk licences',
          fr: 'Licences en volume'
        },
        description: {
          en: 'Learner seats bought in packs, and how to assign them.',
          fr: 'Des sièges apprenant achetés par lots, et leur attribution.'
        }
      }
    ]
  })
}
