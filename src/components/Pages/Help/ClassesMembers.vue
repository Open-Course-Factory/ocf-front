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
    :title="t('helpClasses.members.title')"
    :intro="t('helpClasses.members.intro')"
    :next="[
      { route: 'classes/labs', title: t('helpClasses.members.next.scenarios.title'), why: t('helpClasses.members.next.scenarios.description') },
      { route: 'organizations/bulk-import', title: t('helpClasses.members.next.import.title'), why: t('helpClasses.members.next.import.description') },
      { route: 'classes/settings', title: t('helpClasses.members.next.settings.title'), why: t('helpClasses.members.next.settings.description') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('helpClasses.members.page.title') }}</h2>
      <p>{{ t('helpClasses.members.page.p1') }}</p>
      <HelpScreenshot name="class-members" :caption="t('helpClasses.members.page.caption')" />
      <ul>
        <li v-html="t('helpClasses.members.page.card')"></li>
        <li v-html="t('helpClasses.members.page.role')"></li>
        <li v-html="t('helpClasses.members.page.remove')"></li>
        <li v-html="t('helpClasses.members.page.launch')"></li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.members.one.title') }}</h2>
      <p>{{ t('helpClasses.members.one.p1') }}</p>
      <div class="step-card">
        <div class="step-number">1</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.members.one.step1.title') }}</h4>
          <p>{{ t('helpClasses.members.one.step1.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">2</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.members.one.step2.title') }}</h4>
          <p>{{ t('helpClasses.members.one.step2.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">3</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.members.one.step3.title') }}</h4>
          <p>{{ t('helpClasses.members.one.step3.description') }}</p>
        </div>
      </div>
      <div class="help-section warning">
        <div class="warning-content">
          <p>{{ t('helpClasses.members.one.limits') }}</p>
        </div>
      </div>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.members.csv.title') }}</h2>
      <p>{{ t('helpClasses.members.csv.p1') }}</p>
      <HelpScreenshot name="organization-import" :caption="t('helpClasses.members.csv.caption')" />
      <div class="step-card">
        <div class="step-number">1</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.members.csv.step1.title') }}</h4>
          <p v-html="t('helpClasses.members.csv.step1.description')"></p>
          <div class="code-example"><code>email,name<br>marie.dupont@univ-labinux.example,DUPONT Marie<br>jean.martin@univ-labinux.example,MARTIN Jean</code></div>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">2</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.members.csv.step2.title') }}</h4>
          <ul>
            <li v-html="t('helpClasses.members.csv.step2.target')"></li>
            <li v-html="t('helpClasses.members.csv.step2.verified')"></li>
          </ul>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">3</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.members.csv.step3.title') }}</h4>
          <p>{{ t('helpClasses.members.csv.step3.description') }}</p>
        </div>
      </div>
      <div class="step-card">
        <div class="step-number">4</div>
        <div class="step-content">
          <h4>{{ t('helpClasses.members.csv.step4.title') }}</h4>
          <p>{{ t('helpClasses.members.csv.step4.description') }}</p>
        </div>
      </div>
      <p>
        <router-link :to="`${helpRoot}/organizations/bulk-import`" class="btn btn-outline">
          <FileSpreadsheet :size="16" aria-hidden="true" />
          {{ t('helpClasses.members.csv.button') }}
        </router-link>
      </p>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.members.passwords.title') }}</h2>
      <p>{{ t('helpClasses.members.passwords.p1') }}</p>
      <ol>
        <li>{{ t('helpClasses.members.passwords.s1') }}</li>
        <li>{{ t('helpClasses.members.passwords.s2') }}</li>
        <li>{{ t('helpClasses.members.passwords.s3') }}</li>
      </ol>
    </section>

    <section class="help-section">
      <h2>{{ t('helpClasses.members.roles.title') }}</h2>
      <ul>
        <li v-html="t('helpClasses.members.roles.member')"></li>
        <li v-html="t('helpClasses.members.roles.manager')"></li>
        <li v-html="t('helpClasses.members.roles.owner')"></li>
      </ul>
      <p>{{ t('helpClasses.members.roles.subgroups') }}</p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import { useTranslations } from '../../../composables/useTranslations'
import HelpScreenshot from './HelpScreenshot.vue'
import { FileSpreadsheet } from 'lucide-vue-next'
import HelpArticle from './HelpArticle.vue'
import { useHelpAudience } from '../../../composables/useHelpAudience'

const { helpRoot } = useHelpAudience()

const { t } = useTranslations({
  en: {
    helpClasses: {
      members: {
        title: 'Adding learners',
        intro: 'Two ways to fill a class: add people who already have a Labinux account one by one from the Learners page, or create the accounts and the class in one go with a CSV import at organization level.',
        page: {
          title: 'The Learners page',
          p1: 'The roster of the class, owner first, then every member with their role. Only the owner and the managers see the action buttons.',
          caption: 'The Learners page of a class: the owner first, then each learner with a role selector and a remove button.',
          card: '<strong>Each card</strong> shows the name, email, role badge, the group the member comes from ("Main group" or a sub-group) and the date they joined.',
          role: '<strong>The role selector</strong> changes a member to manager (or back). Only the owner can hand over the owner role.',
          remove: '<strong>Remove</strong> takes the learner out of the class. Their account and their organization membership are untouched.',
          launch: '<strong>"Start a lab for the class"</strong> is a shortcut to the Prepare page, where an assigned lab can be started for everyone at once.'
        },
        one: {
          title: 'Adding a learner one by one',
          p1: 'For someone who already has a Labinux account.',
          step1: {
            title: 'Click "Add member"',
            description: 'Top right of the Learners page.'
          },
          step2: {
            title: 'Find the person',
            description: 'Type at least two characters of their name or email and pick them in the list. Someone who does not appear has no account yet: create it through the CSV import below.'
          },
          step3: {
            title: 'Choose the role and confirm',
            description: '"Member" for a learner, "Manager" for a colleague who will co-teach the class.'
          },
          limits: 'A class at its maximum members refuses the addition ("Group is at maximum capacity" — raise the limit in Settings). An archived class refuses new members too: restore it first.'
        },
        csv: {
          title: 'Importing a whole class by CSV',
          p1: 'The import starts from the organization: in its space, the Members page offers "Import a file". Only managers and the owner see this button. The class\'s Learners page also offers it, with its class already chosen. One file is enough: one line per learner.',
          caption: 'The "Import a file" window: the file chosen, the class, and what the import will do.',
          step1: {
            title: 'Prepare the file',
            description: 'The <code>email</code> and <code>name</code> columns are enough; <code>first_name</code>, <code>last_name</code> and <code>password</code> are optional. Labinux splits a single name column into first and last name, and picks the missing passwords. "Download an example" gives you a template. Labinux recognises the comma, the semicolon and the tab.'
          },
          step2: {
            title: 'Choose the class',
            target: '<strong>Add them to the class</strong>: Labinux adds every person of the file to the class chosen. These people also become members of the organization.',
            verified: '<strong>Treat the addresses of the file as confirmed</strong>: the box is ticked by default, and the organization vouches for the addresses. Untick it to have each person confirm theirs first.'
          },
          step3: {
            title: 'Labinux checks the file before importing',
            description: 'Labinux says how many lines the file holds and how many accounts it will create. If a line is wrong, Labinux names it and imports nothing: fix the file, then choose it again.'
          },
          step4: {
            title: 'Download the passwords',
            description: 'Labinux offers the passwords of the new accounts once, at the end of the import. Download them before closing the window. Later, you can regenerate passwords from the Learners page (below).'
          },
          button: 'The "Importing members" guide'
        },
        passwords: {
          title: 'Regenerating passwords',
          p1: 'For learners who lost theirs, or when you did not keep the credentials file:',
          s1: 'On the Learners page, tick the learners concerned ("Select all" ticks everyone but the owner).',
          s2: 'Click "Regenerate passwords (n)" and confirm — their current passwords stop working immediately.',
          s3: 'The new credentials are shown once; download the CSV or copy them before closing.'
        },
        roles: {
          title: 'Roles in a class',
          member: '<strong>Member</strong> — a learner. Sees the Learners page of the class, receives the sessions started for the class, appears in the live view and the results.',
          manager: '<strong>Manager</strong> — a co-trainer. Sees all five pages, adds and removes learners, assigns and starts labs, supervises terminals. Not counted as a learner.',
          owner: '<strong>Owner</strong> — the creator. Everything a manager can do, plus deleting the class and handing over the owner role.',
          subgroups: 'Members of a sub-group are listed in the parent class too, with the sub-group\'s name as a badge.'
        },
        next: {
          scenarios: { title: 'Assigning labs', description: 'Give the class something to do.' },
          import: { title: 'Importing members', description: 'The file, the check and the passwords in detail.' },
          settings: { title: 'Settings and archiving', description: 'Size limit, sub-groups, closing the class.' }
        }
      }
    }
  },
  fr: {
    helpClasses: {
      members: {
        title: 'Ajouter des apprenants',
        intro: 'Deux façons de remplir une classe : ajouter un par un, depuis la page Apprenants, des personnes qui ont déjà un compte Labinux, ou créer les comptes et la classe d\'un coup par un import CSV au niveau de l\'organisation.',
        page: {
          title: 'La page Apprenants',
          p1: 'L\'effectif de la classe : le propriétaire d\'abord, puis chaque membre avec son rôle. Seuls le propriétaire et les gestionnaires voient les boutons d\'action.',
          caption: 'La page Apprenants d\'une classe : le propriétaire d\'abord, puis chaque apprenant avec un sélecteur de rôle et un bouton de retrait.',
          card: '<strong>Chaque carte</strong> montre le nom, l\'e-mail, le badge de rôle, le groupe d\'origine (« Groupe principal » ou un sous-groupe) et la date d\'arrivée.',
          role: '<strong>Le sélecteur de rôle</strong> passe un membre gestionnaire (ou l\'inverse). Seul le propriétaire peut céder le rôle de propriétaire.',
          remove: '<strong>Retirer</strong> sort l\'apprenant de la classe. Son compte et son appartenance à l\'organisation ne changent pas.',
          launch: '<strong>« Lancer un lab pour la classe »</strong> est un raccourci vers la page Préparer, d\'où un lab assigné se lance pour tout le monde en une fois.'
        },
        one: {
          title: 'Ajouter un apprenant un par un',
          p1: 'Pour une personne qui a déjà un compte Labinux.',
          step1: {
            title: 'Cliquez sur « Ajouter un membre »',
            description: 'En haut à droite de la page Apprenants.'
          },
          step2: {
            title: 'Trouvez la personne',
            description: 'Tapez au moins deux caractères de son nom ou de son e-mail et choisissez-la dans la liste. Quelqu\'un qui n\'apparaît pas n\'a pas encore de compte : créez-le par l\'import CSV ci-dessous.'
          },
          step3: {
            title: 'Choisissez le rôle et validez',
            description: '« Membre » pour un apprenant, « Gestionnaire » pour un collègue qui co-animera la classe.'
          },
          limits: 'Une classe qui a atteint ses membres maximum refuse l\'ajout (« Le groupe a atteint sa capacité maximale » — relevez la limite dans les Réglages). Une classe archivée refuse aussi les nouveaux membres : restaurez-la d\'abord.'
        },
        csv: {
          title: 'Importer une classe entière par CSV',
          p1: 'L\'import part de l\'organisation : dans son espace, la page Membres propose « Importer un fichier ». Seuls les responsables et le propriétaire voient ce bouton. La page Apprenants de la classe propose aussi ce bouton, avec sa classe déjà choisie. Un seul fichier suffit : une ligne par apprenant.',
          caption: 'La fenêtre « Importer un fichier » : le fichier choisi, la classe, et ce que l\'import va faire.',
          step1: {
            title: 'Préparez le fichier',
            description: 'Les colonnes <code>email</code> et <code>name</code> suffisent ; <code>first_name</code>, <code>last_name</code> et <code>password</code> sont facultatives. Labinux découpe une colonne de nom unique en prénom et nom, et choisit les mots de passe qui manquent. « Télécharger un exemple » vous donne un modèle. Labinux reconnaît la virgule, le point-virgule et la tabulation.'
          },
          step2: {
            title: 'Choisissez la classe',
            target: '<strong>Les ajouter à la classe</strong> : Labinux ajoute chaque personne du fichier à la classe choisie. Ces personnes deviennent aussi membres de l\'organisation.',
            verified: '<strong>Considérer les adresses du fichier comme confirmées</strong> : la case est cochée par défaut, et l\'organisation se porte garante des adresses. Décochez-la pour que chacun confirme d\'abord la sienne.'
          },
          step3: {
            title: 'Labinux vérifie le fichier avant d\'importer',
            description: 'Labinux dit combien de lignes le fichier contient et combien de comptes il va créer. Si une ligne est fausse, Labinux la nomme et n\'importe rien : corrigez le fichier, puis choisissez-le à nouveau.'
          },
          step4: {
            title: 'Téléchargez les mots de passe',
            description: 'Labinux propose les mots de passe des nouveaux comptes une seule fois, à la fin de l\'import. Téléchargez-les avant de fermer la fenêtre. Plus tard, vous pouvez régénérer des mots de passe depuis la page Apprenants (ci-dessous).'
          },
          button: 'Le guide « Importer des membres »'
        },
        passwords: {
          title: 'Régénérer des mots de passe',
          p1: 'Pour les apprenants qui ont perdu le leur, ou si vous n\'avez pas gardé le fichier d\'identifiants :',
          s1: 'Sur la page Apprenants, cochez les apprenants concernés (« Tout sélectionner » coche tout le monde sauf le propriétaire).',
          s2: 'Cliquez sur « Régénérer les mots de passe (n) » et confirmez — leurs mots de passe actuels cessent de fonctionner immédiatement.',
          s3: 'Les nouveaux identifiants s\'affichent une seule fois ; téléchargez le CSV ou copiez-les avant de fermer.'
        },
        roles: {
          title: 'Les rôles dans une classe',
          member: '<strong>Membre</strong> — un apprenant. Voit la page Apprenants de la classe, reçoit les sessions lancées pour la classe, apparaît dans le direct et les résultats.',
          manager: '<strong>Gestionnaire</strong> — un co-formateur. Voit les cinq pages, ajoute et retire des apprenants, assigne et lance des labs, supervise les terminaux. N\'est pas compté comme apprenant.',
          owner: '<strong>Propriétaire</strong> — le créateur. Tout ce que peut un gestionnaire, plus la suppression de la classe et la cession du rôle de propriétaire.',
          subgroups: 'Les membres d\'un sous-groupe apparaissent aussi dans la classe parente, avec le nom du sous-groupe en badge.'
        },
        next: {
          scenarios: { title: 'Assigner des labs', description: 'Donnez du travail à la classe.' },
          import: { title: 'Importer des membres', description: 'Le fichier, la vérification et les mots de passe en détail.' },
          settings: { title: 'Réglages et archivage', description: 'Limite de taille, sous-groupes, clôture de la classe.' }
        }
      }
    }
  }
})
</script>
