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
    :title="t('helpClasses.overview.title')"
    :intro="t('helpClasses.overview.intro')"
    :next="[
      { route: 'classes/members', title: t('helpClasses.overview.next.members.title'), why: t('helpClasses.overview.next.members.description') },
      { route: 'classes/labs', title: t('helpClasses.overview.next.scenarios.title'), why: t('helpClasses.overview.next.scenarios.description') },
      { route: 'organizations/overview', title: t('helpClasses.overview.next.organizations.title'), why: t('helpClasses.overview.next.organizations.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('helpClasses.overview.what.title') }}</h2>
      <p>{{ t('helpClasses.overview.what.p1') }}</p>
      <ul>
        <li v-html="t('helpClasses.overview.what.owner')"></li>
        <li v-html="t('helpClasses.overview.what.managers')"></li>
        <li v-html="t('helpClasses.overview.what.members')"></li>
      </ul>
      <p>{{ t('helpClasses.overview.what.p2') }}</p>
    </section>

    <section class="help-section info">
      <h2>{{ t('helpClasses.overview.where.title') }}</h2>
      <p>{{ t('helpClasses.overview.where.p1') }}</p>
      <p>{{ t('helpClasses.overview.where.p2') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.overview.console.title') }}</h2>
      <p>{{ t('helpClasses.overview.console.p1') }}</p>
      <HelpScreenshot name="my-classes" :caption="t('helpClasses.overview.console.caption')" />
      <ul>
        <li v-html="t('helpClasses.overview.console.row1')"></li>
        <li v-html="t('helpClasses.overview.console.row2')"></li>
        <li v-html="t('helpClasses.overview.console.row3')"></li>
        <li v-html="t('helpClasses.overview.console.row4')"></li>
      </ul>
      <p>{{ t('helpClasses.overview.console.p2') }}</p>
      <router-link v-if="!isPublic" to="/my-classes" class="btn btn-outline">
        <Presentation :size="16" aria-hidden="true" />
        {{ t('helpClasses.overview.console.button') }}
      </router-link>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.overview.create.title') }}</h2>
      <div class="step-card">
        <div class="step-number">1</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.overview.create.step1.title') }}</h4>
          <p>{{ t('helpClasses.overview.create.step1.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">2</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.overview.create.step2.title') }}</h4>
          <ul>
            <li v-html="t('helpClasses.overview.create.step2.name')"></li>
            <li v-html="t('helpClasses.overview.create.step2.organization')"></li>
            <li v-html="t('helpClasses.overview.create.step2.max')"></li>
            <li v-html="t('helpClasses.overview.create.step2.groups')"></li>
          </ul>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">3</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.overview.create.step3.title') }}</h4>
          <p>{{ t('helpClasses.overview.create.step3.description') }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.overview.pages.title') }}</h2>
      <p>{{ t('helpClasses.overview.pages.p1') }}</p>
      <ul>
        <li v-html="t('helpClasses.overview.pages.live')"></li>
        <li v-html="t('helpClasses.overview.pages.members')"></li>
        <li v-html="t('helpClasses.overview.pages.scenarios')"></li>
        <li v-html="t('helpClasses.overview.pages.analytics')"></li>
        <li v-html="t('helpClasses.overview.pages.settings')"></li>
      </ul>
      <p>{{ t('helpClasses.overview.pages.p2') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useTranslations } from '../../../composables/useTranslations'
import HelpScreenshot from './HelpScreenshot.vue'
import { Presentation } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { isPublic } = useHelpAudience()

const { t } = useTranslations({
  en: {
    helpClasses: {
      overview: {
        title: 'What a class is',
        intro: 'A class is the place where you teach on Labinux: your learners, the labs you give them and everything you see of their work, on five pages that share one banner.',
        what: {
          title: 'A group of learners, a trainer, labs',
          p1: 'A class is a group inside a team organization. It has:',
          owner: '<strong>an owner</strong>: the trainer who created it. Only the owner (or a platform administrator) can delete it or hand over the owner role;',
          managers: '<strong>managers</strong>, optionally: colleagues or assistants who see the same five pages as the owner and can add learners, assign labs and supervise;',
          members: '<strong>members</strong>: the learners. They are the ones a lab is started for, the ones counted as "connected", the ones whose results you read.',
          p2: 'Labs are assigned to the class as a whole. Each learner works in their own terminal; you follow all of them from one screen.'
        },
        where: {
          title: 'Classes live in a team organization',
          p1: 'Your personal space carries your plan, not your classes. To open a class you need a team organization (create one from Organizations) and a plan that covers teaching (Formateur, or a School / training-organization plan). On a plan that does not, "My classes" offers the upgrade instead of a creation form.',
          p2: '"My classes" shows the classes and the groups you run in all your organisations, one section per organisation.'
        },
        console: {
          title: 'The "My classes" page',
          p1: 'Everything you teach, one row per class, updated every 30 seconds while the page is open:',
          caption: 'The "My classes" page: one section per organisation, one row per class, with its groups, its learners connected and its labs.',
          row1: '<strong>Who is there</strong>: how many learners are connected right now out of the class, and how many no longer move on in their lab (they may be stuck rather than away).',
          row2: '<strong>What they work on</strong>: one line per lab, with how many learners finished it and its deadline.',
          row3: '<strong>Where to go</strong>: the name of the class opens its live view; its menu leads to Learners, Prepare, Results and Settings. A group you run without its class has its own row, named after both.',
          row4: '<strong>Search and archives</strong>: the search box finds a class by name; "Show the archived classes" adds the classes already archived.',
          p2: 'Classes with someone connected come first, so the one that may need you is never out of sight.',
          button: 'Open My classes'
        },
        create: {
          title: 'Creating a class',
          step1: {
            title: 'Click "New class"',
            description: 'Top right of "My classes". The button is there as soon as you can open a class in one of your organisations.'
          },
          step2: {
            title: 'Fill in the form',
            name: '<strong>Name of the class</strong> (required).',
            organization: '<strong>Organisation</strong>: the form asks for it only when you can open a class in several.',
            max: '<strong>Number of places</strong> (required): each learner takes a place, and each intervenant too.',
            groups: '<strong>Groups, one name per line</strong> (optional): Labinux creates them in the class. You set the dates and the description in the class settings.'
          },
          step3: {
            title: 'Bring learners in and assign a lab',
            description: 'The new class appears in the console. It is empty: the next two guides cover adding learners and assigning labs.'
          }
        },
        pages: {
          title: 'The pages of a class',
          p1: 'Opening a class shows its name, "x/y connected", and its pages:',
          live: '<strong>Live</strong>: the learners, those to help first, with their screens.',
          members: '<strong>Learners</strong>: the roster (add, remove, change roles, regenerate passwords).',
          scenarios: '<strong>Prepare</strong>: the labs, by course (add, hide, start for all).',
          analytics: '<strong>Results</strong>: how far the class got on each lab, the grades, the participation sheet, the commands typed.',
          settings: '<strong>Settings</strong>, at the top right: name, size, sub-groups, archiving.',
          p2: 'Learners who open the class only see the Learners page. The others are for the owner and the managers.'
        },
        next: {
          members: { title: 'Adding learners', description: 'One by one, or by CSV import.' },
          scenarios: { title: 'Assigning labs', description: 'Dates, start for all, what learners see.' },
          organizations: { title: 'Organizations', description: 'Personal vs team, members and roles, plans.' }
        }
      }
    }
  },
  fr: {
    helpClasses: {
      overview: {
        title: 'Qu\'est-ce qu\'une classe ?',
        intro: 'La classe est l\'endroit où vous enseignez sur Labinux : vos apprenants, les labs que vous leur donnez et tout ce que vous voyez de leur travail, sur cinq pages qui partagent un même bandeau.',
        what: {
          title: 'Des apprenants, un formateur, des labs',
          p1: 'Une classe est un groupe au sein d\'une organisation d\'équipe. Elle a :',
          owner: '<strong>un propriétaire</strong>\u00a0: le formateur qui l\'a créée. Lui seul (ou un administrateur de la plateforme) peut la supprimer ou céder le rôle de propriétaire ;',
          managers: '<strong>des gestionnaires</strong>, éventuellement\u00a0: collègues ou assistants qui voient les mêmes cinq pages que le propriétaire et peuvent ajouter des apprenants, assigner des labs et superviser ;',
          members: '<strong>des membres</strong>\u00a0: les apprenants. Ce sont eux pour qui un lab est lancé, eux qui sont comptés comme « connectés », eux dont vous lisez les résultats.',
          p2: 'Les labs sont assignés à la classe entière. Chaque apprenant travaille dans son propre terminal ; vous les suivez tous depuis un seul écran.'
        },
        where: {
          title: 'Les classes vivent dans une organisation d\'équipe',
          p1: 'Votre espace personnel porte votre forfait, pas vos classes. Pour ouvrir une classe, il vous faut une organisation d\'équipe (créez-la depuis Organisations) et un forfait qui couvre l\'enseignement (Formateur, ou un forfait École / Organisme de formation). Avec un forfait qui ne le couvre pas, « Mes classes » propose la mise à niveau à la place du formulaire de création.',
          p2: '« Mes classes » montre les classes et les groupes que vous animez dans toutes vos organisations, une section par organisation.'
        },
        console: {
          title: 'La page « Mes classes »',
          p1: 'Tout ce que vous enseignez, une ligne par classe, mise à jour toutes les 30 secondes tant que la page est ouverte :',
          caption: 'La page « Mes classes » : une section par organisation, une ligne par classe, avec ses groupes, ses apprenants connectés et ses labs.',
          row1: "<strong>Qui est là</strong> : combien d'apprenants sont connectés en ce moment sur ceux de la classe, et combien n'avancent plus dans leur lab (ils bloquent peut-être, plutôt qu'ils ne sont partis).",
          row2: "<strong>Sur quoi ils travaillent</strong> : une ligne par lab, avec le nombre d'apprenants qui l'ont terminé et sa date de rendu.",
          row3: '<strong>Où aller</strong> : le nom de la classe ouvre son suivi en direct ; son menu mène aux pages Apprenants, Préparer, Bilan et Réglages. Un groupe que vous animez sans sa classe a sa propre ligne, qui porte les deux noms.',
          row4: '<strong>Recherche et archives</strong> : la recherche trouve une classe par son nom ; « Afficher les classes archivées » ajoute les classes déjà archivées.',
          p2: "Les classes où quelqu'un est connecté passent en tête : celle qui a peut-être besoin de vous reste toujours en vue.",
          button: 'Ouvrir Mes classes'
        },
        create: {
          title: 'Créer une classe',
          step1: {
            title: 'Cliquez sur « Nouvelle classe »',
            description: 'En haut à droite de « Mes classes ». Le bouton est là dès que vous pouvez ouvrir une classe dans une de vos organisations.'
          },
          step2: {
            title: 'Remplissez le formulaire',
            name: '<strong>Nom de la classe</strong> (obligatoire).',
            organization: "<strong>Organisation</strong> : le formulaire la demande seulement si vous pouvez ouvrir une classe dans plusieurs.",
            max: '<strong>Nombre de places</strong> (obligatoire) : chaque apprenant occupe une place, et chaque intervenant aussi.',
            groups: '<strong>Groupes, un nom par ligne</strong> (facultatif) : Labinux les crée dans la classe. Vous réglez les dates et la description dans les réglages de la classe.'
          },
          step3: {
            title: 'Ajoutez des apprenants et assignez un lab',
            description: 'La nouvelle classe apparaît dans la console. Elle est vide : les deux guides suivants couvrent l\'ajout des apprenants et l\'assignation des labs.'
          }
        },
        pages: {
          title: 'Les pages d\'une classe',
          p1: 'Ouvrir une classe affiche son nom, «\u00a0x/y connectés\u00a0», et ses pages\u00a0:',
          live: '<strong>En direct</strong>\u00a0: les apprenants, ceux à aider en premier, avec leur écran.',
          members: '<strong>Apprenants</strong>\u00a0: l\'effectif (ajouter, retirer, changer les rôles, régénérer des mots de passe).',
          scenarios: '<strong>Préparer</strong>\u00a0: les labs, par cours (ajouter, masquer, démarrer pour tous).',
          analytics: '<strong>Bilan</strong>\u00a0: où la classe en est de chaque lab, les notes, la feuille de participation, les commandes tapées.',
          settings: '<strong>Réglages</strong>, en haut à droite\u00a0: nom, taille, sous-groupes, archivage.',
          p2: 'Un apprenant qui ouvre la classe ne voit que la page Apprenants. Les autres sont réservées au propriétaire et aux gestionnaires.'
        },
        next: {
          members: { title: 'Ajouter des apprenants', description: 'Un par un, ou par import CSV.' },
          scenarios: { title: 'Assigner des labs', description: 'Dates, lancement pour tous, ce que voient les apprenants.' },
          organizations: { title: 'Organisations', description: 'Personnelle ou d\'équipe, membres et rôles, forfaits.' }
        }
      }
    }
  }
})
</script>
