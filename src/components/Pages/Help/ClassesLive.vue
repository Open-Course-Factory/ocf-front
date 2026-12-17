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

<template>
  <HelpArticle
    :title="t('helpClasses.live.title')"
    :intro="t('helpClasses.live.intro')"
    :next="[
      { route: 'classes/results', title: t('helpClasses.live.next.results.title'), why: t('helpClasses.live.next.results.description') },
      { route: 'classes/labs', title: t('helpClasses.live.next.scenarios.title'), why: t('helpClasses.live.next.scenarios.description') },
      { route: 'terminals/managing-sessions', title: t('helpClasses.live.next.terminals.title'), why: t('helpClasses.live.next.terminals.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('helpClasses.live.learners.title') }}</h2>
      <p>{{ t('helpClasses.live.learners.p1') }}</p>
      <HelpScreenshot name="class-live" :caption="t('helpClasses.live.learners.caption')" />
      <ul>
        <li v-for="state in ['help', 'waiting', 'away', 'elsewhere', 'working', 'done']" :key="state" v-html="t(`helpClasses.live.learners.${state}`)"></li>
      </ul>
      <p>{{ t('helpClasses.live.learners.order') }}</p>
      <div class="help-section info">
        <p>{{ t('helpClasses.live.learners.idleNote') }}</p>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.live.pace.title') }}</h2>
      <p>{{ t('helpClasses.live.pace.p1') }}</p>
      <ul>
        <li v-html="t('helpClasses.live.pace.line')"></li>
        <li v-html="t('helpClasses.live.pace.oneLab')"></li>
        <li v-html="t('helpClasses.live.pace.hold')"></li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.live.act.title') }}</h2>
      <p>{{ t('helpClasses.live.act.p1') }}</p>
      <ul>
        <li v-for="action in ['take', 'validate', 'steps', 'start', 'controls']" :key="action" v-html="t(`helpClasses.live.act.${action}`)"></li>
      </ul>
      <div class="help-section warning">
        <div class="warning-content">
          <p v-html="t('helpClasses.live.act.shared')"></p>
        </div>
      </div>
      <p>{{ t('helpClasses.live.act.learnerSide') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.live.screens.title') }}</h2>
      <p>{{ t('helpClasses.live.screens.p1') }}</p>
      <HelpScreenshot name="class-wall" :caption="t('helpClasses.live.screens.caption')" />
      <p>{{ t('helpClasses.live.screens.arrange') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.live.access.title') }}</h2>
      <p>{{ t('helpClasses.live.access.p1') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useTranslations } from '../../../composables/useTranslations'
import HelpScreenshot from './HelpScreenshot.vue'
import HelpArticle from './HelpArticle.vue'

const { t } = useTranslations({
  en: {
    helpClasses: {
      live: {
        title: 'Following the class live',
        intro: 'The Live page answers, during the session, the two questions a trainer keeps asking: who needs me, and where is everyone? The learners are on the left, those to help first; the one you choose opens on the right, with their screen and what you can do for them.',
        learners: {
          title: 'The learners, those to help first',
          p1: 'One row per learner: their state, why they are in it, and their step. Click a row to open the learner.',
          caption: 'The Live page: where the class is, the learners, and the chosen one with their screen.',
          help: '<strong>To help</strong>: three failed checks on the step, or nothing done in the lab for ten minutes. Also a learner whose machine could not start.',
          waiting: '<strong>Waiting</strong>: they finished the last open step and wait for you to open the next one.',
          away: '<strong>Absent</strong>: on no lab of the class. If they left one, the row says at which step.',
          elsewhere: '<strong>Elsewhere</strong>: they work on a lab that is not assigned to the class, or on a machine without a lab. You see their screen as usual.',
          working: '<strong>Working</strong>: they are on a lab and moving on.',
          done: '<strong>Finished</strong>: with the time it took and the grade, if there is one.',
          order: 'The buttons above the list keep one state only. The page refreshes every 30 seconds; the rows stay still while your mouse is on them.',
          idleNote: 'What counts is progress in the lab, not typing: a learner who has been typing for ten minutes without checking a step is "to help". That is precisely the one who may be stuck.'
        },
        pace: {
          title: 'Where the class is',
          p1: 'At the top, a line for each lab under way, from its first step to its end.',
          line: '<strong>The circles</strong> say how many learners are on each step. Red means that one of them needs help.',
          oneLab: '<strong>The list of labs</strong> narrows the whole page to one lab. The learners who have not opened it are named under the list.',
          hold: '<strong>"For everyone"</strong>, with a lab chosen, holds the class before a step: learners who get there wait. "Open step …" then lets them through, one step at a time.'
        },
        act: {
          title: 'Helping a learner',
          p1: 'Their screen is read-only until you ask for the keyboard.',
          take: '<strong>Take the keyboard</strong>: you type in their terminal. "Give it back" ends it, and so does moving to another learner.',
          validate: '<strong>Pass the step</strong>: it counts as done and the learner moves on. Quizzes and exams are refused: the answers are the learner\'s.',
          steps: '<strong>Go to another step</strong>: every step of their lab, with the commands they typed.',
          start: '<strong>Start their machine</strong>: for an absent learner, opens a lab they have not started. A lab they left open is never started over.',
          controls: '<strong>Cut internet, stop the sessions, block</strong>: for this learner alone. A confirmation says what it does to their work.',
          shared: '<strong>The keyboard is shared, never taken.</strong> While you type, the learner can type too, and both reach the same terminal. Agree on who types.',
          learnerSide: 'The learner sees in their terminal bar that a trainer is watching, and that a trainer is typing. Two trainers cannot type at the same time.'
        },
        screens: {
          title: 'All the screens at once',
          p1: '"Screens", on the right above the list, shows the terminals side by side. Click one to open the learner.',
          caption: 'The screens of the class, with the state of each learner.',
          arrange: 'Drag a screen, or press Ctrl + Left / Right on it, to arrange them like the room. Your choice between list and screens is kept for the class.'
        },
        access: {
          title: 'Who can follow a class',
          p1: 'The owner and the managers of the class, and the managers of its organization. Seeing the screens also depends on the organization\'s plan: without it, the page still says where everyone is and who needs help.'
        },
        next: {
          results: { title: 'The results of the class', description: 'After the session: grades, steps, the commands typed.' },
          scenarios: { title: 'Assigning labs', description: 'Start for all, reset, deadlines.' },
          terminals: { title: 'Managing terminal sessions', description: 'Your own sessions: stop, share, expiry.' }
        }
      }
    }
  },
  fr: {
    helpClasses: {
      live: {
        title: 'Suivre la classe en direct',
        intro: 'La page En direct répond, pendant la séance, aux deux questions que se pose sans cesse un formateur\u00a0: qui a besoin de moi, et où en est chacun\u00a0? Les apprenants sont à gauche, ceux à aider en premier. Celui que vous choisissez s\'ouvre à droite, avec son écran et ce que vous pouvez faire pour lui.',
        learners: {
          title: 'Les apprenants, ceux à aider en premier',
          p1: 'Une ligne par apprenant\u00a0: son état, la raison et son étape. Cliquez sur une ligne pour ouvrir l\'apprenant.',
          caption: 'La page En direct\u00a0: où en est la classe, les apprenants, et celui que vous avez choisi avec son écran.',
          help: '<strong>À aider</strong>\u00a0: trois essais ratés sur l\'étape, ou rien de fait dans le lab depuis dix minutes. C\'est aussi le cas d\'un apprenant dont la machine n\'a pas pu démarrer.',
          waiting: '<strong>En attente</strong>\u00a0: il a fini la dernière étape ouverte et attend que vous ouvriez la suivante.',
          away: '<strong>Absent</strong>\u00a0: il n\'est sur aucun lab de la classe. S\'il en a quitté un, la ligne dit à quelle étape.',
          elsewhere: '<strong>Ailleurs</strong>\u00a0: il travaille sur un lab qui n\'est pas assigné à la classe, ou sur une machine sans lab. Vous voyez son écran comme d\'habitude.',
          working: '<strong>Avance</strong>\u00a0: il est sur un lab et progresse.',
          done: '<strong>Terminé</strong>\u00a0: avec le temps qu\'il a mis et sa note, s\'il y en a une.',
          order: 'Les boutons au-dessus de la liste ne gardent qu\'un état. La page s\'actualise toutes les 30 secondes\u00a0; les lignes ne bougent pas tant que votre souris est dessus.',
          idleNote: 'C\'est la progression dans le lab qui compte, pas la frappe\u00a0: un apprenant qui tape depuis dix minutes sans vérifier d\'étape est «\u00a0à aider\u00a0». C\'est justement celui qui est peut-être bloqué.'
        },
        pace: {
          title: 'Où en est la classe',
          p1: 'En haut, une ligne pour chaque lab en cours, de sa première étape à la fin.',
          line: '<strong>Les ronds</strong> donnent le nombre d\'apprenants sur chaque étape. En rouge, l\'un d\'eux a besoin d\'aide.',
          oneLab: '<strong>La liste des labs</strong> limite toute la page à un seul lab. Les apprenants qui ne l\'ont pas ouvert sont nommés sous la liste.',
          hold: '<strong>«\u00a0Actions pour tous\u00a0»</strong>, quand un lab est choisi, bloque la classe avant une étape\u00a0: les apprenants qui y arrivent attendent. «\u00a0Ouvrir l\'étape…\u00a0» les laisse ensuite passer, une étape à la fois.'
        },
        act: {
          title: 'Aider un apprenant',
          p1: 'Vous voyez son écran, mais vous n\'y tapez rien tant que vous ne prenez pas la main.',
          take: '<strong>Prendre la main</strong>\u00a0: vous tapez dans son terminal. «\u00a0Rendre la main\u00a0» y met fin, tout comme passer à un autre apprenant.',
          validate: '<strong>Valider l\'étape</strong>\u00a0: elle compte comme réussie et l\'apprenant passe à la suite. C\'est refusé pour les quiz et les examens\u00a0: c\'est à l\'apprenant de répondre.',
          steps: '<strong>Aller à une autre étape</strong>\u00a0: toutes les étapes de son lab, avec les commandes qu\'il a tapées.',
          start: '<strong>Démarrer sa machine</strong>\u00a0: pour un apprenant absent, ouvre un lab qu\'il n\'a pas commencé. Un lab laissé ouvert n\'est jamais recommencé.',
          controls: '<strong>Couper internet, arrêter les sessions, bloquer</strong>\u00a0: pour cet apprenant seulement. Une confirmation explique ce que devient son travail.',
          shared: '<strong>La main est partagée, jamais prise.</strong> Pendant que vous tapez, l\'apprenant peut taper aussi, et tout arrive dans le même terminal. Mettez-vous d\'accord sur qui tape.',
          learnerSide: 'L\'apprenant voit dans la barre de son terminal qu\'un formateur le regarde, puis qu\'un formateur tape. Deux formateurs ne peuvent pas taper en même temps.'
        },
        screens: {
          title: 'Tous les écrans à la fois',
          p1: '«\u00a0Écrans\u00a0», à droite au-dessus de la liste, montre les terminaux côte à côte. Cliquez sur un écran pour ouvrir l\'apprenant.',
          caption: 'Les écrans de la classe, avec l\'état de chaque apprenant.',
          arrange: 'Glissez un écran, ou appuyez sur Ctrl + Gauche / Droite quand il est sélectionné, pour les disposer comme la salle. Votre choix entre liste et écrans est gardé pour la classe.'
        },
        access: {
          title: 'Qui peut suivre une classe',
          p1: 'Le propriétaire et les gestionnaires de la classe, et les gestionnaires de son organisation. Voir les écrans dépend aussi du forfait de l\'organisation\u00a0: sans cette option, la page dit quand même où en est chacun et qui a besoin d\'aide.'
        },
        next: {
          results: { title: 'Les résultats de la classe', description: 'Après la séance\u00a0: notes, étapes, commandes tapées.' },
          scenarios: { title: 'Assigner des labs', description: 'Lancer pour tous, réinitialiser, dates limites.' },
          terminals: { title: 'Gérer les sessions terminal', description: 'Vos propres sessions : arrêt, partage, expiration.' }
        }
      }
    }
  }
})
</script>
