/*
 * Shared i18n for a lab's Network tab: the tab, its canvas, its dialogs and
 * panels, and the step editor's machine picker all read labNetwork.*.
 */

import { useTranslations } from './useTranslations'

export function useLabNetworkI18n() {
  return useTranslations({
    en: {
      labRun: {
        terminals: 'The lab\'s machines',
        rewiringHint: 'Click a cable to cut it or plug it back in. A cut cable shows dashed: the state shown is since this page opened.',
        readOnlyHint: 'Click a machine to open its terminal.',
        cut: 'Cable {cable} cut.',
        restored: 'Cable {cable} plugged back in.',
        problem: {
          invalid: 'This cable cannot be changed.',
          forbidden: 'This lab does not let you change its cables.',
          notFound: 'This cable or machine no longer exists in your run.',
          conflict: 'Your run is not running: start it again, then change the cable.',
          unavailable: 'The machines did not answer. Try again in a moment.',
          failed: 'The cable could not be changed.'
        }
      },
      labNetwork: {
        tabSteps: 'Steps',
        tabNetwork: 'Network',
        canvasLabel: 'The lab\'s network',
        addMachines: 'Add machines',
        addSwitch: 'Add switch',
        addInternet: 'Add Internet',
        internetName: 'internet',
        newSwitchName: 'lan',
        main: 'Main',
        mainHint: 'Steps run on the main machine unless they name another.',
        oneMachinePlan: 'Your plan allows one machine per lab: the network is shown, not edited. A plan with more machines per lab unlocks it.',
        browserLab: 'A lab in the learner\'s browser cannot have several machines or switches: choose containers in the lab settings to build its network.',
        readOnly: 'You can read this lab\'s network but not change it.',
        empty: 'Add machines and switches, then drag a port onto a switch to cable it.',
        loading: 'Loading the network…',
        // Add machines
        dialogTitle: 'Add machines',
        template: 'Machine template',
        howMany: 'How many',
        hostname: 'Hostname',
        hostnameHint: 'Several machines get a number: {example}.',
        slots: 'No machine slot available | {count} machine slot available | {count} machine slots available',
        rewiringOn: 'Learners can cut and reconnect cables in this lab.',
        rewiringOff: 'Learners cannot cut cables in this lab: turn on "Let learners cut and reconnect cables" in the lab settings.',
        labTotal: 'This lab has {count} machine: {sizes} | This lab has {count} machines: {sizes}',
        replaceDefault: 'Replace the default machine "{name}"',
        replaceDefaultHint: 'The first machine you add becomes the lab\'s main machine, in its place.',
        names: 'They will be named: {names}',
        add: 'Add',
        cancel: 'Cancel',
        addedSome: '{added} of {total} machines added.',
        // Panels
        machine: 'Machine',
        switch: 'Switch',
        cable: 'Cable',
        cables: 'Cables',
        name: 'Name',
        rename: 'Rename',
        changeTemplate: 'Change template',
        delete: 'Delete',
        close: 'Close',
        mainNotDeletable: 'The main machine stays: the lab runs its steps on it by default.',
        internetSwitch: 'The Internet: a machine cabled here reaches it, if the learner\'s plan allows internet access.',
        cableMode: 'Port mode',
        untagged: 'Untagged',
        access: 'Access VLAN',
        trunk: 'Trunk (tagged VLANs)',
        vlan: 'VLAN',
        taggedVlans: 'Tagged VLANs',
        taggedVlansHint: 'For example 10, 20, 30-32.',
        save: 'Save',
        vlanProblem: {
          range: 'A VLAN is a number from 1 to 4094.',
          list: 'Write VLANs from 1 to 4094, separated by commas, or ranges such as 30-32.'
        },
        nameProblem: 'Use 1 to 63 lowercase letters, digits or hyphens, not starting or ending with a hyphen.',
        // Step editor
        stepMachine: 'Runs on',
        stepMachineMain: 'The main machine ({name})',
        stepMachineHint: 'The step\'s scripts run on this machine.',
        problem: {
          loadFailed: 'The network could not be loaded.',
          saveFailed: 'The change could not be saved.',
          invalid: 'ocf-core refused the change: check the name and the values.',
          forbidden: 'You may not change this lab\'s network.',
          notFound: 'This part of the network no longer exists. Reload the page.',
          planCap: 'Your plan does not allow more machines in this lab.',
          nameTaken: 'Another machine or switch of this lab has this name.',
          machineHasSteps: 'Steps run on this machine: point them at another machine first.',
          templateDropsCabledPort: 'This template lacks a port that has a cable: remove the cable first.',
          templateNotReadable: 'You cannot use this template.',
          tooManySwitches: 'A lab has at most 8 switches.',
          internetTaken: 'This lab already has its Internet node.',
          portTaken: 'This port already has a cable: a port takes one cable.'
        }
      }
    },
    fr: {
      labRun: {
        terminals: 'Les machines du lab',
        rewiringHint: 'Cliquez sur un câble pour le couper ou le rebrancher. Un câble coupé s\'affiche en pointillés : l\'état affiché vaut depuis l\'ouverture de cette page.',
        readOnlyHint: 'Cliquez sur une machine pour ouvrir son terminal.',
        cut: 'Câble {cable} coupé.',
        restored: 'Câble {cable} rebranché.',
        problem: {
          invalid: 'Ce câble ne peut pas être modifié.',
          forbidden: 'Ce lab ne vous permet pas de modifier ses câbles.',
          notFound: 'Ce câble ou cette machine n\'existe plus dans votre session.',
          conflict: 'Votre session n\'est pas en cours : relancez-la, puis modifiez le câble.',
          unavailable: 'Les machines n\'ont pas répondu. Réessayez dans un instant.',
          failed: 'Le câble n\'a pas pu être modifié.'
        }
      },
      labNetwork: {
        tabSteps: 'Étapes',
        tabNetwork: 'Réseau',
        canvasLabel: 'Le réseau du lab',
        addMachines: 'Ajouter des machines',
        addSwitch: 'Ajouter un switch',
        addInternet: 'Ajouter Internet',
        internetName: 'internet',
        newSwitchName: 'lan',
        main: 'Principale',
        mainHint: 'Les étapes s\'exécutent sur la machine principale, sauf si elles en nomment une autre.',
        oneMachinePlan: 'Votre abonnement permet une machine par lab : le réseau est affiché, pas modifiable. Un abonnement avec plus de machines par lab le débloque.',
        browserLab: 'Un lab dans le navigateur de l\'apprenant ne peut pas avoir plusieurs machines ni de switch : choisissez des conteneurs dans les réglages du lab pour construire son réseau.',
        readOnly: 'Vous pouvez lire le réseau de ce lab, mais pas le modifier.',
        empty: 'Ajoutez des machines et des switchs, puis faites glisser un port sur un switch pour le câbler.',
        loading: 'Chargement du réseau…',
        dialogTitle: 'Ajouter des machines',
        template: 'Template de machine',
        howMany: 'Combien',
        hostname: 'Nom d\'hôte',
        hostnameHint: 'Plusieurs machines reçoivent un numéro : {example}.',
        slots: 'Aucun emplacement de machine disponible | {count} emplacement de machine disponible | {count} emplacements de machine disponibles',
        rewiringOn: 'Les apprenants peuvent débrancher et rebrancher les câbles de ce lab.',
        rewiringOff: 'Les apprenants ne peuvent pas débrancher les câbles de ce lab : activez « Permettre aux apprenants de débrancher et rebrancher les câbles » dans les paramètres du lab.',
        labTotal: 'Ce lab a {count} machine : {sizes} | Ce lab a {count} machines : {sizes}',
        replaceDefault: 'Remplacer la machine par défaut « {name} »',
        replaceDefaultHint: 'La première machine ajoutée devient la machine principale du lab, à sa place.',
        names: 'Elles s\'appelleront : {names}',
        add: 'Ajouter',
        cancel: 'Annuler',
        addedSome: '{added} machines ajoutées sur {total}.',
        machine: 'Machine',
        switch: 'Switch',
        cable: 'Câble',
        cables: 'Câbles',
        name: 'Nom',
        rename: 'Renommer',
        changeTemplate: 'Changer de template',
        delete: 'Supprimer',
        close: 'Fermer',
        mainNotDeletable: 'La machine principale reste : le lab y exécute ses étapes par défaut.',
        internetSwitch: 'Internet : une machine câblée ici l\'atteint, si l\'abonnement de l\'apprenant inclut l\'accès à Internet.',
        cableMode: 'Mode du port',
        untagged: 'Non taggé',
        access: 'VLAN d\'accès',
        trunk: 'Trunk (VLAN taggés)',
        vlan: 'VLAN',
        taggedVlans: 'VLAN taggés',
        taggedVlansHint: 'Par exemple 10, 20, 30-32.',
        save: 'Enregistrer',
        vlanProblem: {
          range: 'Un VLAN est un nombre de 1 à 4094.',
          list: 'Écrivez des VLAN de 1 à 4094, séparés par des virgules, ou des plages comme 30-32.'
        },
        nameProblem: 'Utilisez 1 à 63 minuscules, chiffres ou tirets, sans tiret au début ni à la fin.',
        stepMachine: 'S\'exécute sur',
        stepMachineMain: 'La machine principale ({name})',
        stepMachineHint: 'Les scripts de l\'étape s\'exécutent sur cette machine.',
        problem: {
          loadFailed: 'Impossible de charger le réseau.',
          saveFailed: 'Impossible d\'enregistrer la modification.',
          invalid: 'ocf-core a refusé la modification : vérifiez le nom et les valeurs.',
          forbidden: 'Vous ne pouvez pas modifier le réseau de ce lab.',
          notFound: 'Cet élément du réseau n\'existe plus. Rechargez la page.',
          planCap: 'Votre abonnement ne permet pas plus de machines dans ce lab.',
          nameTaken: 'Une autre machine ou un autre switch de ce lab porte ce nom.',
          machineHasSteps: 'Des étapes s\'exécutent sur cette machine : faites-les pointer vers une autre machine d\'abord.',
          templateDropsCabledPort: 'Ce template n\'a pas un port qui est câblé : retirez d\'abord le câble.',
          templateNotReadable: 'Vous ne pouvez pas utiliser ce template.',
          tooManySwitches: 'Un lab a au plus 8 switchs.',
          internetTaken: 'Ce lab a déjà son nœud Internet.',
          portTaken: 'Ce port a déjà un câble : un port ne prend qu\'un câble.'
        }
      }
    }
  })
}
