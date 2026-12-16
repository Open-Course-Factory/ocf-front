<!--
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
-->

<!-- Using a lab with several machines: its tabs, its drawing, its cables, and
     what stopping it keeps. -->
<template>
  <HelpArticle
    :title="t('labNetworkRunHelp.title')"
    :intro="t('labNetworkRunHelp.intro')"
    :next="[
      { route: 'labs/getting-started', title: t('labNetworkRunHelp.next.gettingStarted.title'), why: t('labNetworkRunHelp.next.gettingStarted.why') },
      { route: 'labs/several-machines-creation', title: t('labNetworkRunHelp.next.creation.title'), why: t('labNetworkRunHelp.next.creation.why') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('labNetworkRunHelp.machines.title') }}</h2>
      <p v-for="key in ['tabs', 'step', 'paste']" :key="key">{{ t(`labNetworkRunHelp.machines.${key}`) }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('labNetworkRunHelp.drawing.title') }}</h2>
      <p v-for="key in ['views', 'open', 'folded']" :key="key"><HelpMarkedText :text="t(`labNetworkRunHelp.drawing.${key}`)" /></p>
    </section>

    <section class="help-section">
      <h2>{{ t('labNetworkRunHelp.cables.title') }}</h2>
      <p>{{ t('labNetworkRunHelp.cables.intro') }}</p>
      <ul>
        <li v-for="key in ['cut', 'plug', 'refused']" :key="key">{{ t(`labNetworkRunHelp.cables.${key}`) }}</li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('labNetworkRunHelp.stop.title') }}</h2>
      <p v-for="key in ['together', 'resume', 'ends']" :key="key"><HelpMarkedText :text="t(`labNetworkRunHelp.stop.${key}`)" /></p>
      <!-- The one loss a learner cannot undo: the page's only warning box. -->
      <div class="ocf-help-callout" role="note">
        <TriangleAlert :size="20" aria-hidden="true" />
        <p>{{ t('labNetworkRunHelp.stop.lost') }}</p>
      </div>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { TriangleAlert } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import HelpMarkedText from './HelpMarkedText'
import { useTranslations } from '../../../composables/useTranslations'

const { t } = useTranslations({
  en: {
    labNetworkRunHelp: {
      title: 'Using a lab with several machines',
      intro: 'Some labs give you several machines linked by a network. You follow the steps as in any other lab, but you move from one machine to another.',
      machines: {
        title: 'Move between machines',
        tabs: 'Each machine has its own tab above the terminal. The coloured dot on the tab shows its state: being set up, running, or a cable cut.',
        step: 'When you start a step, the tab of the machine it uses opens by itself. You can open the others at any time: their terminals keep running.',
        paste: 'When you click a command in the instructions, it is pasted into the terminal you have open. Check that you are on the right machine first.'
      },
      drawing: {
        title: 'Read the network drawing',
        views: 'On the left, [[Equipment]] lists the machines, the switches and the cables. [[Drawing]] shows how they are linked.',
        open: 'Click a machine in the drawing to open its terminal.',
        folded: 'On a small screen, this panel starts folded to leave room for the terminal. Click its arrow to open it.'
      },
      cables: {
        title: 'Cut a cable and plug it back in',
        intro: 'Some labs let you cut cables, to see what happens when a link fails:',
        cut: 'Click a cable to cut it. It then shows as a dashed line.',
        plug: 'Click it again to plug it back in.',
        refused: 'If nothing changes, read the message under the drawing: it says why this cable cannot be changed.'
      },
      stop: {
        title: 'Stop and resume the lab',
        together: 'The machines go together: you cannot stop only one of them. For a lab with three machines, the button [[Stop the machines (3), keep my progress]] stops all three.',
        resume: 'The steps you have completed are kept. When you resume the lab, its machines are rebuilt at the step you had reached.',
        ends: 'In a few labs, stopping ends the attempt. The button then says [[Stop the lab (3 machines)]], and you cannot resume.',
        lost: 'What you did on the machines is lost when they stop: files you created, software you installed. Copy what you want to keep first.'
      },
      next: {
        gettingStarted: {
          title: 'Getting started with labs',
          why: 'the steps, the hints and the checks.'
        },
        creation: {
          title: 'Building a lab with several machines',
          why: 'for trainers.'
        }
      }
    }
  },
  fr: {
    labNetworkRunHelp: {
      title: 'Utiliser un lab à plusieurs machines',
      intro: 'Certains labs vous donnent plusieurs machines reliées par un réseau. Vous suivez les étapes comme dans les autres labs, mais vous passez d\'une machine à l\'autre.',
      machines: {
        title: 'Passer d\'une machine à l\'autre',
        tabs: 'Chaque machine a son onglet, au-dessus du terminal. Le point de couleur sur l\'onglet indique son état\u00a0: en préparation, en marche, ou avec un câble coupé.',
        step: 'Quand vous commencez une étape, l\'onglet de la machine à utiliser s\'ouvre tout seul. Vous pouvez ouvrir les autres à tout moment\u00a0: leurs terminaux continuent de tourner.',
        paste: 'Quand vous cliquez sur une commande des consignes, elle est collée dans le terminal ouvert. Vérifiez d\'abord que vous êtes sur la bonne machine.'
      },
      drawing: {
        title: 'Lire le schéma du réseau',
        views: 'À gauche, l\'onglet [[Équipements]] donne la liste des machines, des switchs et des câbles. L\'onglet [[Schéma]] montre comment ils sont reliés.',
        open: 'Cliquez sur une machine du schéma pour ouvrir son terminal.',
        folded: 'Sur un petit écran, ce panneau est replié au départ pour laisser la place au terminal. Cliquez sur sa flèche pour l\'ouvrir.'
      },
      cables: {
        title: 'Couper un câble et le rebrancher',
        intro: 'Certains labs vous laissent couper des câbles, pour voir ce qui se passe quand un lien tombe en panne\u00a0:',
        cut: 'Cliquez sur un câble pour le couper. Il s\'affiche alors en pointillés.',
        plug: 'Cliquez de nouveau dessus pour le rebrancher.',
        refused: 'Si rien ne change, lisez le message sous le schéma\u00a0: il explique pourquoi vous ne pouvez pas modifier ce câble.'
      },
      stop: {
        title: 'Arrêter et reprendre le lab',
        together: 'Les machines fonctionnent ensemble\u00a0: vous ne pouvez pas en arrêter une seule. Dans un lab à trois machines, le bouton [[Arrêter les machines (3), garder ma progression]] arrête les trois.',
        resume: 'Les étapes que vous avez validées sont conservées. Quand vous reprenez le lab, ses machines sont recréées à l\'étape où vous en étiez.',
        ends: 'Dans quelques labs, l\'arrêt met fin à la tentative. Le bouton indique alors [[Arrêter le lab (3 machines)]], et vous ne pourrez pas reprendre.',
        lost: 'Ce que vous avez fait sur les machines est perdu quand elles s\'arrêtent\u00a0: les fichiers créés, les logiciels installés. Copiez d\'abord ce que vous voulez garder.'
      },
      next: {
        gettingStarted: {
          title: 'Premiers pas avec les labs',
          why: 'les étapes, les indices et les vérifications.'
        },
        creation: {
          title: 'Créer un lab à plusieurs machines',
          why: 'pour les formateurs.'
        }
      }
    }
  }
})
</script>
