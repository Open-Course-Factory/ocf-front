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

import { SquareTerminal } from 'lucide-vue-next'
import type { useHelpRegistryStore } from '../stores/helpRegistry'

export function registerTerminalsHelp(store: ReturnType<typeof useHelpRegistryStore>) {
  store.registerSection({
    id: 'terminals',
    title: {
      en: 'Terminals',
      fr: 'Terminaux'
    },
    description: {
      en: 'Real Linux machines in your browser: create, use and manage your sessions.',
      fr: 'De vraies machines Linux dans votre navigateur : créer, utiliser et gérer vos sessions.'
    },
    icon: SquareTerminal,
    featureFlag: 'terminal_management',
    items: [
      {
        route: 'terminals/getting-started',
        component: () => import('../components/Pages/Help/TerminalGettingStarted.vue'),
        title: {
          en: 'Getting started',
          fr: 'Premiers pas'
        },
        description: {
          en: 'Pick an environment, a size and a few options, click Create, and work in a real Linux machine.',
          fr: 'Choisissez un environnement, une taille et quelques options, cliquez sur Créer, et travaillez dans une vraie machine Linux.'
        }
      },
      {
        route: 'terminals/managing-sessions',
        component: () => import('../components/Pages/Help/TerminalManagingSessions.vue'),
        title: {
          en: 'Managing sessions',
          fr: 'Gestion des sessions'
        },
        description: {
          en: 'The My sessions page, ephemeral and persistent sessions, the My usage panel and your history.',
          fr: 'La page Mes sessions, sessions éphémères et persistantes, le panneau Mon utilisation et votre historique.'
        }
      },
      {
        route: 'terminals/troubleshooting',
        component: () => import('../components/Pages/Help/TerminalTroubleshooting.vue'),
        title: {
          en: 'Troubleshooting',
          fr: 'Dépannage'
        },
        description: {
          en: 'A session that will not start, a black terminal, a greyed button: what each message means.',
          fr: 'Une session qui ne démarre pas, un terminal noir, un bouton grisé : ce que chaque message veut dire.'
        }
      },
      {
        route: 'terminals/ssh-keys',
        component: () => import('../components/Pages/Help/SSHKeyManagement.vue'),
        title: {
          en: 'SSH keys and access key',
          fr: 'Clés SSH et clé d\'accès'
        },
        description: {
          en: 'Your terminal access key is created for you; the SSH keys settings page.',
          fr: 'Votre clé d\'accès terminal est créée pour vous ; la page Clés SSH des paramètres.'
        }
      },
      {
        route: 'terminals/exposed-ports',
        component: () => import('../components/Pages/Help/TerminalExposedPorts.vue'),
        title: {
          en: 'Public URL for a port',
          fr: 'URL publique pour un port'
        },
        description: {
          en: 'Publish a web page, an API or a dashboard running in your session.',
          fr: 'Publier une page web, une API ou un tableau de bord qui tourne dans votre session.'
        }
      }
    ]
  })
}
