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
    :title="t('helpClasses.settings.title')"
    :intro="t('helpClasses.settings.intro')"
    :next="[
      { route: 'classes/members', title: t('helpClasses.settings.next.members.title'), why: t('helpClasses.settings.next.members.description') },
      { route: 'organizations/overview', title: t('helpClasses.settings.next.organizations.title'), why: t('helpClasses.settings.next.organizations.description') },
      { route: 'groups/management', title: t('helpClasses.settings.next.groups.title'), why: t('helpClasses.settings.next.groups.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('helpClasses.settings.page.title') }}</h2>
      <p>{{ t('helpClasses.settings.page.p1') }}</p>
      <HelpScreenshot name="class-settings" :caption="t('helpClasses.settings.page.caption')" />
      <ul>
        <li v-html="t('helpClasses.settings.page.identity')"></li>
        <li v-html="t('helpClasses.settings.page.dates')"></li>
        <li v-html="t('helpClasses.settings.page.groups')"></li>
        <li>{{ t('helpClasses.settings.page.facts') }}</li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.settings.group.title') }}</h2>
      <p>{{ t('helpClasses.settings.group.p1') }}</p>
      <p>{{ t('helpClasses.settings.group.p2') }}</p>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.settings.archive.title') }}</h2>
      <p>{{ t('helpClasses.settings.archive.p1') }}</p>
      <div class="step-card">
        <div class="step-number">1</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.settings.archive.step1.title') }}</h4>
          <p>{{ t('helpClasses.settings.archive.step1.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">2</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.settings.archive.step2.title') }}</h4>
          <p>{{ t('helpClasses.settings.archive.step2.description') }}</p>
          <ul>
            <li v-html="t('helpClasses.settings.archive.step2.continuing')"></li>
            <li v-html="t('helpClasses.settings.archive.step2.left')"></li>
            <li v-html="t('helpClasses.settings.archive.step2.locked')"></li>
          </ul>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">3</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.settings.archive.step3.title') }}</h4>
          <p>{{ t('helpClasses.settings.archive.step3.description') }}</p>
        </div>
      </div>
      <h3>{{ t('helpClasses.settings.archive.effects.title') }}</h3>
      <ul>
        <li>{{ t('helpClasses.settings.archive.effects.class') }}</li>
        <li>{{ t('helpClasses.settings.archive.effects.console') }}</li>
        <li>{{ t('helpClasses.settings.archive.effects.groups') }}</li>
        <li>{{ t('helpClasses.settings.archive.effects.continuing') }}</li>
        <li>{{ t('helpClasses.settings.archive.effects.left') }}</li>
        <li>{{ t('helpClasses.settings.archive.effects.restore') }}</li>
      </ul>
      <div class="help-section info">
        <p>{{ t('helpClasses.settings.archive.autoExpire') }}</p>
      </div>
    </section>

    <section class="help-section warning">
      <h2>{{ t('helpClasses.settings.delete.title') }}</h2>
      <div class="warning-content">
        <p>{{ t('helpClasses.settings.delete.p1') }}</p>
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
      settings: {
        title: 'Settings and archiving',
        intro: 'The Settings page of a class holds what describes it, in sections you save one by one, and the two ways of ending it: archiving at the end of the year, which keeps everything readable, and deleting, for a class created by mistake.',
        page: {
          title: 'The Settings page',
          p1: 'For the intervenants of the class and the managers of the organisation. Each section has its own "Save" button:',
          caption: 'The Settings page: the class, its dates, its groups, the archive and the deletion, each in its own section.',
          identity: '<strong>The class</strong>: the name, the description and the number of places. Each learner takes a place, and each intervenant too: adding someone beyond the places fails.',
          dates: '<strong>Dates</strong>: the course days, which the Classes page and the participation report read, and the day Labinux archives the class by itself.',
          groups: '<strong>Groups</strong>: the groups of the class. You add, rename or delete a group from the organisation\'s Classes page.',
          facts: 'The page also says who created the class and which organisation it belongs to. A class never changes organisation.'
        },
        group: {
          title: 'The settings of a group',
          p1: 'A group follows the dates, the places and the archive of its class. Its settings hold its name, its description, its learners and its deletion.',
          p2: '"Choose learners" offers the learners of the class: a learner can be in several groups of the class.'
        },
        archive: {
          title: 'Archiving a class',
          p1: 'At the end of the year, archive rather than delete: the class closes but its roster and results stay readable. The owner and the managers can archive.',
          step1: {
            title: 'Click "Archive the class"',
            description: 'In the archive section of the Settings page. A window lists every member of the class.'
          },
          step2: {
            title: 'Say who leaves the organization with the class',
            description: 'For each member, choose between:',
            continuing: '<strong>Continuing</strong> (the default) — the learner stays a member of the organization, ready to be put in next year\'s class.',
            left: '<strong>Leaves</strong> — the learner is offboarded from the organization: they lose access today and their account is erased after the organization\'s retention delay (set by the organization owner in its settings; the platform default applies otherwise). The dialog states the delay.',
            locked: 'A learner who is also in another open class of the organization cannot leave from here — the dialog says why. "All leave" and "Keep all" set everyone at once.'
          },
          step3: {
            title: 'Confirm',
            description: 'The dialog says how many members will be offboarded, then "Archive the class". If the class is archived but the offboarding fails for someone, the message names the reason.'
          },
          effects: {
            title: 'What archiving changes',
            class: 'The class takes no new member, no new assignment and no new session. Existing results stay readable on the Results page.',
            console: 'In "My classes" it no longer shows, unless you tick "Show the archived classes".',
            groups: 'Labinux archives its groups with it.',
            continuing: 'Learners marked as continuing keep their account and their organization membership; they simply no longer have this class.',
            left: 'Learners marked as left cannot log in any more. Their account is erased at the end of the retention delay. Adding them again by email (CSV import or "Add member") before that reinstates them.',
            restore: '"Restore the class", in the same section, reopens it with its groups. Restoring does not reinstate offboarded learners — the organization\'s Members tab does.'
          },
          autoExpire: 'Archiving from the Settings page is the only action that offboards learners. Removing a learner from the class, or letting Labinux archive it on its date, never touches their account or their organization membership.'
        },
        delete: {
          title: 'Deleting a class',
          p1: '"Delete the class" is for a class created by mistake. Labinux removes all its members and deletes the class for good. They keep their account. Labinux does not delete a class that still has groups: delete its groups first. Only the person who created the class and the organisation\'s managers can delete it. For a class that was actually taught, archive it.'
        },
        next: {
          members: { title: 'Adding learners', description: 'Filling next year\'s class.' },
          organizations: { title: 'Organizations', description: 'Members, retention delay, offboarded members.' },
          groups: { title: 'Classes and groups', description: 'The organization\'s classes and their groups.' }
        }
      }
    }
  },
  fr: {
    helpClasses: {
      settings: {
        title: 'Réglages et archivage',
        intro: "La page Réglages d'une classe porte ce qui la décrit, en sections que vous enregistrez une par une, et les deux façons d'y mettre fin : l'archivage en fin d'année, qui garde tout consultable, et la suppression, pour une classe créée par erreur.",
        page: {
          title: 'La page Réglages',
          p1: "Pour les intervenants de la classe et les responsables de l'organisation. Chaque section a son propre bouton « Enregistrer » :",
          caption: 'La page Réglages : la classe, ses dates, ses groupes, l\'archivage et la suppression, chacun dans sa section.',
          identity: "<strong>La classe</strong> : le nom, la description et le nombre de places. Chaque apprenant occupe une place, et chaque intervenant aussi : ajouter quelqu'un au-delà échoue.",
          dates: '<strong>Dates</strong> : les jours de formation, que la page Classes et le rapport de présence lisent, et la date où Labinux archive la classe tout seul.',
          groups: "<strong>Groupes</strong> : les groupes de la classe. Vous ajoutez, renommez ou supprimez un groupe depuis la page Classes de l'organisation.",
          facts: "La page dit aussi qui a créé la classe et à quelle organisation elle appartient. Une classe ne change jamais d'organisation."
        },
        group: {
          title: "Les réglages d'un groupe",
          p1: 'Un groupe suit les dates, les places et l\'archivage de sa classe. Ses réglages portent son nom, sa description, ses apprenants et sa suppression.',
          p2: '« Choisir les apprenants » vous propose les apprenants de la classe : un apprenant peut être dans plusieurs groupes de la classe.'
        },
        archive: {
          title: 'Archiver une classe',
          p1: 'En fin d\'année, archivez plutôt que supprimer : la classe se ferme mais son effectif et ses résultats restent consultables. Le propriétaire et les gestionnaires peuvent archiver.',
          step1: {
            title: 'Cliquez sur « Archiver la classe »',
            description: "Dans la section d'archivage de la page Réglages. Une fenêtre liste chaque membre de la classe."
          },
          step2: {
            title: 'Dites qui quitte l\'organisation avec la classe',
            description: 'Pour chaque membre, choisissez entre :',
            continuing: '<strong>Continue</strong> (par défaut) — l\'apprenant reste membre de l\'organisation, prêt à rejoindre la classe de l\'an prochain.',
            left: '<strong>Part</strong> — l\'apprenant est désinscrit de l\'organisation : il perd l\'accès aujourd\'hui et son compte est effacé après le délai de conservation de l\'organisation (fixé par le propriétaire de l\'organisation dans ses paramètres ; à défaut, le délai par défaut de la plateforme). La boîte de dialogue indique le délai.',
            locked: 'Un apprenant qui est aussi dans une autre classe ouverte de l\'organisation ne peut pas partir d\'ici — la boîte de dialogue dit pourquoi. « Tous partent » et « Tous continuent » règlent tout le monde d\'un coup.'
          },
          step3: {
            title: 'Confirmez',
            description: 'La boîte de dialogue indique combien de membres seront désinscrits, puis « Archiver la classe ». Si la classe est archivée mais que la désinscription échoue pour quelqu\'un, le message en donne la raison.'
          },
          effects: {
            title: 'Ce que l\'archivage change',
            class: 'La classe n\'accepte plus de nouveau membre, de nouvelle assignation ni de nouvelle session. Les résultats existants restent lisibles sur la page Bilan.',
            console: 'Dans « Mes classes », elle n\'apparaît plus, sauf si vous cochez « Afficher les classes archivées ».',
            groups: 'Labinux archive ses groupes avec elle.',
            continuing: 'Les apprenants marqués « Continue » gardent leur compte et leur appartenance à l\'organisation ; ils n\'ont simplement plus cette classe.',
            left: 'Les apprenants marqués « Part » ne peuvent plus se connecter. Leur compte est effacé à la fin du délai de conservation. Les ajouter de nouveau par e-mail (import CSV ou « Ajouter un membre ») avant cette date les réintègre.',
            restore: '« Restaurer la classe », dans la même section, la rouvre avec ses groupes. Restaurer ne réintègre pas les apprenants désinscrits — c\'est l\'onglet Membres de l\'organisation qui le fait.'
          },
          autoExpire: 'L\'archivage depuis la page Réglages est la seule action qui désinscrit des apprenants. Retirer un apprenant de la classe, ou laisser Labinux l\'archiver à sa date, ne touche jamais à son compte ni à son appartenance à l\'organisation.'
        },
        delete: {
          title: 'Supprimer une classe',
          p1: "« Supprimer la classe » sert à une classe créée par erreur. Labinux retire tous ses membres et supprime la classe pour de bon. Ils gardent leur compte. Labinux ne supprime pas une classe qui a encore des groupes : supprimez d'abord ses groupes. Seuls la personne qui a créé la classe et les responsables de l'organisation peuvent la supprimer. Pour une classe qui a réellement servi, archivez-la."
        },
        next: {
          members: { title: 'Ajouter des apprenants', description: 'Remplir la classe de l\'an prochain.' },
          organizations: { title: 'Organisations', description: 'Membres, délai de conservation, membres désinscrits.' },
          groups: { title: 'Classes et groupes', description: 'Les classes de l\'organisation et leurs groupes.' }
        }
      }
    }
  }
})
</script>
