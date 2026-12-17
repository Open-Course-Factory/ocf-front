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
    :title="t('helpClasses.scenarios.title')"
    :intro="t('helpClasses.scenarios.intro')"
    :next="[
      { route: 'classes/live', title: t('helpClasses.scenarios.next.live.title'), why: t('helpClasses.scenarios.next.live.description') },
      { route: 'classes/results', title: t('helpClasses.scenarios.next.results.title'), why: t('helpClasses.scenarios.next.results.description') },
      { route: 'labs/creation', title: t('helpClasses.scenarios.next.creation.title'), why: t('helpClasses.scenarios.next.creation.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('helpClasses.scenarios.assign.title') }}</h2>
      <p>{{ t('helpClasses.scenarios.assign.p1') }}</p>
      <HelpScreenshot name="class-scenarios" :caption="t('helpClasses.scenarios.assign.caption')" />
      <div class="step-card">
        <div class="step-number">1</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.scenarios.assign.step1.title') }}</h4>
          <p v-html="t('helpClasses.scenarios.assign.step1.description')"></p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">2</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.scenarios.assign.step2.title') }}</h4>
          <p>{{ t('helpClasses.scenarios.assign.step2.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">3</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.scenarios.assign.step3.title') }}</h4>
          <p>{{ t('helpClasses.scenarios.assign.step3.description') }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.scenarios.course.title') }}</h2>
      <p>{{ t('helpClasses.scenarios.course.p1') }}</p>
      <ul>
        <li v-html="t('helpClasses.scenarios.course.create')"></li>
        <li v-html="t('helpClasses.scenarios.course.move')"></li>
        <li v-html="t('helpClasses.scenarios.course.hide')"></li>
      </ul>
      <p>{{ t('helpClasses.scenarios.course.fold') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.scenarios.card.title') }}</h2>
      <p>{{ t('helpClasses.scenarios.card.p1') }}</p>
      <ul>
        <li v-html="t('helpClasses.scenarios.card.visible')"></li>
        <li v-html="t('helpClasses.scenarios.card.bulkStart')"></li>
        <li v-html="t('helpClasses.scenarios.card.results')"></li>
        <li v-html="t('helpClasses.scenarios.card.reset')"></li>
        <li v-html="t('helpClasses.scenarios.card.export')"></li>
        <li v-html="t('helpClasses.scenarios.card.remove')"></li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.scenarios.bulk.title') }}</h2>
      <p>{{ t('helpClasses.scenarios.bulk.p1') }}</p>
      <ul>
        <li>{{ t('helpClasses.scenarios.bulk.learnersOnly') }}</li>
        <li>{{ t('helpClasses.scenarios.bulk.replaces') }}</li>
        <li>{{ t('helpClasses.scenarios.bulk.duration') }}</li>
        <li>{{ t('helpClasses.scenarios.bulk.result') }}</li>
      </ul>
      <div class="help-section warning">
        <div class="warning-content">
          <p>{{ t('helpClasses.scenarios.bulk.quota') }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.scenarios.learner.title') }}</h2>
      <p>{{ t('helpClasses.scenarios.learner.p1') }}</p>
      <HelpScreenshot name="learner-scenarios" :caption="t('helpClasses.scenarios.learner.caption')" />
      <ul>
        <li>{{ t('helpClasses.scenarios.learner.window') }}</li>
        <li>{{ t('helpClasses.scenarios.learner.context') }}</li>
        <li>{{ t('helpClasses.scenarios.learner.resume') }}</li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.scenarios.import.title') }}</h2>
      <p>{{ t('helpClasses.scenarios.import.p1') }}</p>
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
      scenarios: {
        title: 'Assigning labs',
        intro: 'A lab becomes the class\'s work once it is assigned. From the Labs page of the class you choose it, frame it in time, start it for everyone and open its results.',
        assign: {
          title: 'Assigning a lab',
          p1: 'The Labs page lists what is assigned; the "Add a lab" button adds one.',
          caption: 'The labs of a class, by course: whether learners see them, their dates, and how many learners finished.',
          step1: {
            title: 'Pick the lab',
            description: 'The list has three sections: the <strong>organization library</strong> (labs created in your organization), the <strong>group labs</strong> (imported directly into this class) and the <strong>public labs</strong> of the platform. A search box filters by title.'
          },
          step2: {
            title: 'Frame it in time (optional)',
            description: 'A start date and a deadline. Both are optional: without them the lab is available as soon as it is assigned, for as long as it stays assigned.'
          },
          step3: {
            title: 'Assign',
            description: 'The lab appears in the list as "Visible" and, from now on, in the catalogue of every learner of the class.'
          }
        },
        course: {
          title: 'Filing the labs by course',
          p1: 'A class that follows several courses can file each lab under its course. The course is a name you choose: the labs that share it are shown together.',
          create: '<strong>New course</strong>: give it a name, then tick its labs.',
          move: '<strong>Change course</strong>, in the menu of a lab: choose another course, or leave the name empty to put it in none.',
          hide: '<strong>Hide all</strong> or <strong>Show all</strong>: for every lab of the course at once.',
          fold: 'Click the name of a course to fold it. This browser remembers the folded ones.'
        },
        card: {
          title: 'Each assigned lab',
          p1: 'A row says whether the learners see the lab, its dates, and how many of those who started it have finished. The other actions are in the menu at the end of the row:',
          visible: '<strong>Hide</strong> or <strong>Show</strong>: a hidden lab leaves the learners\' list. Their progress is kept.',
          results: '<strong>View the results</strong> — one line per learner: status, grade, progress, hints used, started and completed dates, and the detail of every step (see Results and analytics).',
          bulkStart: '<strong>Start for all</strong> — opens a session for every learner at once (below).',
          reset: '<strong>Reset the sessions</strong> — abandons every active session on this lab. Learners start over from the first step. Their earlier attempts stay in the results.',
          export: '<strong>Export as JSON / for KillerCoda</strong> — the lab itself, to reuse it elsewhere.',
          remove: '<strong>Remove from the class</strong> — unassigns the lab. It leaves the learners\' catalogue and every session still open on it is abandoned; the results stay readable.'
        },
        bulk: {
          title: 'Starting a lab for the whole class',
          p1: '"Start for all" saves each learner the launch step: every environment is built at once and the learner finds a session ready when they open Labinux. On a platform with several terminal backends you choose which one hosts the class.',
          learnersOnly: 'Sessions are started for the learners only — not for the owner nor the managers.',
          replaces: 'A learner who still holds a session on this lab gets a fresh one: the old session is closed first.',
          duration: 'Each session lasts four hours by default.',
          result: 'The result lists how many sessions were started, and names any learner for whom it failed (no terminal key, quota, environment error).',
          quota: 'Each session started counts against the organization\'s resources like any other terminal: a class of twenty needs room for twenty machines of the size the lab declares. A learner that could not be started is reported, not silently dropped.'
        },
        learner: {
          title: 'What the learner sees',
          p1: 'On their side, the learner opens My labs. The class\'s labs come first, filed by course like on your page, with their due dates; the labs open to all come after:',
          caption: 'A learner\'s My labs page: the lab under way, then the class\'s labs by course.',
          window: 'An assigned lab is visible from its start date to its deadline. Outside that window it leaves the catalogue.',
          context: 'The learner has to be working in the class\'s organization: a lab assigned in "Université Labinux" is not listed while they are in their personal space.',
          resume: '"Start" builds the environment; "Resume" reopens a session already started. A lab started for the class by the trainer is already in "Resume" state.'
        },
        import: {
          title: 'Importing a lab into the class',
          p1: '"Import a lab" creates one from a JSON file or a KillerCoda archive and assigns it to this class in one step. It then appears under "Group labs" when assigning to other classes. Writing labs has its own guide (below).'
        },
        next: {
          live: { title: 'Following the class live', description: 'Who needs help, where everybody is, their screens.' },
          results: { title: 'Results and analytics', description: 'Per learner, per lab, CSV exports.' },
          creation: { title: 'Creating labs', description: 'The lab editor, step types, imports.' }
        }
      }
    }
  },
  fr: {
    helpClasses: {
      scenarios: {
        title: 'Assigner des labs',
        intro: 'Un lab devient le travail de la classe une fois assigné. Depuis la page Labs de la classe, vous le choisissez, le cadrez dans le temps, le lancez pour tout le monde et ouvrez ses résultats.',
        assign: {
          title: 'Assigner un lab',
          p1: 'La page Labs liste ce qui est assigné\u00a0; le bouton «\u00a0Ajouter un lab\u00a0» en ajoute un.',
          caption: 'Les labs d\'une classe, par cours\u00a0: si les apprenants les voient, leurs dates, et combien d\'apprenants les ont terminés.',
          step1: {
            title: 'Choisissez le lab',
            description: 'La liste a trois sections : la <strong>bibliothèque de l\'organisation</strong> (labs créés dans votre organisation), les <strong>labs du groupe</strong> (importés directement dans cette classe) et les <strong>labs publics</strong> de la plateforme. Un champ de recherche filtre par titre.'
          },
          step2: {
            title: 'Cadrez-le dans le temps (facultatif)',
            description: 'Une date de début et une date limite. Les deux sont facultatives : sans elles, le lab est disponible dès l\'assignation, tant qu\'elle reste en place.'
          },
          step3: {
            title: 'Assignez',
            description: 'Le lab apparaît dans la liste, marqué «\u00a0Visible\u00a0», et, désormais, dans le catalogue de chaque apprenant de la classe.'
          }
        },
        course: {
          title: 'Ranger les labs par cours',
          p1: 'Une classe qui suit plusieurs cours peut ranger chaque lab dans le sien. Le cours est un nom que vous choisissez\u00a0: les labs qui portent le même nom sont affichés ensemble.',
          create: '<strong>Nouveau cours</strong>\u00a0: donnez-lui un nom, puis cochez ses labs.',
          move: '<strong>Changer de cours</strong>, dans le menu d\'un lab\u00a0: choisissez un autre cours, ou laissez le nom vide pour ne le ranger dans aucun.',
          hide: '<strong>Tout masquer</strong> ou <strong>Tout montrer</strong>\u00a0: pour tous les labs du cours en une fois.',
          fold: 'Cliquez sur le nom d\'un cours pour le replier. Ce navigateur retient ceux que vous avez repliés.'
        },
        card: {
          title: 'Chaque lab assigné',
          p1: 'Une ligne dit si les apprenants voient le lab, donne ses dates, et combien de ceux qui l\'ont commencé l\'ont terminé. Les autres actions sont dans le menu, au bout de la ligne\u00a0:',
          visible: '<strong>Masquer</strong> ou <strong>Montrer</strong>\u00a0: un lab masqué quitte la liste des apprenants. Leur progression est conservée.',
          results: '<strong>Voir les résultats</strong> — une ligne par apprenant : statut, note, progression, indices utilisés, dates de début et de fin, et le détail de chaque étape (voir Résultats et analytiques).',
          bulkStart: '<strong>Démarrer pour tous</strong> — ouvre une session pour chaque apprenant en une fois (ci-dessous).',
          reset: '<strong>Remettre à zéro</strong> — abandonne toutes les sessions actives sur ce lab. Les apprenants repartent de la première étape. Leurs tentatives précédentes restent dans les résultats.',
          export: '<strong>Exporter en JSON / pour KillerCoda</strong> — le lab lui-même, pour le réutiliser ailleurs.',
          remove: '<strong>Retirer de la classe</strong> — désassigne le lab. Il quitte le catalogue des apprenants et toute session encore ouverte dessus est abandonnée ; les résultats restent lisibles.'
        },
        bulk: {
          title: 'Lancer un lab pour toute la classe',
          p1: '« Démarrer pour tous » épargne à chaque apprenant l\'étape de lancement : tous les environnements sont construits d\'un coup et l\'apprenant trouve une session prête en ouvrant Labinux. Sur une plateforme à plusieurs serveurs de terminaux, vous choisissez lequel héberge la classe.',
          learnersOnly: 'Les sessions sont lancées pour les apprenants seulement — ni pour le propriétaire, ni pour les gestionnaires.',
          replaces: 'Un apprenant qui a encore une session sur ce lab en reçoit une neuve : l\'ancienne est fermée d\'abord.',
          duration: 'Chaque session dure quatre heures par défaut.',
          result: 'Le résultat indique combien de sessions ont été lancées, et nomme les apprenants pour qui cela a échoué (pas de clé de terminal, quota, erreur d\'environnement).',
          quota: 'Chaque session lancée compte dans les ressources de l\'organisation comme n\'importe quel terminal : une classe de vingt a besoin de place pour vingt machines de la taille que déclare le lab. Un apprenant qui n\'a pas pu être lancé est signalé, jamais ignoré en silence.'
        },
        learner: {
          title: 'Ce que voit l\'apprenant',
          p1: 'De son côté, l\'apprenant ouvre Mes labs. Les labs de la classe viennent en premier, rangés par cours comme sur votre page, avec leurs dates\u00a0; les labs ouverts à tous viennent ensuite\u00a0:',
          caption: 'La page Mes labs d\'un apprenant\u00a0: le lab en cours, puis les labs de la classe par cours.',
          window: 'Un lab assigné est visible de sa date de début à sa date limite. Hors de cette fenêtre, il quitte le catalogue.',
          context: 'L\'apprenant doit travailler dans l\'organisation de la classe : un lab assigné dans « Université Labinux » n\'est pas listé tant qu\'il est dans son espace personnel.',
          resume: '« Commencer » construit l\'environnement ; « Reprendre » rouvre une session déjà commencée. Un lab lancé pour la classe par le formateur est déjà en état « Reprendre ».'
        },
        import: {
          title: 'Importer un lab dans la classe',
          p1: '«\u00a0Importer un lab\u00a0» crée un lab à partir d\'un fichier JSON ou d\'une archive KillerCoda et l\'assigne à cette classe en une étape. Il apparaît ensuite sous « Labs du groupe » quand vous assignez à d\'autres classes. L\'écriture des labs a son propre guide (ci-dessous).'
        },
        next: {
          live: { title: 'Suivre la classe en direct', description: 'Qui a besoin d\'aide, où en est chacun, les écrans.' },
          results: { title: 'Résultats et analytiques', description: 'Par apprenant, par lab, exports CSV.' },
          creation: { title: 'Créer des labs', description: 'L\'éditeur de labs, les types d\'étapes, les imports.' }
        }
      }
    }
  }
})
</script>
