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

import { FlaskConical } from 'lucide-vue-next'
import type { useHelpRegistryStore } from '../stores/helpRegistry'

export function registerScenariosHelp(store: ReturnType<typeof useHelpRegistryStore>) {
  store.registerSection({
    id: 'scenarios',
    title: {
      en: 'Labs',
      fr: 'Labs'
    },
    description: {
      en: 'Follow a lab step by step, and build labs for your learners.',
      fr: 'Suivre un lab pas à pas, et en créer pour vos apprenants.'
    },
    icon: FlaskConical,
    featureFlag: 'scenarios',
    items: [
      {
        route: 'labs/getting-started',
        component: () => import('../components/Pages/Help/ScenarioGettingStarted.vue'),
        title: {
          en: 'Getting started with labs',
          fr: 'Premiers pas avec les labs'
        },
        description: {
          en: 'From the catalogue to your history: launch a lab, follow the steps, check your work.',
          fr: 'Du catalogue à votre historique : lancer un lab, suivre les étapes, vérifier votre travail.'
        }
      },
      {
        route: 'labs/creation',
        component: () => import('../components/Pages/Help/ScenarioCreation.vue'),
        title: {
          en: 'Creating labs',
          fr: 'Création de labs'
        },
        description: {
          en: 'For trainers: the lab editor, the four step types and their scripts, translations.',
          fr: 'Pour les formateurs : l\'éditeur de labs, les quatre types d\'étape et leurs scripts, les traductions.'
        }
      },
      {
        route: 'labs/browser-machines',
        component: () => import('../components/Pages/Help/ScenarioBrowserMachines.vue'),
        title: {
          en: 'Machines in your browser',
          fr: 'Les machines dans votre navigateur'
        },
        description: {
          en: 'Labs whose machine starts in your browser tab.',
          fr: 'Les labs dont la machine démarre dans l\'onglet de votre navigateur.'
        },
        featureFlag: 'local_machines'
      },
      {
        route: 'labs/several-machines',
        component: () => import('../components/Pages/Help/LabNetworkRun.vue'),
        title: {
          en: 'Using a lab with several machines',
          fr: 'Utiliser un lab à plusieurs machines'
        },
        description: {
          en: 'Move between machines, read the network drawing, cut a cable.',
          fr: 'Passer d\'une machine à l\'autre, lire le schéma du réseau, couper un câble.'
        },
        featureFlag: 'multi_machine_labs'
      },
      {
        route: 'labs/several-machines-creation',
        component: () => import('../components/Pages/Help/LabNetworkCreation.vue'),
        title: {
          en: 'Building a lab with several machines',
          fr: 'Créer un lab à plusieurs machines'
        },
        description: {
          en: 'For trainers: machines, switches, cables and VLANs in the lab editor.',
          fr: 'Pour les formateurs : les machines, les switchs, les câbles et les VLAN dans l\'éditeur de labs.'
        },
        featureFlag: 'multi_machine_labs'
      },
      {
        route: 'labs/machine-templates',
        component: () => import('../components/Pages/Help/LabMachineTemplates.vue'),
        title: {
          en: 'Machine templates',
          fr: 'Les templates de machines'
        },
        description: {
          en: 'Start a ready-made machine, or prepare one for your labs.',
          fr: 'Démarrer une machine toute prête, ou en préparer une pour vos labs.'
        },
        featureFlag: 'machine_templates'
      }
    ]
  })
}
