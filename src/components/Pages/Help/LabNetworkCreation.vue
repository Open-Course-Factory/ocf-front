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

<!-- Building a lab with several machines: its equipment, its cables, and the
     machine each step runs on. -->
<template>
  <HelpArticle
    :title="t('labNetworkCreationHelp.title')"
    :intro="t('labNetworkCreationHelp.intro')"
    :next="[
      { route: 'labs/machine-templates', title: t('labNetworkCreationHelp.next.templates.title'), why: t('labNetworkCreationHelp.next.templates.why') },
      { route: 'labs/several-machines', title: t('labNetworkCreationHelp.next.run.title'), why: t('labNetworkCreationHelp.next.run.why') },
      { route: 'labs/creation', title: t('labNetworkCreationHelp.next.creation.title'), why: t('labNetworkCreationHelp.next.creation.why') }
    ]"
  >
    <section class="help-section">
      <h2>{{ t('labNetworkCreationHelp.words.title') }}</h2>
      <ul>
        <li v-for="key in ['port', 'switch', 'address']" :key="key">{{ t(`labNetworkCreationHelp.words.${key}`) }}</li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('labNetworkCreationHelp.build.title') }}</h2>
      <p>{{ t('labNetworkCreationHelp.build.layout') }}</p>
      <HelpScreenshot name="lab-network-editor" :caption="t('labNetworkCreationHelp.build.shot')" />
      <div v-for="(step, index) in STEPS" :key="step" class="step-card">
        <div class="step-number">{{ index + 1 }}</div>
        <div class="step-content">
          <h3>{{ t(`labNetworkCreationHelp.build.${step}.name`) }}</h3>
          <p><HelpMarkedText :text="t(`labNetworkCreationHelp.build.${step}.text`)" /></p>
        </div>
      </div>
      <p><HelpMarkedText :text="t('labNetworkCreationHelp.build.saved')" /></p>
    </section>

    <section class="help-section">
      <h2>{{ t('labNetworkCreationHelp.steps.title') }}</h2>
      <p v-for="key in ['main', 'other', 'script']" :key="key"><HelpMarkedText :text="t(`labNetworkCreationHelp.steps.${key}`)" /></p>
    </section>

    <section class="help-section">
      <h2>{{ t('labNetworkCreationHelp.vlan.title') }}</h2>
      <p><HelpMarkedText :text="t('labNetworkCreationHelp.vlan.intro')" /></p>
      <ul>
        <li v-for="key in ['untagged', 'access', 'trunk']" :key="key"><HelpMarkedText :text="t(`labNetworkCreationHelp.vlan.${key}`)" /></li>
      </ul>
    </section>

    <section class="help-section">
      <h2>{{ t('labNetworkCreationHelp.rewiring.title') }}</h2>
      <p v-for="key in ['setting', 'server']" :key="key"><HelpMarkedText :text="t(`labNetworkCreationHelp.rewiring.${key}`)" /></p>
    </section>

    <section class="help-section">
      <h2>{{ t('labNetworkCreationHelp.check.title') }}</h2>
      <p v-for="key in ['size', 'learner']" :key="key"><HelpMarkedText :text="t(`labNetworkCreationHelp.check.${key}`)" /></p>
    </section>

    <section class="help-section">
      <h2>{{ t('labNetworkCreationHelp.limits.title') }}</h2>
      <ul>
        <li v-for="key in ['server', 'browser']" :key="key">{{ t(`labNetworkCreationHelp.limits.${key}`) }}</li>
      </ul>
    </section>
  </HelpArticle>
</template>

<script setup lang="ts">
import HelpArticle from './HelpArticle.vue'
import HelpMarkedText from './HelpMarkedText'
import HelpScreenshot from './HelpScreenshot.vue'
import { useTranslations } from '../../../composables/useTranslations'

const STEPS = ['machines', 'switches', 'cables', 'internet']

const { t } = useTranslations({
  en: {
    labNetworkCreationHelp: {
      title: 'Building a lab with several machines',
      intro: 'A lab can have several machines linked by a network: a web server and its database, for example, or two offices and a router. You build the network in the lab editor, and each learner gets their own copy.',
      words: {
        title: 'The words to know',
        port: 'A port is where a machine connects to the network, like the socket you plug a cable into. A port takes one cable.',
        switch: 'A switch links the cables plugged into it: its machines are on the same network.',
        address: 'A lab switch gives no IP address. Set the addresses in a script, or have the learner do it in a step.'
      },
      build: {
        title: 'Build the network',
        layout: 'Open your lab in the lab editor. The equipment and the drawing are on the left, the settings of the open machine in the middle, and the steps on the right. If the left panel is folded, click its arrow.',
        shot: 'The lab editor: the drawing on the left, the settings of the machine "poste" in the middle, the steps on the right. The star marks the main machine.',
        machines: {
          name: 'Add the machines',
          text: 'In the [[Equipment]] tab, click [[Add]], choose a machine template, how many machines you want and their hostname. In a new lab, the first machine you add can replace the default one.'
        },
        switches: {
          name: 'Add the switches',
          text: 'Click the switch icon, next to [[Add]]. Plan one switch per network, then give each one a clear name, such as "office".'
        },
        cables: {
          name: 'Plug in the cables',
          text: 'In the [[Drawing]] tab, drag a machine\'s port onto a switch. You can also open the machine and use [[Add a cable]]. If no port is free, add one in the machine\'s template.'
        },
        internet: {
          name: 'Connect the Internet, if needed',
          text: 'Click the globe icon to add the Internet to the drawing, then plug a machine into it. That machine reaches the Internet only if the learner\'s plan includes it.'
        },
        saved: 'What you add, move or delete is saved at once. For a name, a VLAN or a script, click the button next to it, such as [[Save the script]].'
      },
      steps: {
        title: 'Choose the machine of each step',
        main: 'One machine is the main one. The scripts of every step run on it, unless you choose another.',
        other: 'To change it, open the step and choose a machine in [[Runs on]]. When the learner reaches this step, that machine\'s terminal opens by itself.',
        script: 'To prepare a machine for this lab only, open it and fill in [[What this lab adds to this machine]]. This script runs as root after the template\'s, and the template does not change.'
      },
      vlan: {
        title: 'Separate networks with VLANs',
        intro: 'VLANs let one switch carry several separate networks. Click a cable in the drawing, then choose its [[Port mode]]:',
        untagged: '[[Untagged]]: the cable uses no VLAN. This is the default.',
        access: '[[Access VLAN]]: the machine is in one VLAN, and has nothing to set up.',
        trunk: '[[Trunk (tagged VLANs)]]: the cable carries several VLANs. The machine, often a router, has to be set up for them.'
      },
      rewiring: {
        title: 'Let learners cut cables',
        setting: 'In the lab settings, tick [[Let learners cut and reconnect cables]]. This is useful for a lab about a network failure.',
        server: 'On a server, this needs Incus 6.21 or later. On an older one, the learner sees the cables but cannot cut them.'
      },
      check: {
        title: 'Check the lab before your class',
        size: 'All the machines run together, so the learner\'s plan must have room for the sum of their sizes.',
        learner: 'Click [[Check]], at the top of the editor, then choose a class and a learner. The editor tells you whether the lab would start for them, without starting it.'
      },
      limits: {
        title: 'Limits',
        server: 'On a server: 16 machines and 8 switches per lab.',
        browser: 'In the learner\'s browser: 4 machines, 8 switches and 4 cables per machine. Every machine runs Debian. Virtual machines and extra disks are not possible.'
      },
      next: {
        templates: {
          title: 'Machine templates',
          why: 'prepare the machines you add to your labs.'
        },
        run: {
          title: 'Using a lab with several machines',
          why: 'what your learners see.'
        },
        creation: {
          title: 'Creating labs',
          why: 'the steps, the scripts and the checks.'
        }
      }
    }
  },
  fr: {
    labNetworkCreationHelp: {
      title: 'Créer un lab à plusieurs machines',
      intro: 'Un lab peut contenir plusieurs machines reliées par un réseau\u00a0: un serveur web et sa base de données, par exemple, ou deux bureaux et un routeur. Vous construisez le réseau dans l\'éditeur de labs, et chaque apprenant reçoit sa propre copie.',
      words: {
        title: 'Les mots à connaître',
        port: 'Un port est l\'endroit où une machine se connecte au réseau, comme la prise où vous branchez un câble. Un port reçoit un seul câble.',
        switch: 'Un switch relie les câbles qui y sont branchés\u00a0: ses machines sont sur le même réseau.',
        address: 'Le switch d\'un lab ne donne pas d\'adresse IP. Configurez les adresses dans un script, ou demandez à l\'apprenant de le faire dans une étape.'
      },
      build: {
        title: 'Construire le réseau',
        layout: 'Ouvrez votre lab dans l\'éditeur de labs. Les équipements et le schéma sont à gauche, les réglages de la machine ouverte au centre, et les étapes à droite. Si le panneau de gauche est replié, cliquez sur sa flèche.',
        shot: 'L\'éditeur de labs\u00a0: le schéma à gauche, les réglages de la machine "poste" au centre, les étapes à droite. L\'étoile indique la machine principale.',
        machines: {
          name: 'Ajouter les machines',
          text: 'Dans l\'onglet [[Équipements]], cliquez sur [[Ajouter]], puis choisissez un template de machine, le nombre de machines et leur nom d\'hôte. Dans un nouveau lab, la première machine ajoutée peut remplacer la machine par défaut.'
        },
        switches: {
          name: 'Ajouter les switchs',
          text: 'Cliquez sur l\'icône du switch, à côté de [[Ajouter]]. Prévoyez un switch par réseau, puis donnez à chacun un nom clair, comme "bureau".'
        },
        cables: {
          name: 'Brancher les câbles',
          text: 'Dans l\'onglet [[Schéma]], faites glisser le port d\'une machine sur un switch. Vous pouvez aussi ouvrir la machine et utiliser [[Ajouter un câble]]. Si aucun port n\'est libre, ajoutez-en un dans le template de la machine.'
        },
        internet: {
          name: 'Relier Internet, si besoin',
          text: 'Cliquez sur l\'icône du globe pour ajouter Internet au schéma, puis branchez-y une machine. Elle accède à Internet seulement si l\'abonnement de l\'apprenant le permet.'
        },
        saved: 'Ce que vous ajoutez, déplacez ou supprimez est enregistré aussitôt. Pour un nom, un VLAN ou un script, cliquez sur le bouton à côté, par exemple [[Enregistrer le script]].'
      },
      steps: {
        title: 'Choisir la machine de chaque étape',
        main: 'L\'une des machines est la machine principale. Les scripts de toutes les étapes s\'y exécutent, sauf si vous en choisissez une autre.',
        other: 'Pour changer de machine, ouvrez l\'étape et choisissez-en une dans [[S\'exécute sur]]. Quand l\'apprenant arrive à cette étape, le terminal de cette machine s\'ouvre tout seul.',
        script: 'Pour préparer une machine pour ce lab seulement, ouvrez-la et remplissez [[Ce que ce lab ajoute à cette machine]]. Ce script s\'exécute en root après celui du template, et le template ne change pas.'
      },
      vlan: {
        title: 'Séparer les réseaux avec des VLAN',
        intro: 'Avec les VLAN, un seul switch peut porter plusieurs réseaux séparés. Cliquez sur un câble du schéma, puis choisissez le [[Mode du port]]\u00a0:',
        untagged: '[[Non taggé]]\u00a0: le câble n\'utilise pas de VLAN. C\'est le choix par défaut.',
        access: '[[VLAN d\'accès]]\u00a0: la machine est dans un seul VLAN, et vous n\'avez rien à configurer dessus.',
        trunk: '[[Trunk (VLAN taggés)]]\u00a0: le câble transporte plusieurs VLAN. Il faut les configurer sur la machine, qui est souvent un routeur.'
      },
      rewiring: {
        title: 'Laisser les apprenants couper les câbles',
        setting: 'Dans les paramètres du lab, cochez [[Permettre aux apprenants de débrancher et rebrancher les câbles]]. C\'est utile pour un lab sur une panne de réseau.',
        server: 'Sur un serveur, il faut Incus 6.21 ou plus récent. Avec une version plus ancienne, l\'apprenant voit les câbles mais ne peut pas les couper.'
      },
      check: {
        title: 'Vérifier le lab avant votre cours',
        size: 'Toutes les machines tournent en même temps\u00a0: l\'abonnement de l\'apprenant doit donc avoir assez de place pour la somme de leurs tailles.',
        learner: 'Cliquez sur [[Vérifier]], en haut de l\'éditeur, puis choisissez une classe et un apprenant. L\'éditeur vous dit si le lab démarrerait pour lui, sans le démarrer.'
      },
      limits: {
        title: 'Les limites',
        server: 'Sur un serveur\u00a0: 16 machines et 8 switchs par lab.',
        browser: 'Dans le navigateur de l\'apprenant\u00a0: 4 machines, 8 switchs et 4 câbles par machine. Toutes les machines tournent sous Debian. Les machines virtuelles et les disques supplémentaires ne sont pas possibles.'
      },
      next: {
        templates: {
          title: 'Les templates de machines',
          why: 'préparer les machines que vous ajoutez à vos labs.'
        },
        run: {
          title: 'Utiliser un lab à plusieurs machines',
          why: 'ce que voient vos apprenants.'
        },
        creation: {
          title: 'Création de labs',
          why: 'les étapes, les scripts et les vérifications.'
        }
      }
    }
  }
})
</script>
