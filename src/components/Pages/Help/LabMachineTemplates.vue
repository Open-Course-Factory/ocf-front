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

<!-- Machine templates: the machines an author prepares once, and the catalogue
     a member starts them from. -->
<template>
  <HelpArticle
    :title="t('machineTemplatesHelp.title')"
    :intro="t('machineTemplatesHelp.intro')"
    :next="[
      { route: 'labs/creation', title: t('machineTemplatesHelp.next.creation.title'), why: t('machineTemplatesHelp.next.creation.why') },
      { route: 'terminals/getting-started', title: t('machineTemplatesHelp.next.terminals.title'), why: t('machineTemplatesHelp.next.terminals.why') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('machineTemplatesHelp.catalogue.title') }}</h2>
      <p v-for="key in ['where', 'start', 'refused', 'learner']" :key="key"><HelpMarkedText :text="t(`machineTemplatesHelp.catalogue.${key}`)" /></p>
      <HelpScreenshot name="my-machines-template" :caption="t('machineTemplatesHelp.catalogue.shot')" />
    </section>

    <section class="help-section">
      <h2>{{ t('machineTemplatesHelp.create.title') }}</h2>
      <p v-for="key in ['who', 'open']" :key="key"><HelpMarkedText :text="t(`machineTemplatesHelp.create.${key}`)" /></p>
      <div v-for="(step, index) in STEPS" :key="step" class="step-card">
        <div class="step-number">{{ index + 1 }}</div>
        <div class="step-content">
          <h3>{{ t(`machineTemplatesHelp.create.${step}.name`) }}</h3>
          <p><HelpMarkedText :text="t(`machineTemplatesHelp.create.${step}.text`)" /></p>
        </div>
      </div>
      <p><HelpMarkedText :text="t('machineTemplatesHelp.create.copy')" /></p>
    </section>

    <section class="help-section">
      <h2>{{ t('machineTemplatesHelp.test.title') }}</h2>
      <p v-for="key in ['boot', 'result']" :key="key"><HelpMarkedText :text="t(`machineTemplatesHelp.test.${key}`)" /></p>
      <HelpScreenshot name="machine-template-editor" :caption="t('machineTemplatesHelp.test.shot')" />
    </section>

    <section class="help-section">
      <h2>{{ t('machineTemplatesHelp.prebuild.title') }}</h2>
      <p><HelpMarkedText :text="t('machineTemplatesHelp.prebuild.what')" /></p>
      <p>{{ t('machineTemplatesHelp.prebuild.rules') }}</p>
      <ul>
        <li v-for="key in ['same', 'secrets', 'services', 'disks']" :key="key">{{ t(`machineTemplatesHelp.prebuild.${key}`) }}</li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('machineTemplatesHelp.change.title') }}</h2>
      <p>{{ t('machineTemplatesHelp.change.intro') }}</p>
      <ul>
        <li v-for="key in ['freeze', 'copy', 'all']" :key="key"><HelpMarkedText :text="t(`machineTemplatesHelp.change.${key}`)" /></li>
      </ul>
      <p v-for="key in ['running', 'delete']" :key="key"><HelpMarkedText :text="t(`machineTemplatesHelp.change.${key}`)" /></p>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import HelpArticle from './HelpArticle.vue'
import HelpMarkedText from './HelpMarkedText'
import HelpScreenshot from './HelpScreenshot.vue'
import { useTranslations } from '../../../composables/useTranslations'

// The editor's six steps, in its order.
const STEPS = ['base', 'features', 'storage', 'network', 'setup', 'review']

const { t } = useTranslations({
  en: {
    machineTemplatesHelp: {
      title: 'Machine templates',
      intro: 'A template describes a machine: its distribution, its setup script, its disks and its network ports. You prepare it once, then use it in your labs.',
      catalogue: {
        title: 'Start a ready-made machine',
        where: 'In the Machines menu, [[My machines]] lists the ready-made machines you can start, below the blank systems. Find one by its name or its type.',
        start: 'Click the machine, then [[Start]]. It joins your running machines at the top of the page: click [[Open]] once it is ready. It uses your plan\'s resources, like any other machine.',
        refused: 'If a machine cannot start, its settings say why: for example, your plan does not allow its size.',
        learner: 'Learners only see the public machines. The setup script of an organization\'s machine could hold the answers to a lab.',
        shot: 'My machines: a ready-made machine is chosen, and its settings give its system and its size.'
      },
      create: {
        title: 'Create a template',
        who: 'You need the [[Teacher]] role or above in the organization, and a plan that includes machine templates.',
        open: 'In the Machines menu, open [[Machine Templates]], then click [[New template]]. The editor takes you through six steps.',
        base: {
          name: 'Base',
          text: 'Choose a container or a virtual machine, then the distribution. A container starts faster. Choose a virtual machine when the lab needs its own kernel. Give the template a name, a title and a category.'
        },
        features: {
          name: 'Features',
          text: 'Tick what the machine needs during a session. You do not choose the size: Labinux takes the smallest one that the distribution and these features allow.'
        },
        storage: {
          name: 'Storage',
          text: 'Add up to 4 extra disks, from 1 to 64 GB each. They are empty at the start of each session. A disk without a filesystem ([[Block device]]) needs a virtual machine.'
        },
        network: {
          name: 'Network',
          text: 'List the machine\'s network ports. With no port in the list, it gets one, eth0. Each port takes one cable: a router between two networks needs two ports.'
        },
        setup: {
          name: 'Setup and test',
          text: 'Write the setup script. It runs as root when the machine starts, before the first step of the lab. You can also set the hostname and the shell prompt.'
        },
        review: {
          name: 'Summary',
          text: 'Say whether the machine can also run in the learner\'s browser, turn on [[Prebuild]] if you need it, check the summary, then click [[Save]].'
        },
        copy: 'To start from a public template, open it and click [[Copy and edit]]. The copy belongs to your organization.'
      },
      test: {
        title: 'Test the machine',
        boot: '[[Test boot]] saves your changes, then starts the machine beside the editor, on your own plan.',
        result: 'The editor tells you whether the setup script succeeded. If it failed, read what it printed, fix the script and test again. Click [[Stop]] when you are done.',
        shot: 'The "Setup and test" step: the script on the left, the test machine on the right.'
      },
      prebuild: {
        title: 'Make a machine start faster',
        what: 'A setup script that installs software can take several minutes. With [[Prebuild]], each server builds the machine ahead of time, and sessions start from the result.',
        rules: 'The script then runs once for everyone, so check these points:',
        same: 'It gives the same machine each time, whoever the learner is.',
        secrets: 'It creates no SSH key, password or machine identifier: every learner would get the same one. Put those in the background script of a lab step.',
        services: 'The services it starts are also enabled at boot. A build keeps the disk, not the running programs.',
        disks: 'The template has no extra disk: Labinux refuses to prebuild one that does.'
      },
      change: {
        title: 'Change a template that labs use',
        intro: 'When you save a template that labs use, the editor lists those labs and asks what to do:',
        freeze: '[[Freeze the current version for these labs]]: these labs keep the machine they have, and new labs get your changes. This choice is selected by default.',
        copy: '[[Save as a new template]]: your changes go into a copy, and nothing changes for these labs.',
        all: '[[Change it for every lab]]: the next sessions of all these labs get your changes. Only a manager or an owner of the organization can choose this.',
        running: 'Sessions that are already running keep their machine in all three cases.',
        delete: 'You can only delete a template that no lab uses. The [[Unused]] tab lists them.'
      },
      next: {
        creation: {
          title: 'Creating labs',
          why: 'the lab editor, its steps and their scripts.'
        },
        terminals: {
          title: 'Getting started with terminals',
          why: 'use the machine once it has started.'
        }
      }
    }
  },
  fr: {
    machineTemplatesHelp: {
      title: 'Les templates de machines',
      intro: 'Un template décrit une machine\u00a0: sa distribution, son script de préparation, ses disques et ses ports réseau. Vous le préparez une fois, puis vous l\'utilisez dans vos labs.',
      catalogue: {
        title: 'Démarrer une machine prête à l\'emploi',
        where: 'Dans le menu Machines, la page [[Mes machines]] présente les machines prêtes à l\'emploi que vous pouvez démarrer, sous les systèmes vierges. Cherchez-les par nom ou par type.',
        start: 'Cliquez sur la machine, puis sur [[Démarrer]]. Elle rejoint vos machines en cours, en haut de la page\u00a0: cliquez sur [[Ouvrir]] quand elle est prête. Elle utilise les ressources de votre abonnement, comme les autres machines.',
        refused: 'Si une machine ne peut pas démarrer, ses réglages vous disent pourquoi\u00a0: par exemple, votre abonnement ne permet pas sa taille.',
        learner: 'Les apprenants voient seulement les machines publiques. Le script de préparation d\'une machine de l\'organisation pourrait contenir les réponses d\'un lab.',
        shot: 'Mes machines\u00a0: une machine prête à l\'emploi est choisie, et ses réglages donnent son système et sa taille.'
      },
      create: {
        title: 'Créer un template',
        who: 'Vous devez avoir au moins le rôle [[Formateur]] dans l\'organisation, et un abonnement qui inclut les templates de machines.',
        open: 'Dans le menu Machines, ouvrez [[Templates de machines]], puis cliquez sur [[Nouveau template]]. L\'éditeur vous guide en six étapes.',
        base: {
          name: 'Base',
          text: 'Choisissez un conteneur ou une machine virtuelle, puis la distribution. Un conteneur démarre plus vite. Prenez une machine virtuelle quand le lab a besoin de son propre noyau. Donnez au template un nom, un titre et une catégorie.'
        },
        features: {
          name: 'Fonctionnalités',
          text: 'Cochez ce dont la machine a besoin pendant une session. Vous ne choisissez pas la taille\u00a0: Labinux prend la plus petite que permettent la distribution et ces fonctionnalités.'
        },
        storage: {
          name: 'Stockage',
          text: 'Ajoutez jusqu\'à 4 disques supplémentaires, de 1 à 64 Go chacun. Ils sont vides au début de chaque session. Un disque sans système de fichiers ([[Périphérique bloc]]) demande une machine virtuelle.'
        },
        network: {
          name: 'Réseau',
          text: 'Indiquez les ports réseau de la machine. Si vous n\'en ajoutez aucun, elle en reçoit un, eth0. Un port reçoit un seul câble\u00a0: un routeur entre deux réseaux a donc besoin de deux ports.'
        },
        setup: {
          name: 'Préparation et test',
          text: 'Écrivez le script de préparation. Il s\'exécute en root au démarrage de la machine, avant la première étape du lab. Vous pouvez aussi choisir le nom d\'hôte et l\'invite du shell.'
        },
        review: {
          name: 'Récapitulatif',
          text: 'Indiquez si la machine peut aussi tourner dans le navigateur de l\'apprenant, activez le [[Prebuild]] si vous en avez besoin, vérifiez le récapitulatif, puis cliquez sur [[Enregistrer]].'
        },
        copy: 'Pour partir d\'un template public, ouvrez-le et cliquez sur [[Copier et modifier]]. La copie appartient à votre organisation.'
      },
      test: {
        title: 'Tester la machine',
        boot: '[[Tester le démarrage]] enregistre vos modifications, puis démarre la machine à côté de l\'éditeur, avec votre propre abonnement.',
        result: 'L\'éditeur vous dit si le script de préparation a réussi. S\'il a échoué, lisez ce qu\'il a affiché, corrigez-le et testez de nouveau. Cliquez sur [[Arrêter]] quand vous avez terminé.',
        shot: 'L\'étape "Préparation et test"\u00a0: le script à gauche, la machine de test à droite.'
      },
      prebuild: {
        title: 'Faire démarrer une machine plus vite',
        what: 'Un script de préparation qui installe des logiciels peut prendre plusieurs minutes. Avec le [[Prebuild]], chaque serveur construit la machine à l\'avance, et les sessions partent de cette machine déjà prête.',
        rules: 'Le script s\'exécute alors une seule fois pour tout le monde. Vérifiez donc ces points\u00a0:',
        same: 'Le script donne la même machine à chaque fois, quel que soit l\'apprenant.',
        secrets: 'Il ne crée ni clé SSH, ni mot de passe, ni identifiant de machine\u00a0: tous les apprenants auraient le même. Créez-les dans le script d\'arrière-plan d\'une étape du lab.',
        services: 'Les services qu\'il lance sont aussi activés au démarrage. La machine construite garde le disque, pas les programmes en cours.',
        disks: 'Le template n\'a pas de disque supplémentaire\u00a0: sinon, Labinux refuse le Prebuild.'
      },
      change: {
        title: 'Modifier un template utilisé par des labs',
        intro: 'Quand vous enregistrez un template utilisé par des labs, l\'éditeur affiche la liste de ces labs et vous demande quoi faire\u00a0:',
        freeze: '[[Figer la version actuelle pour ces labs]]\u00a0: ces labs gardent leur machine actuelle, et les nouveaux labs reçoivent vos modifications. Ce choix est coché par défaut.',
        copy: '[[Enregistrer comme nouveau template]]\u00a0: vos modifications vont dans une copie, et rien ne change pour ces labs.',
        all: '[[Modifier pour tous les labs]]\u00a0: les prochaines sessions de tous ces labs reçoivent vos modifications. Seul un responsable ou un propriétaire de l\'organisation peut faire ce choix.',
        running: 'Dans les trois cas, les sessions déjà lancées gardent leur machine.',
        delete: 'Vous pouvez supprimer un template seulement si aucun lab ne l\'utilise. L\'onglet [[Non utilisés]] en donne la liste.'
      },
      next: {
        creation: {
          title: 'Création de labs',
          why: 'l\'éditeur de labs, ses étapes et leurs scripts.'
        },
        terminals: {
          title: 'Premiers pas avec les terminaux',
          why: 'utiliser la machine une fois démarrée.'
        }
      }
    }
  }
})
</script>
