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
    :title="t('helpClasses.results.title')"
    :intro="t('helpClasses.results.intro')"
    :next="[
      { route: 'classes/live', title: t('helpClasses.results.next.live.title'), why: t('helpClasses.results.next.live.description') },
      { route: 'classes/settings', title: t('helpClasses.results.next.settings.title'), why: t('helpClasses.results.next.settings.description') },
      { route: 'labs/getting-started', title: t('helpClasses.results.next.scenarios.title'), why: t('helpClasses.results.next.scenarios.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('helpClasses.results.analytics.title') }}</h2>
      <p>{{ t('helpClasses.results.analytics.p1') }}</p>
      <HelpScreenshot name="class-results" :caption="t('helpClasses.results.analytics.caption')" />
      <ul>
        <li v-html="t('helpClasses.results.analytics.tiles')"></li>
        <li v-html="t('helpClasses.results.analytics.table')"></li>
        <li v-html="t('helpClasses.results.analytics.export')"></li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.results.learners.title') }}</h2>
      <p>{{ t('helpClasses.results.learners.p1') }}</p>
      <div class="step-card">
        <div class="step-number">1</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.results.learners.step1.title') }}</h4>
          <p>{{ t('helpClasses.results.learners.step1.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">2</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.results.learners.step2.title') }}</h4>
          <p>{{ t('helpClasses.results.learners.step2.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">3</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.results.learners.step3.title') }}</h4>
          <ul>
            <li v-html="t('helpClasses.results.learners.step3.steps')"></li>
            <li v-html="t('helpClasses.results.learners.step3.commands')"></li>
          </ul>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.results.csv.title') }}</h2>
      <ul>
        <li v-html="t('helpClasses.results.csv.analytics')"></li>
        <li v-html="t('helpClasses.results.csv.results')"></li>
        <li v-html="t('helpClasses.results.csv.commands')"></li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.results.replay.title') }}</h2>
      <p>{{ t('helpClasses.results.replay.p1') }}</p>
      <ul>
        <li>{{ t('helpClasses.results.replay.search') }}</li>
        <li>{{ t('helpClasses.results.replay.stopped') }}</li>
        <li>{{ t('helpClasses.results.replay.breakdown') }}</li>
      </ul>
      <div class="help-section info">
        <p>{{ t('helpClasses.results.replay.notice') }}</p>
      </div>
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
      results: {
        title: 'The results of the class',
        intro: 'After the session, two levels of reading: the figures of the class, lab by lab, and each learner\'s work, step by step. Both are on the Results page of the class, and export to CSV.',
        analytics: {
          title: 'The Results page',
          p1: 'The labs of the class, filed by course as in Prepare: for each, how many learners have finished it.',
          caption: 'The Results page: the labs by course, the results of each, then the records of the class.',
          tiles: '<strong>The name of a course</strong>: the share of its labs that are finished and the average grade. Click it to fold it.',
          table: '<strong>Each lab</strong>: how many learners have finished it, how many others have started it, the average grade and time. For an exam, "Publish the grades" shows them to the learners.',
          export: '<strong>"Export as CSV"</strong>: one line per lab, with its course.'
        },
        learners: {
          title: 'Each learner\'s results',
          p1: 'Grades and steps are read per lab, on the Results page.',
          step1: {
            title: 'On the row of the lab, click "View the results"',
            description: 'One line per learner: status (in progress, completed, abandoned…), grade, progress, hints used, started and completed dates. Tick lines to export a selection.'
          },
          step2: {
            title: 'Open "Details" on a line',
            description: 'The learner\'s session: the grade and the number of correct answers, then two tabs.'
          },
          step3: {
            title: 'Read the two tabs',
            steps: '<strong>Steps</strong>: every step of the lab with its type (terminal, flag, reading, quiz), its status, the attempts, hints and time it took, and for a quiz the questions with the learner\'s answer against the correct one.',
            commands: '<strong>Commands</strong>: everything the learner typed in the terminal during that session, all at once or step by step ("Per step" shows the commands run while each step was active). Exportable as CSV.'
          }
        },
        csv: {
          title: 'The CSV exports',
          analytics: '<strong>Results → Export as CSV</strong>: one line per lab with the class figures.',
          results: '<strong>View the results → Export CSV / Export selected / Export this learner</strong>: one line per learner and per step (name, email, status, grade, step, title, type, status, attempts, hints, time, and the quiz questions with each answer marked correct or not). Ready for a spreadsheet or a gradebook.',
          commands: '<strong>Commands</strong>: from a learner\'s session detail (that session), or from the page The commands typed, below (the whole class).'
        },
        replay: {
          title: 'The commands typed',
          p1: 'At the bottom of the Results page, under "Following the class": every command typed in the terminals of the class, with the learner and the time. It is a forensic tool, for finding out what happened in one session, not for following the class day to day (the Live page is for that).',
          search: 'A search box filters the commands; the table pages through them.',
          stopped: '"Include stopped sessions" widens the list to sessions that are over.',
          breakdown: 'Summary cards (total commands, active learners, sessions, average time) and a per-learner breakdown sit above the table.',
          notice: 'Learners are told: the first time a terminal opens, a notice says that commands are recorded. They can export or delete their own history from their terminal sessions.'
        },
        next: {
          live: { title: 'Following the class live', description: 'During the session rather than after.' },
          settings: { title: 'Settings and archiving', description: 'Closing the class once the results are in.' },
          scenarios: { title: 'Labs for learners', description: 'What a session looks like on their side.' }
        }
      }
    }
  },
  fr: {
    helpClasses: {
      results: {
        title: 'Les résultats de la classe',
        intro: 'Après la séance, deux niveaux de lecture : les chiffres de la classe, lab par lab, et le travail de chaque apprenant, étape par étape. Les deux sont dans la page Bilan de la classe, et s\'exportent en CSV.',
        analytics: {
          title: 'La page Bilan',
          p1: 'Les labs de la classe, rangés par cours comme dans Préparer\u00a0: pour chacun, combien d\'apprenants l\'ont terminé.',
          caption: 'La page Bilan\u00a0: les labs par cours, les résultats de chacun, puis le suivi de la classe.',
          tiles: '<strong>Le nom d\'un cours</strong>\u00a0: la part des labs terminés et la note moyenne. Un clic le replie.',
          table: '<strong>Chaque lab</strong>\u00a0: combien d\'apprenants l\'ont terminé, combien d\'autres l\'ont commencé, la note et le temps moyens. Pour un examen, «\u00a0Publier les notes\u00a0» les montre aux apprenants.',
          export: '<strong>«\u00a0Exporter en CSV\u00a0»</strong>\u00a0: une ligne par lab, avec son cours.'
        },
        learners: {
          title: 'Les résultats de chaque apprenant',
          p1: 'Les notes et les étapes se lisent par lab, dans la page Bilan.',
          step1: {
            title: 'Sur la ligne du lab, cliquez sur «\u00a0Voir les résultats\u00a0»',
            description: 'Une ligne par apprenant : statut (en cours, terminé, abandonné…), note, progression, indices utilisés, dates de début et de fin. Cochez des lignes pour exporter une sélection.'
          },
          step2: {
            title: 'Ouvrez « Détails » sur une ligne',
            description: 'La session de l\'apprenant : la note et le nombre de bonnes réponses, puis deux onglets.'
          },
          step3: {
            title: 'Lisez les deux onglets',
            steps: '<strong>Étapes</strong>\u00a0: chaque étape du lab avec son type (terminal, flag, lecture, quiz), son statut, les tentatives, les indices et le temps passé, et pour un quiz les questions avec la réponse de l\'apprenant face à la bonne.',
            commands: '<strong>Commandes</strong>\u00a0: tout ce que l\'apprenant a tapé dans le terminal pendant cette session, en bloc ou étape par étape (« Par étape » montre les commandes lancées pendant que chaque étape était active). Exportable en CSV.'
          }
        },
        csv: {
          title: 'Les exports CSV',
          analytics: '<strong>Bilan → Exporter en CSV</strong>\u00a0: une ligne par lab avec les chiffres de la classe.',
          results: '<strong>Voir les résultats → Exporter CSV / Exporter la sélection / Exporter cet apprenant</strong> : une ligne par apprenant et par étape (nom, e-mail, statut, note, étape, titre, type, statut, tentatives, indices, temps, et les questions de quiz avec chaque réponse marquée juste ou fausse). Prêt pour un tableur ou un carnet de notes.',
          commands: '<strong>Commandes</strong> : depuis le détail de session d\'un apprenant (cette session), ou depuis la page Les commandes tapées, ci-dessous (toute la classe).'
        },
        replay: {
          title: 'Les commandes tapées',
          p1: 'En bas de la page Bilan, sous «\u00a0Le suivi de la classe\u00a0»\u00a0: toutes les commandes tapées dans les terminaux de la classe, avec l\'apprenant et l\'heure. C\'est un outil d\'enquête, pour comprendre ce qui s\'est passé dans une session, pas pour suivre la classe au quotidien (la page En direct est là pour ça).',
          search: 'Un champ de recherche filtre les commandes ; le tableau les parcourt page par page.',
          stopped: '« Inclure les sessions arrêtées » élargit la liste aux sessions terminées.',
          breakdown: 'Des cartes de synthèse (total des commandes, apprenants actifs, sessions, temps moyen) et une répartition par apprenant précèdent le tableau.',
          notice: 'Les apprenants sont prévenus : à la première ouverture d\'un terminal, un avis indique que les commandes sont enregistrées. Ils peuvent exporter ou supprimer leur propre historique depuis leurs sessions terminal.'
        },
        next: {
          live: { title: 'Suivre la classe en direct', description: 'Pendant la séance plutôt qu\'après.' },
          settings: { title: 'Réglages et archivage', description: 'Clôturer la classe une fois les résultats relevés.' },
          scenarios: { title: 'Les labs côté apprenant', description: 'À quoi ressemble une session de leur côté.' }
        }
      }
    }
  }
})
</script>
