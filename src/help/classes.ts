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

import { Users } from 'lucide-vue-next'
import type { useHelpRegistryStore } from '../stores/helpRegistry'

export function registerClassesHelp(store: ReturnType<typeof useHelpRegistryStore>) {
  store.registerSection({
    id: 'classes',
    title: {
      en: 'Classes',
      fr: 'Classes'
    },
    description: {
      en: 'Create a class, bring your learners in, assign labs, follow them live and read their results.',
      fr: 'Créez une classe, ajoutez vos apprenants, assignez des labs, suivez-les en direct et lisez leurs résultats.'
    },
    icon: Users,
    // Same gate as the "Mes classes" entry in the main menu.
    featureFlag: 'class_groups',
    items: [
      {
        route: 'classes/overview',
        component: () => import('../components/Pages/Help/ClassesOverview.vue'),
        title: {
          en: 'What a class is',
          fr: 'Qu\'est-ce qu\'une classe ?'
        },
        description: {
          en: 'Where classes live, the My classes console and how to create one.',
          fr: 'Où vivent les classes, la console Mes classes et comment en créer une.'
        }
      },
      {
        route: 'classes/members',
        component: () => import('../components/Pages/Help/ClassesMembers.vue'),
        title: {
          en: 'Adding learners',
          fr: 'Ajouter des apprenants'
        },
        description: {
          en: 'One by one, or by CSV import at organisation level.',
          fr: 'Un par un, ou par import CSV au niveau de l’organisation.'
        }
      },
      {
        route: 'classes/labs',
        component: () => import('../components/Pages/Help/ClassesScenarios.vue'),
        title: {
          en: 'Assigning labs',
          fr: 'Assigner des labs'
        },
        description: {
          en: 'A start date, a deadline, and starting it for the whole class.',
          fr: 'Une date de début, une date limite, et le lancement pour toute la classe.'
        }
      },
      {
        route: 'classes/live',
        component: () => import('../components/Pages/Help/ClassesLive.vue'),
        title: {
          en: 'Following the class live',
          fr: 'Suivre la classe en direct'
        },
        description: {
          en: 'Who needs help, where everybody is, their screens.',
          fr: 'Qui a besoin d\'aide, où en est chacun, les écrans.'
        }
      },
      {
        route: 'classes/results',
        component: () => import('../components/Pages/Help/ClassesResults.vue'),
        title: {
          en: 'The results of the class',
          fr: 'Les résultats de la classe'
        },
        description: {
          en: 'Per-lab figures, results step by step, CSV exports.',
          fr: 'Les chiffres par lab, les résultats étape par étape, les exports CSV.'
        }
      },
      {
        route: 'classes/settings',
        component: () => import('../components/Pages/Help/ClassesSettings.vue'),
        title: {
          en: 'Settings and archiving',
          fr: 'Réglages et archivage'
        },
        description: {
          en: 'Rename, set size and expiry, close at the end of the year.',
          fr: 'Renommer, fixer la taille et l\'expiration, clôturer en fin d\'année.'
        }
      }
    ]
  })
}
