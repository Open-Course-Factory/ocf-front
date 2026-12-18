/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */

export const helpFr = {
  help: {
    title: "Aide & Documentation",
    subtitle: "Tout ce dont vous avez besoin pour commencer et tirer le meilleur parti de la plateforme",
    backToHome: "Retour à l'accueil",
    backToApp: "Retour à l'application",

    contact: {
      title: "Besoin d'aide ?",
      text: "Si vous ne trouvez pas ce que vous cherchez, n'hésitez pas à nous contacter à"
    },

    sections: {
      terminals: {
        title: "🖥️ Terminaux",
        description: "Apprenez à créer et gérer vos sessions de terminaux",
        gettingStarted: "Premiers Pas",
        managingSessions: "Gestion des Sessions",
        troubleshooting: "Dépannage",
        sshKeys: "Gestion des clés SSH"
      },
      courses: {
        title: "📚 Cours",
        description: "Maîtrisez le système de création et gestion de cours",
        structure: "Structure des Cours",
        content: "Création de Contenu"
      },
      account: {
        title: "👤 Gestion du Compte",
        description: "Gérez votre abonnement, facturation et paramètres de compte",
        subscription: "Abonnement et Plans",
        billing: "Facturation et Paiements",
        rolesAndPermissions: "Rôles et Permissions",
        permissionsReference: "Référence des permissions API",
        settings: "Paramètres & Préférences",
        themes: "Mode sombre & Thèmes"
      },
      scenarios: {
        title: "🎯 Labs interactifs",
        description: "Apprenez à utiliser et créer des exercices pratiques interactifs étape par étape",
        gettingStarted: "Premiers pas avec les labs",
        creation: "Création de labs"
      },
      organizations: {
        title: "🏢 Organisations & Groupes",
        description: "Gérez les organisations, les groupes, les importations en masse et les licences",
        overview: "Vue d'ensemble des Organisations",
        groups: "Gestion des Groupes",
        bulkImport: "Import en Masse",
        bulkLicenses: "Licences en Volume"
      }
    },


    terminals: {
      gettingStarted: {
        title: "Premiers pas avec les terminaux",
        intro: "Une machine Labinux est une vraie machine Linux qui s'ouvre dans votre navigateur. Il n'y a rien à installer : choisissez un système, une taille, cliquez sur Démarrer, et vous avez un prompt une trentaine de secondes plus tard.",
        what: {
          title: "Ce que vous obtenez",
          description: "Chaque session est un conteneur isolé, avec son propre disque, son propre compte root et, si votre offre le permet, son propre accès internet. Elle vit pendant une durée fixe, affichée en compte à rebours dans l'en-tête, puis elle est arrêtée et ses ressources libérées."
        },
        open: {
          title: "Ouvrir Mes machines",
          description: "Dans le menu de gauche, ouvrez Machines puis cliquez sur Mes machines. Vos machines en cours et en pause sont en haut. En dessous, vous choisissez une machine à démarrer : ses réglages s'affichent à côté. Sur un téléphone, les deux parties sont dans deux onglets, et les réglages s'ouvrent quand vous touchez une machine.",
          button: "Ouvrir Mes machines",
          shot: "Mes machines : les machines en cours et en pause, puis les systèmes vierges et les machines prêtes à l'emploi, avec les réglages de la machine choisie à droite."
        },
        environment: {
          title: "1. Choisir une machine",
          description: "Les systèmes vierges sont les distributions disponibles pour vous, par exemple Alpine, Debian ou Ubuntu. Les machines prêtes à l'emploi ont déjà leurs logiciels installés. Cherchez une machine par son nom, ou affichez un seul type de machine avec les filtres.",
          dedicated: "La mention « Dédié à ce serveur » signale un système qui n'existe que sur un serveur. Il fonctionne exactement comme les autres."
        },
        size: {
          title: "2. Choisir une taille",
          description: "Pour un système vierge, vous choisissez la taille, de XS à XL. Le nombre de vCPU et la mémoire s'affichent sous les tailles. La taille conseillée pour ce système est déjà choisie si vous pouvez la démarrer, sinon c'est la plus grande que vous pouvez démarrer. Une machine prête à l'emploi a déjà sa taille.",
          budget: "En haut de la page, vous lisez les vCPU et la mémoire qu'il vous reste. Le nombre ×n sous chaque taille dit combien de machines de cette taille vous pouvez encore lancer. Votre offre vous donne un budget de CPU et de mémoire partagé, pas un nombre fixe de machines : une grosse machine consomme le budget de plusieurs petites.",
          locked: "Un cadenas sur une taille signifie que votre offre ne l'inclut pas. Vous pouvez tout de même cliquer dessus pour lire ses caractéristiques, et le lien Débloquer plus de puissance mène à la page des offres.",
          seat: "Si vous utilisez un siège attribué par votre organisation ou votre classe, les tailles que votre offre ne couvre pas ne sont tout simplement pas affichées.",
          useCases: {
            title: "À quoi sert chaque taille",
            xs: "XS — entraînement léger, ligne de commande de base",
            s: "S — exercices standard",
            m: "M — un environnement de développement",
            l: "L — plusieurs services, Docker",
            xl: "XL — charges lourdes, clusters"
          }
        },
        features: {
          title: "3. Options additionnelles",
          description: "Certains systèmes proposent des fonctionnalités supplémentaires, par exemple Docker. Elles sont dans les Options avancées. Celles que vous ne pouvez pas cocher disent pourquoi : votre offre ne les inclut pas, ou elles demandent une taille plus grande."
        },
        advanced: {
          title: "4. Options avancées (facultatif)",
          description: "Les Options avancées sont repliées. Une ligne sous leur titre rappelle les choix en cours, par exemple « Avec internet · travail effacé à la fin ». Vous pouvez démarrer une machine sans jamais les ouvrir. À l'intérieur :",
          name: "Nom de la machine — son nom dans votre liste. Laissé vide, il devient système-taille-date, par exemple debian-m-260918.",
          hostname: "Nom d'hôte — le nom affiché dans le prompt (root{'@'}nomdhote). Minuscules, chiffres et tirets.",
          exerciseRef: "Référence d'exercice — une étiquette libre comme « TP 3 - Bases Docker », conservée avec la session et visible dans vos exports d'historique.",
          packages: "Paquets de démarrage — une liste séparée par des virgules, installée au démarrage du terminal en plus de ce que l'image contient déjà. Elle demande que l'accès internet soit activé.",
          network: "Accès internet — Autoriser ou Sans internet. Activé par défaut quand votre offre l'inclut ; sans lui, le terminal ne peut ni installer de paquets ni cloner de dépôts. Quand votre offre ne l'inclut pas, le choix est verrouillé sur Sans internet.",
          persistence: "Conserver mon travail entre les sessions — affiché seulement si votre offre autorise les sessions persistantes. Tout effacer à la fin : le conteneur est supprimé peu après l'arrêt. Conserver mon travail : le disque est gardé pour reprendre la session plus tard."
        },
        create: {
          title: "5. Démarrer la machine",
          description: "Cliquez sur Démarrer. La machine apparaît en haut de la page, en préparation, puis elle s'ouvre toute seule quand elle est prête.",
          recording: "La toute première fois que vous démarrez une machine, une fenêtre Enregistrement des commandes vous explique que les commandes tapées sont enregistrées, que les formateurs et administrateurs peuvent les consulter, et que vous pouvez exporter ou supprimer cet historique à tout moment. Ne tapez pas de mots de passe ni de jetons dans un terminal. Cliquez sur J'ai compris : la fenêtre ne revient plus."
        },
        session: {
          title: "La vue de session",
          description: "C'est ici que vous travaillez. Le terminal occupe toute la largeur ; cliquez dedans et tapez.",
          shot: "Une session en cours : le bandeau d'enregistrement, l'en-tête avec l'état de connexion, l'indicateur internet, le temps restant et le bouton Détruire, puis le panneau Historique des commandes.",
          header: "L'en-tête affiche le nom de la session, l'état de connexion (Connecté, Connexion…, Déconnecté), un globe quand l'accès internet est activé, une puce Ports sur les sessions avec accès internet (voir la page URL publique pour un port), et le temps restant.",
          banner: "Le bandeau bleu rappelle que les commandes sont enregistrées ; En savoir plus ouvre la politique de confidentialité. Compris le masque définitivement.",
          stop: "Arrêter — seulement sur les sessions créées avec Conserver mon travail. Le conteneur s'arrête et son disque est gardé ; vous reprenez plus tard depuis Mes machines.",
          destroy: "Détruire — termine la session pour de bon. Le conteneur, son disque et son historique de commandes sont supprimés après confirmation.",
          history: "Historique des commandes — le panneau sous le terminal liste ce que vous avez tapé, tel qu'enregistré. Il reste consultable après la fin de la session."
        },
        expiry: {
          title: "Quand le temps est écoulé",
          description: "Le compte à rebours de l'en-tête passe du bleu à l'orange puis au rouge, et une notification vous prévient trois fois :",
          tenMin: "10 minutes restantes — pour information.",
          fiveMin: "5 minutes restantes — sauvegardez votre travail.",
          oneMin: "Moins d'une minute.",
          ended: "Une fois la session expirée, le terminal est remplacé par un message et l'historique des commandes reste disponible en dessous. Démarrez une nouvelle machine depuis Machines › Mes machines."
        },
        nextSteps: {
          managing: "Voir vos sessions, les reprendre, les arrêter, les détruire, et lire votre utilisation.",
          troubleshooting: "Que faire quand une session ne démarre pas ou que le terminal reste noir.",
          scenarios: "Des exercices guidés, étape par étape, au-dessus d'un terminal."
        }
      },

      managingSessions: {
        title: "Gérer vos sessions",
        intro: "La page Mes machines montre vos machines en cours et en pause : vous pouvez les ouvrir, les reprendre, les mettre en pause ou les supprimer. La page Historique liste toutes vos sessions, terminées ou non, avec les actions moins courantes : renommer, partager, masquer.",
        list: {
          title: "La page Historique",
          description: "Ouvrez Machines › Historique. Les machines en cours et en pause viennent d'abord, puis les machines terminées, de la plus récente à la plus ancienne. Cherchez une machine par son nom, ou affichez un seul état avec les filtres.",
          shot: "L'historique : chaque ligne donne l'état d'une machine, son nom, son système, sa taille et ses dates, avec ses actions à droite.",
          sync: "Gérer la liste › Tout synchroniser demande au serveur l'état réel de chaque machine et met la liste à jour. Utilisez-le quand une ligne semble fausse.",
          newSession: "Démarrer une machine ouvre la page Mes machines.",
          hide: "Gérer la liste › Masquer les terminées retire ces machines de la page ; Afficher les masquées les ramène. Masquer ne supprime rien.",
          classView: "Si vous gérez une classe, choisissez-la dans la liste Mes machines pour voir les machines de vos apprenants. Cette vue est en lecture seule ; la supervision se fait depuis la page de la classe."
        },
        card: {
          title: "Ce que montre une ligne",
          description: "Chaque ligne est une machine. De gauche à droite :",
          name: "Son nom. Pour le changer, ouvrez le menu ⋮ puis cliquez sur Renommer.",
          meta: "Son système, sa taille (XS…XL), la mention internet si elle y a accès, la date de démarrage, et la date à laquelle elle sera effacée ou mise en pause.",
          state: "Son état : En cours, En pause ou Terminée. Une machine en pause affiche aussi dans combien de temps elle sera supprimée avec son disque.",
          actions: {
            title: "Les actions",
            open: "Ouvrir — revenir dans la machine, avec l'historique des commandes. Pour une machine terminée, Voir les commandes montre ce que vous y avez tapé.",
            popup: "⋮ › Ouvrir dans une nouvelle fenêtre — le terminal seul, dans sa propre fenêtre. Machines en cours uniquement.",
            resume: "Reprendre — redémarrer une machine en pause, avec son disque et son historique. Il faut assez de place dans votre budget : si vos machines en cours l'utilisent déjà entièrement, arrêtez-en une d'abord.",
            stop: "⋮ › Mettre en pause — arrêter une machine en gardant son disque. L'action n'apparaît que si la machine conserve votre travail. Pour un lab, ⋮ › Arrêter le lab supprime ses machines après confirmation ; vous pourrez le reprendre plus tard à la même étape, sauf pour un lab à pièges ou un aperçu.",
            destroy: "⋮ › Supprimer — détruire la machine après confirmation. Le disque et l'historique des commandes sont perdus.",
            more: "⋮ › Copier le lien, Copier le code d'intégration (pour placer le terminal dans une page à vous) et Synchroniser, pour une machine en cours ; Masquer, pour une machine terminée."
          }
        },
        lifecycle: {
          title: "Éphémère ou persistante",
          description: "Le choix se fait au démarrage de la machine, dans Options avancées › Conserver mon travail entre les sessions, et il décide de ce que veut dire Arrêter.",
          ephemeral: "Éphémère (Tout effacer à la fin) — le mode par défaut. Le conteneur est supprimé peu après la fin de la session, que vous l'ayez détruite ou qu'elle ait expiré. Rien n'est conservé, sauf l'historique des commandes.",
          persistent: "Persistante (Conserver mon travail) — demande une offre qui l'autorise. La mise en pause garde le disque et libère le CPU et la mémoire de la machine dans votre budget. Reprendre ramène la même machine avec vos fichiers, si votre budget a de la place pour elle. La ligne dit dans combien de temps la machine sera supprimée si vous ne la reprenez pas.",
          expired: "Les deux modes ont une durée limite, avec des avertissements à 10, 5 et 1 minutes. Quand elle est atteinte, une machine éphémère est effacée et seul son historique de commandes reste ; une machine persistante est mise en pause, disque conservé."
        },
        usage: {
          title: "Le panneau Mon utilisation",
          description: "Sur la page de votre abonnement, le bloc Mon utilisation montre ce que votre offre vous donne et ce qu'il en reste. L'icône de rafraîchissement le recharge.",
          plan: "Offre — le nom de l'offre en vigueur et sa provenance : personnelle, ou fournie par votre organisation.",
          capacity: "Capacité — le total de CPU et de RAM de l'offre, et la durée maximale d'une session.",
          remaining: "Capacité restante — le même budget exprimé en sessions, par exemple « ≈ 1 XL ou 2 L ou 4 M ». Chaque session en cours, quelle que soit sa taille, est prise sur ce budget unique ; une session arrêtée n'y prend rien. S'il affiche Plus de capacité, arrêtez ou détruisez une session en cours pour en libérer.",
          bars: "Barres CPU et RAM — utilisé sur total. En dessous, chaque machine avec sa taille et une étiquette : Compte dans le quota pour une machine en cours, En pause — hors quota (disque conservé) pour une machine arrêtée.",
          composer: "La même information apparaît en raccourci sur la page Mes machines : les vCPU et la mémoire restants en haut, et le nombre ×n sous chaque taille. Si la capacité ne peut pas être calculée à cet instant, la page le dit au lieu d'afficher un chiffre faux ; vous pouvez tout de même démarrer une machine."
        },
        history: {
          title: "Historique des commandes",
          description: "Tout ce que vous tapez dans un terminal est enregistré : pour la sécurité, et pour qu'un formateur puisse suivre votre travail. Le panneau Historique des commandes, sous le terminal dans la vue de session, en est votre copie.",
          filter: "Filtrez la liste, triez du plus récent ou du plus ancien, cliquez sur une commande pour la recoller dans un terminal en cours, ou copiez-la dans le presse-papiers.",
          export: "Exporter en CSV ou Exporter en JSON télécharge l'historique de la session ; la référence d'exercice donnée dans Options avancées y figure.",
          delete: "Supprimer tout l'historique efface les commandes enregistrées de la session après confirmation. C'est irréversible."
        },
        nextSteps: {
          gettingStarted: "Démarrer une machine : système, taille, options.",
          troubleshooting: "Une session qui ne démarre pas, un terminal noir, un bouton grisé.",
          scenarios: "Lancer un exercice guidé au-dessus d'un terminal."
        }
      },

      troubleshooting: {
        title: "Dépannage des terminaux",
        intro: "Les problèmes les plus fréquents, ce qu'ils signifient, et quoi faire. Chaque point cite le message ou l'état exact que vous voyez à l'écran.",
        cannotCreate: {
          title: "La session ne démarre pas",
          budget: {
            title: "« Vous avez atteint la limite de sessions de votre forfait »",
            description: "Vos sessions en cours consomment déjà tout le budget CPU et RAM de votre offre. Le message vous dit ce que vous pouvez encore lancer, s'il reste quelque chose. Arrêtez ou détruisez une session depuis Mes machines, ou choisissez une taille plus petite. Une session persistante à l'état Arrêté ne compte pas."
          },
          locked: {
            title: "Une taille ou une option affiche un cadenas",
            description: "Elle n'est pas incluse dans votre offre, ou l'environnement demande une taille plus grande. Survolez la pastille ou la puce pour la raison. Sur une offre personnelle, Débloquer plus de puissance mène à la page des offres ; sur un siège fourni par une organisation, adressez-vous à la personne qui gère votre classe ou votre organisation."
          },
          capacity: {
            title: "« Serveur à capacité maximale » ou « Capacité limitée — lancement non garanti »",
            description: "C'est le serveur de terminaux lui-même qui manque de ressources ; ce n'est pas votre offre. Le badge de capacité en haut à droite du composeur passe à l'orange ou au rouge. Réessayez dans quelques minutes ou choisissez une taille plus petite."
          },
          offline: {
            title: "« Le serveur … est hors ligne » ou « Aucun environnement disponible »",
            description: "Le serveur qui héberge les environnements ne répond pas. Cliquez sur Réessayer dans le composeur ; si la liste reste vide, contactez votre administrateur."
          },
          persistence: {
            title: "« Les sessions persistantes ne sont pas disponibles sur votre offre actuelle »",
            description: "Choisissez Tout effacer à la fin dans Options avancées, ou passez à une offre qui autorise les sessions persistantes."
          }
        },
        blackScreen: {
          title: "Le terminal reste noir ou indique Déconnecté",
          description: "La session existe mais le navigateur n'arrive pas à garder sa connexion avec elle.",
          steps: {
            reconnect: "Cliquez sur Reconnecter dans l'en-tête du terminal ; si l'état repasse à Connecté, c'est réglé.",
            blockers: "Désactivez les bloqueurs de publicité ou extensions de confidentialité pour ce site : ils peuvent couper le WebSocket dont dépend le terminal.",
            reload: "Rechargez la page. Votre session n'a pas bougé : elle vit sur le serveur, pas dans l'onglet.",
            expired: "Regardez le compte à rebours. Une session dont le temps est écoulé affiche « Cette session a expiré » à la place du prompt ; démarrez-en une nouvelle."
          }
        },
        keyboard: {
          title: "Taper ne fait rien",
          description: "Cliquez d'abord dans la zone noire : le terminal ne reçoit les touches que lorsqu'il a le focus. S'il vous ignore encore, vérifiez que l'en-tête indique Connecté, et rechargez la page si ce n'est pas le cas."
        },
        shell: {
          title: "« Le shell du terminal n'a pas pu démarrer »",
          description: "L'image du conteneur n'a pas le shell attendu par la plateforme, ou il n'est pas exécutable. C'est un problème d'image, pas le vôtre : signalez-le à votre administrateur avec le nom de l'environnement."
        },
        stopGreyed: {
          title: "Le bouton Stop est grisé",
          description: "La session est éphémère : il n'y a pas de disque à garder, Arrêter n'a donc pas de sens. Utilisez Détruire (l'icône corbeille) pour la terminer. Pour pouvoir arrêter et reprendre, créez votre prochaine session avec Conserver mon travail dans Options avancées. Sur la page d'un lab, Stop n'est pas grisé : il supprime l'environnement après confirmation, et l'exécution pourra être reconstruite plus tard à son étape, ou se termine pour un lab à pièges ou un aperçu."
        },
        packages: {
          title: "Les paquets de démarrage sont ignorés ou le champ est verrouillé",
          description: "Installer des paquets demande l'accès internet. Mettez Accès internet sur Autoriser internet dans Options avancées ; si ce choix est verrouillé, votre offre ne l'inclut pas."
        },
        wrongState: {
          title: "Une carte affiche un état faux",
          description: "La liste est une vue en cache. Dans l'Historique, cliquez sur Gérer la liste puis Tout synchroniser, ou sur Synchroniser dans le menu ⋮ de la machine, pour récupérer l'état réel auprès du serveur de terminaux."
        },
        support: {
          title: "Demander de l'aide",
          description: "Si rien de tout cela ne fonctionne, utilisez le bouton Feedback en haut à droite de l'application, ou contactez votre formateur ou votre administrateur. Donnez-leur :",
          items: {
            session: "l'identifiant de session affiché sous le terminal (Session : …),",
            when: "ce que vous faisiez et le message exact à l'écran,",
            browser: "votre navigateur et votre système d'exploitation."
          }
        },
        nextSteps: {
          gettingStarted: "Comment une session se crée, étape par étape.",
          managing: "Les pages Mes machines et Historique, et le panneau Mon utilisation."
        }
      },

      sshKeys: {
        title: "Clés SSH et clé d'accès terminal",
        intro: "Les sessions terminal ne vous demandent aucune clé : elles s'ouvrent dans le navigateur et votre clé d'accès est créée avec votre compte. Cette page explique les deux réglages liés aux clés que vous pouvez tout de même rencontrer.",
        terminalKey: {
          title: "Votre clé d'accès terminal",
          description: "La plateforme vous identifie auprès du serveur de terminaux avec une clé d'accès. Elle est générée automatiquement à la création de votre compte (et de nouveau, si elle manque, quand un formateur lance un lab pour votre classe). Vous n'avez jamais à la saisir.",
          page: "Paramètres › Clés d'accès Terminal affiche le nom de la clé, son état et sa date de création. Régénérer la clé la remplace après confirmation ; ne le faites que si un administrateur vous le demande, ou si la page indique Aucune clé terminal trouvée."
        },
        sshKeys: {
          title: "Les clés SSH",
          description: "Paramètres › Clés SSH stocke des clés SSH privées sous un nom. Elles ne servent pas à ouvrir des sessions terminal sur la plateforme. La page n'existe que si votre administrateur a activé la fonctionnalité.",
          shot: "La page Clés SSH des paramètres, vide, avec le bouton Ajouter une clé SSH.",
          add: "Ajouter une clé SSH — donnez-lui un nom et collez la clé privée (le texte qui commence par -----BEGIN OPENSSH PRIVATE KEY-----). Elle est chiffrée avant d'être stockée ; la plateforme ne la réaffiche jamais.",
          edit: "Le crayon renomme une clé ; on ne peut pas modifier son contenu, ajoutez-en une nouvelle à la place.",
          delete: "La corbeille supprime une clé après confirmation."
        },
        nextSteps: {
          gettingStarted: "Créer votre première session, sans aucune clé.",
          settings: "Les autres pages de paramètres : navigation, langue, interface, notifications, sécurité."
        }
      }
    },

    courses: {
      structure: {
        title: "Structure des Cours",
        intro: "Comprendre l'organisation hiérarchique des contenus pédagogiques dans Labinux",

        hierarchy: {
          title: "Hiérarchie des contenus",
          description: "Labinux utilise une structure hiérarchique à quatre niveaux pour organiser les contenus pédagogiques. Cette organisation permet une navigation intuitive et une gestion flexible des cours.",
          levels: {
            course: {
              title: "Cours",
              description: "Niveau principal - Un domaine d'apprentissage complet",
              example1: "Programmation Python",
              example2: "Linux Administration",
              example3: "Bases de données"
            },
            chapter: {
              title: "Chapitres",
              description: "Grandes thématiques du cours",
              example1: "Variables et Types",
              example2: "Fonctions",
              example3: "Programmation Orientée Objet"
            },
            section: {
              title: "Sections",
              description: "Sous-thèmes spécifiques",
              example1: "Déclaration de variables",
              example2: "Types primitifs",
              example3: "Conversion de types"
            },
            page: {
              title: "Pages",
              description: "Contenu pédagogique détaillé",
              example1: "Leçon théorique",
              example2: "Exercice pratique",
              example3: "Évaluation"
            }
          }
        },

        creation: {
          title: "Création et organisation",
          description: "Chaque niveau peut être créé et géré indépendamment, permettant une flexibilité maximale dans l'organisation de vos contenus pédagogiques.",
          step1: {
            title: "Créer un cours",
            description: "Définissez le cadre général de votre enseignement. Choisissez un titre explicite et une description claire des objectifs.",
            button: "Gérer les cours"
          },
          step2: {
            title: "Structurer en chapitres",
            description: "Organisez votre cours en grandes thématiques logiques. Chaque chapitre représente un module d'apprentissage cohérent.",
            button: "Gérer les chapitres"
          },
          step3: {
            title: "Détailler en sections",
            description: "Découpez chaque chapitre en sections spécifiques. Facilitez la navigation et l'assimilation progressive.",
            button: "Gérer les sections"
          },
          step4: {
            title: "Rédiger les pages",
            description: "Créez le contenu pédagogique final : leçons, exercices, évaluations et ressources complémentaires.",
            button: "Gérer les pages"
          }
        },

        organization: {
          title: "Bonnes pratiques d'organisation",
          description: "Suivez ces recommandations pour créer des cours bien structurés et faciles à naviguer :",
          tips: {
            tip1: {
              title: "Objectifs clairs",
              description: "Définissez des objectifs pédagogiques précis pour chaque niveau. Chaque élément doit contribuer à un apprentissage spécifique."
            },
            tip2: {
              title: "Progression logique",
              description: "Organisez le contenu selon une progression pédagogique cohérente. Les prérequis doivent être acquis avant les notions avancées."
            },
            tip3: {
              title: "Équilibre des contenus",
              description: "Maintenez un équilibre entre théorie et pratique. Alternez leçons, exercices et évaluations."
            },
            tip4: {
              title: "Nomenclature cohérente",
              description: "Utilisez une nomenclature claire et cohérente. Facilitez la compréhension et la navigation."
            }
          },
          structuring: {
            title: "Conseils de structuration :",
            tip1: {
              title: "Granularité appropriée",
              description: "Évitez les chapitres trop longs ou trop courts. Visez 3-7 sections par chapitre, 3-5 pages par section."
            },
            tip2: {
              title: "Modularité",
              description: "Créez des modules autonomes qui peuvent être réutilisés ou réorganisés selon les besoins pédagogiques."
            },
            tip3: {
              title: "Parcours multiples",
              description: "Prévoyez différents parcours selon le niveau des apprenants : débutant, intermédiaire, avancé."
            }
          }
        },

        relationships: {
          title: "Relations et dépendances",
          description: "Comprenez comment les différents éléments interagissent entre eux :",
          strict: {
            title: "Hiérarchie stricte",
            description: "Chaque élément appartient obligatoirement à son niveau parent. Une page ne peut exister sans section, une section sans chapitre, etc."
          },
          reuse: {
            title: "Réutilisation possible",
            description: "Les contenus peuvent être référencés dans plusieurs contextes. Une même page peut apparaître dans différentes sections si pertinent."
          },
          sharing: {
            title: "Partage entre cours",
            description: "Certains éléments peuvent être partagés entre différents cours pour éviter la duplication de contenu."
          }
        },

        evolution: {
          title: "Évolution de la structure",
          notice: "<strong>Note importante :</strong> La structure et les fonctionnalités de gestion des cours sont en constante évolution. De nouvelles options d'organisation, des outils de création avancés et des fonctionnalités collaboratives seront régulièrement ajoutés.",
          documentation: "Cette documentation sera mise à jour en conséquence pour refléter les dernières améliorations et bonnes pratiques."
        },

        nextSteps: {
          content: {
            title: "Création de Contenu",
            description: "Apprenez à rédiger et structurer le contenu pédagogique"
          },
          collaboration: {
            title: "Collaboration (Bientôt)",
            description: "Fonctionnalités de travail en équipe sur les cours"
          }
        }
      },

      content: {
        title: "Création de Contenu",
        intro: "Guide pour rédiger et structurer efficacement le contenu pédagogique",

        types: {
          title: "Types de contenu",
          description: "Labinux prend en charge différents types de contenus pédagogiques pour s'adapter à vos méthodes d'enseignement et aux besoins d'apprentissage.",
          theoretical: {
            title: "Leçons théoriques",
            description: "Contenu explicatif avec texte, images et diagrammes. Idéal pour présenter les concepts et notions fondamentales.",
            tag1: "📝 Texte enrichi",
            tag2: "🖼️ Images",
            tag3: "📊 Diagrammes"
          },
          practical: {
            title: "Exercices pratiques",
            description: "Activités hands-on avec instructions et ressources. Permet aux apprenants de mettre en pratique les connaissances.",
            tag1: "⚡ Interactif",
            tag2: "🎯 Guidé",
            tag3: "💻 Terminal"
          },
          assessments: {
            title: "Évaluations",
            description: "Tests de connaissances et évaluations de compétences. Mesure la progression et valide les acquis.",
            tag1: "✅ QCM",
            tag2: "📝 Questions ouvertes",
            tag3: "📊 Scoring"
          },
          resources: {
            title: "Ressources",
            description: "Liens, documents et références complémentaires. Enrichit l'apprentissage avec du contenu externe.",
            tag1: "🔗 Liens",
            tag2: "📄 Documents",
            tag3: "🎥 Médias"
          }
        },

        tools: {
          title: "Outils de création",
          description: "La plateforme met à votre disposition plusieurs outils pour créer du contenu riche et engageant.",
          richEditor: {
            title: "Éditeur de texte enrichi",
            description: "Interface WYSIWYG pour la mise en forme du contenu textuel. Supports formatage, listes, liens et insertion de médias.",
            feature1: "Formatage du texte (gras, italique, couleurs)",
            feature2: "Listes à puces et numérotées",
            feature3: "Insertion d'images et de liens",
            feature4: "Blocs de code avec coloration syntaxique"
          },
          terminalIntegration: {
            title: "Intégration terminal",
            description: "Liaison directe avec les sessions terminal pour les exercices pratiques. Permet aux apprenants de pratiquer dans un environnement réel.",
            feature1: "Accès direct aux terminaux depuis les pages",
            feature2: "Exercices guidés step-by-step",
            feature3: "Validation automatique des commandes",
            feature4: "Environnements préconfigurés"
          },
          interactiveModules: {
            title: "Modules interactifs",
            description: "Création de contenus interactifs avancés avec widgets, simulations et éléments gamifiés.",
            badge: "Bientôt disponible"
          }
        },

        principles: {
          title: "Principes pédagogiques",
          description: "Appliquez ces principes pour créer du contenu pédagogiquement efficace :",
          clearObjectives: {
            title: "Objectifs d'apprentissage clairs",
            description: "Définissez explicitement ce que l'apprenant sera capable de faire après avoir terminé chaque page ou section.",
            exampleLabel: "Exemple :",
            exampleText: "\"À la fin de cette leçon, vous saurez créer et manipuler des variables en Python.\""
          },
          gradualProgression: {
            title: "Progression graduelle",
            description: "Introduisez les concepts de manière progressive, en vous appuyant sur les connaissances précédemment acquises.",
            exampleLabel: "Exemple :",
            exampleText: "Variables → Types → Opérations → Fonctions"
          },
          activeLearning: {
            title: "Apprentissage actif",
            description: "Alternez théorie et pratique. Proposez des exercices réguliers pour ancrer les connaissances.",
            exampleLabel: "Ratio recommandé :",
            exampleText: "30% théorie, 70% pratique"
          },
          immediateFeedback: {
            title: "Feedback immédiat",
            description: "Fournissez des retours rapides sur les exercices et évaluations pour maintenir l'engagement.",
            exampleLabel: "Méthodes :",
            exampleText: "Corrections automatiques, explications détaillées"
          }
        },

        writingTips: {
          title: "Conseils de rédaction",
          description: "Optimisez la qualité et l'efficacité de vos contenus avec ces recommandations :",
          languageStyle: {
            title: "Langage et style",
            tip1: "Utilisez un langage clair et accessible",
            tip2: "Évitez le jargon technique sans explication",
            tip3: "Privilégiez les phrases courtes et directes",
            tip4: "Adoptez un ton bienveillant et encourageant"
          },
          visualStructure: {
            title: "Structure visuelle",
            tip1: "Utilisez des titres et sous-titres explicites",
            tip2: "Aérez le texte avec des paragraphes courts",
            tip3: "Mettez en évidence les points importants",
            tip4: "Ajoutez des éléments visuels (images, schémas)"
          },
          validationExamples: {
            title: "Validation et exemples",
            tip1: "Illustrez chaque concept par des exemples concrets",
            tip2: "Proposez des cas d'usage réels",
            tip3: "Incluez des contre-exemples pour éviter les erreurs",
            tip4: "Testez vos exercices avant publication"
          },
          audienceAdaptation: {
            title: "Adaptation au public",
            tip1: "Adaptez le niveau de détail au public cible",
            tip2: "Proposez des parcours différenciés si nécessaire",
            tip3: "Incluez des prérequis clairement définis",
            tip4: "Anticipez les difficultés courantes"
          }
        },

        workflow: {
          title: "Workflow de création",
          description: "Suivez ce processus pour créer du contenu de qualité de manière efficace :",
          step1: {
            title: "Planification",
            description: "Définissez les objectifs, le public cible et la structure générale"
          },
          step2: {
            title: "Rédaction",
            description: "Créez le contenu en suivant les principes pédagogiques"
          },
          step3: {
            title: "Révision",
            description: "Relisez, corrigez et optimisez le contenu"
          },
          step4: {
            title: "Test",
            description: "Testez les exercices et validez la cohérence"
          },
          step5: {
            title: "Publication",
            description: "Publiez et collectez les retours pour amélioration"
          }
        },

        futureFeatures: {
          title: "Fonctionnalités à venir",
          description: "Les outils de création de contenu sont en développement actif. Voici un aperçu des fonctionnalités prévues :",
          soon: {
            title: "Prochainement",
            feature1: "Templates de pages prédéfinis",
            feature2: "Bibliothèque de ressources partagées",
            feature3: "Éditeur markdown avancé"
          },
          future: {
            title: "En développement",
            feature1: "Système de versions et collaboration",
            feature2: "Analytics et métriques d'engagement",
            feature3: "Import/export de contenus"
          }
        },

        resources: {
          title: "Ressources utiles",
          structure: {
            title: "Structure des cours",
            description: "Comprendre l'organisation hiérarchique des contenus"
          },
          pageManagement: {
            title: "Gestion des pages",
            description: "Accéder à l'interface de création et d'édition"
          },
          advancedGuide: {
            title: "Guide avancé (Bientôt)",
            description: "Techniques avancées de création de contenu"
          }
        }
      }
    },

    account: {
      subscription: {
        title: "Abonnement et plans",
        intro: "Ce que contient chaque formule, comment souscrire, changer de plan ou résilier, et comment lire votre tableau de bord d'abonnement.",

        catalogue: {
          title: "Les formules",
          description: "Quatre formules couvrent les usages, de la découverte à l'établissement. Elles se distinguent par la capacité de terminal (les tailles de machine que vous pouvez lancer en même temps), la durée maximale d'une session, la persistance des données et l'accès réseau.",
          ttc: "Les prix affichés dans l'application et sur la page Tarifs de labinux.com sont TTC. En cas de doute, la page Tarifs de labinux.com fait foi.",
          discovery: {
            title: "Découverte",
            price: "Gratuit",
            description: "Une machine XS éphémère, sessions d'une heure, historique des commandes 7 jours, sans accès réseau. Aucune carte bancaire n'est demandée."
          },
          solo: {
            title: "Solo",
            price: "11,90 € TTC / mois",
            description: "Pour apprendre et préparer ses supports : 1 XL ou 1 L ou 3 M en simultané, sessions jusqu'à 8 h, accès Internet, machines persistantes (5 Go), historique 90 jours."
          },
          trainer: {
            title: "Formateur",
            price: "19,90 € TTC / mois",
            description: "Pour animer des formations : mêmes machines que Solo, 20 Go de persistance, historique 365 jours, classes et supervision des sessions. Les sièges apprenants s'achètent séparément, à la journée ou au mois."
          },
          school: {
            title: "Écoles et organismes de formation",
            price: "Sur devis",
            description: "Capacité et tarifs négociés, licences attribuées administrativement à vos apprenants, facturation sur devis. Contactez-nous depuis la page Tarifs de labinux.com."
          },
          screenshot: "La page Plans disponibles, avec le plan actif signalé par le badge « Actuel »."
        },

        whereToFind: {
          title: "Où trouver ces pages",
          description: "Cliquez sur vos initiales en haut à droite, puis sur Mon profil : le menu Mon compte s'ouvre. Sous Abonnement, il regroupe :",
          dashboard: "Mon abonnement : votre plan et son état, ce que vous utilisez en ce moment, vos dernières factures.",
          plans: "Plans : les formules, en cartes ou côte à côte, pour souscrire ou changer de plan.",
          licenses: "Places pour vos apprenants : vos achats de places et le bouton pour en acheter (plan Formateur)."
        },

        subscribe: {
          title: "Souscrire",
          description: "Depuis Plans disponibles, choisissez la vue grille ou le tableau comparatif (capacité, durée de session, stockage, réseau, supervision, historique des commandes), puis cliquez sur le bouton du plan voulu.",
          free: {
            title: "Plan Découverte",
            description: "Il s'active immédiatement, sans paiement ni carte bancaire. Vous arrivez sur votre tableau de bord avec le plan actif."
          },
          paid: {
            title: "Plan payant",
            description: "Une fenêtre récapitule le plan et son prix TTC, propose un code promo facultatif et vous demande de cocher la renonciation au délai de rétractation de 14 jours (le service démarre tout de suite). Vous êtes ensuite redirigé vers la page de paiement sécurisée Stripe ; à la fin, vous revenez dans l'application avec l'abonnement actif. Si vous annulez sur Stripe, vous revenez sur une page qui propose de réessayer."
          },
          emailVerified: "Un plan payant exige une adresse e-mail vérifiée. Si ce n'est pas encore fait, le bouton du plan vous renvoie vers la vérification."
        },

        changePlan: {
          title: "Changer de plan",
          description: "Le bouton de chaque carte indique le sens du changement : Passer au plan supérieur ou Rétrograder.",
          upgrade: {
            title: "D'un plan payant à un autre",
            description: "Une confirmation précise que la différence est facturée immédiatement au prorata de la période en cours. Le nouveau plan s'applique aussitôt, sans repasser par Stripe."
          },
          fromFree: {
            title: "De Découverte à un plan payant",
            description: "C'est une nouvelle souscription : vous passez par la fenêtre de paiement décrite ci-dessus, et le plan gratuit est remplacé une fois le paiement effectué."
          },
          toFree: {
            title: "D'un plan payant à Découverte",
            description: "Après confirmation, l'abonnement en cours est résilié immédiatement puis le plan Découverte est activé. Vous n'êtes plus facturé."
          }
        },

        dashboard: {
          title: "Le tableau de bord Mon abonnement",
          description: "La carte Votre abonnement actif indique ce qui alimente vos terminaux en ce moment :",
          plan: "Le nom du plan et son type : Abonnement personnel, Licence attribuée ou Organisation.",
          source: "La source (qui paie) et, pour une licence attribuée, la personne qui vous l'a fournie.",
          priority: "La priorité du plan. Si vous cumulez plusieurs abonnements, celui de priorité la plus élevée est actif ; s'il expire, le suivant prend automatiquement le relais.",
          features: "Les fonctionnalités clés : capacité exprimée en tailles de machines (par exemple « 1 XL ou 1 L ou 3 M »), durée de session, stockage, accès réseau.",
          billing: "La date de prochaine facturation, ou la date de fin d'accès si une résiliation est programmée.",
          actions: "Pour un abonnement personnel payant, les boutons Gérer l'abonnement (portail Stripe), Changer de plan, Annuler ou Réactiver.",
          screenshot: "Le tableau de bord d'une formatrice dont le plan est fourni par son organisation."
        },

        usage: {
          title: "Mon utilisation",
          description: "Sous la carte, le panneau Mon utilisation se déplie pour montrer votre consommation en temps réel :",
          plan: "Le plan qui s'applique et sa source (personnel, ou fourni par votre organisation).",
          capacity: "La capacité du plan et la capacité restante, exprimées en tailles de machines encore lançables (« ≈ 1 L ou 2 M »).",
          bars: "Deux barres CPU et RAM : ce qu'occupent vos machines en cours sur le budget du plan. Les machines en pause n'y prennent rien.",
          sessions: "La liste de vos machines : nom, taille, vCPU et mémoire, si elle compte dans le quota (en cours) ou non (en pause, disque conservé), et temps écoulé. Reprendre une machine en pause demande du quota libre.",
          refresh: "Le panneau se rafraîchit toutes les 30 secondes ; le bouton de rafraîchissement force une mise à jour. Quand la capacité est épuisée, arrêtez une machine en cours pour pouvoir en lancer ou en reprendre une autre.",
          orgPanel: "Si vous gérez une organisation, un second panneau montre l'utilisation de l'ensemble de ses membres : le budget est partagé entre eux."
        },

        sources: {
          title: "Personnel, organisation ou licence attribuée",
          description: "Un abonnement peut venir de trois sources. Le badge de la carte vous dit laquelle est active.",
          personal: {
            title: "Abonnement personnel",
            description: "Vous l'avez souscrit et vous le gérez : facturation, changement de plan, résiliation."
          },
          organization: {
            title: "Abonnement de l'organisation",
            description: "Votre organisation (école, organisme de formation, équipe) détient un plan et vous en héritez en tant que membre. Le plan appliqué à chaque rôle est configuré par l'administrateur de la plateforme avec l'organisation."
          },
          assigned: {
            title: "Licence attribuée",
            description: "Un siège acheté par un formateur ou une organisation vous a été attribué. Vous ne pouvez ni le modifier ni le résilier ; la section facturation et le menu Plans disponibles sont masqués. Dans le compositeur de session, seules les tailles permises par ce plan apparaissent."
          },
          assignedNote: "Avec une licence attribuée, vous ne pouvez pas rétrograder vers un plan inférieur, mais vous pouvez souscrire un abonnement personnel plus élevé — ou activer Découverte si vous n'avez jamais eu d'abonnement personnel."
        },

        cancel: {
          title: "Résilier et réactiver",
          description: "Le bouton Annuler du tableau de bord ouvre une confirmation avec deux options :",
          atPeriodEnd: "À la fin de la période payée — vous gardez l'accès jusqu'à la date indiquée, puis l'abonnement s'arrête. La carte affiche « Accès jusqu'au ».",
          immediately: "Immédiatement — l'abonnement s'arrête tout de suite.",
          reactivate: "Tant que la fin de période n'est pas atteinte, le bouton Réactiver annule la résiliation. Après une résiliation, le tableau de bord propose aussi de réactiver le dernier abonnement, ou d'activer le plan Découverte.",
          portal: "Le portail Stripe (bouton Gérer l'abonnement) permet aussi de mettre à jour la carte bancaire et de consulter les paiements ; voir la page Facturation."
        },

        nextSteps: {
          billing: {
            title: "Facturation et paiements",
            description: "Factures, adresses de facturation et moyens de paiement"
          },
          organizations: {
            title: "Organisations",
            description: "Comment une organisation partage son plan avec ses membres"
          },
          terminals: {
            title: "Sessions de terminal",
            description: "Composer une session avec les tailles permises par votre plan"
          }
        }
      },

      billing: {
        title: "Facturation et paiements",
        intro: "Où retrouver vos factures, renseigner une adresse de facturation et gérer vos moyens de paiement.",

        whereToFind: {
          title: "Où trouver ces pages",
          description: "Cliquez sur votre nom en haut à droite : la section Facturation et Paiement du menu contient Moyens de paiement, Adresses de facturation et Factures. Votre tableau de bord Mon abonnement affiche aussi vos trois factures les plus récentes.",
          verified: "Les pages Moyens de paiement et Adresses de facturation exigent une adresse e-mail vérifiée.",
          assigned: "Si votre plan vous est fourni par une organisation ou une licence attribuée, vous n'êtes pas facturé : ces pages restent accessibles mais vides."
        },

        invoices: {
          title: "Factures",
          description: "La page Factures liste toutes les factures émises pour votre compte, synchronisées depuis Stripe.",
          filter: "Filtrez par statut : toutes, payées, non payées, brouillons, annulées, remboursées ou partiellement remboursées.",
          refresh: "Le bouton Actualiser resynchronise la liste avec Stripe.",
          details: "Chaque facture affiche son numéro, son montant, sa date, son échéance et sa date de paiement ; une facture en retard est signalée.",
          download: "Télécharger ouvre le PDF de la facture ; Voir dans Stripe ouvre la page hébergée par Stripe, où vous pouvez aussi la régler si elle est en attente.",
          screenshot: "La page Factures d'un compte qui n'a encore rien acheté."
        },

        addresses: {
          title: "Adresses de facturation",
          description: "Une adresse de facturation figure sur vos factures. Vous pouvez en enregistrer plusieurs et en désigner une par défaut.",
          fields: "Champs disponibles : raison sociale, SIRET, numéro de TVA, adresse (deux lignes), code postal, ville, région, pays.",
          default: "L'adresse par défaut porte un badge ; le bouton Définir par défaut bascule sur une autre.",
          edit: "Ajoutez, modifiez ou supprimez une adresse avec les boutons de la liste."
        },

        paymentMethods: {
          title: "Moyens de paiement",
          description: "La page Moyens de paiement liste vos cartes bancaires enregistrées : marque, quatre derniers chiffres, date d'expiration, carte par défaut et alerte quand l'expiration approche.",
          add: "Pour ajouter ou remplacer une carte, le bouton Ajouter une carte ouvre le portail Stripe ; à votre retour, la liste est resynchronisée.",
          default: "Le bouton Définir par défaut choisit la carte utilisée pour les prochains prélèvements."
        },

        portal: {
          title: "Le portail Stripe",
          description: "Labinux ne stocke aucune donnée de carte : les paiements et les cartes sont gérés par Stripe. Le portail s'ouvre depuis Gérer l'abonnement (tableau de bord) ou Ajouter une carte (moyens de paiement) et vous ramène ensuite dans l'application. Vous pouvez y :",
          card: "mettre à jour votre carte bancaire ;",
          history: "consulter l'historique des paiements ;",
          invoices: "télécharger vos factures."
        },

        nextSteps: {
          subscription: {
            title: "Abonnement et plans",
            description: "Souscrire, changer de plan, résilier"
          },
          licenses: {
            title: "Licences apprenants",
            description: "Acheter et attribuer des sièges à vos apprenants"
          },
          settings: {
            title: "Paramètres",
            description: "Langue, thème, sécurité du compte"
          }
        }
      },

      rolesAndPermissions: {
        title: "Rôles et permissions",
        intro: "Qui peut faire quoi : les deux rôles de plateforme, puis les rôles dans une organisation et dans une classe.",
        overviewTitle: "Vue d'ensemble",
        overviewDescription: "Les droits se lisent à trois niveaux. Sur la plateforme, tout le monde est « membre » ; ce sont vos rôles dans chaque organisation et chaque classe qui font la différence.",
        platformLevel: "Plateforme",
        platformLevelDesc: "Deux rôles seulement : membre et administrateur. Toutes les personnes qui utilisent Labinux sont membres : apprenants, intervenants, responsables d'organisation. L'administrateur fait fonctionner la plateforme.",
        organizationLevel: "Organisation",
        organizationLevelDesc: "Membre, intervenant, responsable ou propriétaire. Le rôle décide qui administre l'organisation et qui peut y créer des classes.",
        groupLevel: "Classe",
        groupLevelDesc: "Membre (apprenant), gestionnaire (co-formateur) ou propriétaire (créateur de la classe).",
        orgRolesTitle: "Rôles dans une organisation",
        orgRolesDescription: "Le rôle se change depuis l'onglet Membres de l'organisation ; seul un propriétaire peut nommer un autre propriétaire.",
        permission: "Action",
        owner: "Propriétaire",
        manager: "Responsable",
        teacher: "Intervenant",
        member: "Membre",
        viewOrganization: "Voir l'organisation et ses membres",
        useOrgPlan: "Utiliser le plan de l'organisation dans ses terminaux",
        createClasses: "Créer des classes et animer les siennes",
        authorScenarios: "Écrire des labs pour l'organisation",
        manageAllClasses: "Gérer toutes les classes de l'organisation",
        inviteMembers: "Ajouter ou importer des membres",
        removeMembers: "Retirer des membres",
        changeRoles: "Changer le rôle des membres",
        promoteToOwner: "Nommer un propriétaire",
        manageBilling: "Gérer l'abonnement de l'organisation",
        editOrgSettings: "Modifier les paramètres",
        deleteOrganization: "Supprimer l'organisation",
        transferOwnership: "Transférer la propriété",
        allowed: "Autorisé",
        partial: "Partiel",
        denied: "Non autorisé",
        cannotPromoteToOwner: "Peut donner les rôles membre, intervenant ou responsable, mais pas propriétaire",
        groupRolesTitle: "Rôles dans une classe",
        groupRolesDescription: "Une classe est un groupe de l'organisation, avec ses trois rôles propres. Le formateur qui la crée en est propriétaire ; il peut y ajouter des co-formateurs comme gestionnaires ; les apprenants sont membres.",
        groupOwner: "Propriétaire",
        groupManager: "Gestionnaire",
        groupMember: "Membre",
        groupViewClass: "Voir la classe et sa propre progression",
        groupLaunchScenarios: "Lancer les labs assignés à la classe",
        groupAssignScenarios: "Assigner des labs et lancer des sessions pour la classe",
        groupFollowLearners: "Suivre les apprenants en direct, lire les résultats et les analyses",
        groupManageMembers: "Ajouter ou retirer des membres",
        groupChangeRoles: "Changer le rôle des membres",
        groupRenameArchiveClass: "Renommer ou archiver la classe",
        groupDeleteClass: "Supprimer la classe",
        groupCannotPromoteToOwner: "Un gestionnaire peut nommer d'autres gestionnaires, mais pas un propriétaire. Le propriétaire ne peut jamais être retiré de la classe.",
        orgManagersDeleteAnyClass: "Les gestionnaires et propriétaires de l'organisation peuvent supprimer toute classe de leur organisation.",
        noTeacherInClassTitle: "Pourquoi une classe n'a-t-elle pas de rôle Intervenant ?",
        noTeacherInClassDesc: "Intervenant est un rôle d'organisation : il permet de créer des classes. Dans une classe, la personne qui l'anime en est propriétaire si elle l'a créée, ou gestionnaire si vous l'y avez ajoutée pour co-animer. Pour qu'une personne anime une classe, donnez-lui le rôle Intervenant dans l'organisation. Elle crée alors sa classe, ou vous l'ajoutez à une classe existante comme gestionnaire.",
        orgManagersManageAllClasses: "Les responsables et le propriétaire de l'organisation gèrent déjà toutes ses classes : vous n'avez pas besoin de les y ajouter. Un intervenant gère seulement les classes dont il est propriétaire ou gestionnaire.",
        platformAdminTitle: "Administrateur de la plateforme",
        platformAdminNoticeTitle: "Réservé à l'opérateur",
        platformAdminNoticeDesc: "L'administrateur passe outre les rôles d'organisation et de classe et voit toutes les données. Ce n'est pas un rôle que vous pouvez attribuer : un gestionnaire d'école ou d'organisme est un membre avec le rôle propriétaire de son organisation. Dans l'interface, les éléments visibles uniquement grâce à ce rôle portent un badge.",
        scenariosTitle: "Questions fréquentes",
        scenario1Question: "Un gestionnaire peut-il supprimer l'organisation ?",
        scenario1Answer: "Non. Seul un propriétaire peut supprimer l'organisation ou en transférer la propriété.",
        scenario2Question: "Quel rôle donner à une personne qui anime des classes ?",
        scenario2Answer: "Le rôle Intervenant suffit : il permet de créer des classes, d'y inscrire des apprenants et de les suivre. Le rôle Responsable ajoute l'administration de l'organisation : les membres, le plan et les réglages.",
        scenario3Question: "Que se passe-t-il si le propriétaire quitte l'organisation ?",
        scenario3Answer: "Il doit d'abord transférer la propriété à un autre membre. Un compte ne peut d'ailleurs pas être supprimé tant qu'il possède une organisation ou une classe.",
        scenario4Question: "Puis-je cumuler des rôles ?",
        scenario4Answer: "Oui. Vous pouvez être propriétaire d'une organisation, intervenant dans une autre, et apprenant dans une classe d'une troisième. Vous changez d'organisation active depuis le menu utilisateur.",
        reference: {
          title: "Référence technique",
          description: "Pour les intégrateurs, la référence des permissions liste chaque endpoint de l'API avec son rôle de plateforme et sa règle d'accès.",
          button: "Ouvrir la référence des permissions"
        }
      },

      settings: {
        title: "Paramètres et préférences",
        intro: "Les pages Préférences, Sécurité et Clés d'accès de Mon compte règlent votre langue, l'apparence, votre page d'accueil, les notifications, votre mot de passe et vos clés.",
        overview: {
          title: "Accéder aux paramètres",
          description: "Cliquez sur vos initiales en haut à droite, puis sur Mon profil. Le menu Mon compte remplace la navigation habituelle ; « Retour à l'application » vous ramène où vous étiez.",
          autosave: "Labinux enregistre chaque réglage de Préférences dès que vous le changez, et affiche « Enregistré » en haut de la page."
        },
        navigation: {
          title: "Navigation",
          description: "Sur Préférences, la page d'accueil est la page ouverte après connexion et quand vous cliquez sur le logo Labinux.",
          defaultPage: {
            title: "Choix proposés",
            description: "Tableau de bord d'abonnement, Sessions de terminal, Mes classes ou Groupes (selon les fonctionnalités ouvertes sur la plateforme). Sans choix explicite, un formateur qui gère des classes dans son organisation active arrive sur Mes classes ; les autres sur Sessions de terminal."
          }
        },
        localization: {
          title: "Localisation",
          description: "Langue de l'interface et fuseau horaire.",
          language: {
            title: "Langue préférée",
            description: "Français ou anglais. Le changement s'applique immédiatement à toute l'interface, aide comprise. Le sélecteur de langue en haut de l'écran fait la même chose."
          },
          timezone: {
            title: "Fuseau horaire",
            description: "Automatique (celui de votre navigateur) ou un fuseau fixe. Il sert à afficher les dates et heures : sessions, factures, historique."
          },
          screenshot: "La page Préférences, partie Langue et affichage."
        },
        ui: {
          title: "Interface utilisateur",
          description: "Apparence de l'application.",
          theme: {
            title: "Thème",
            description: "Clair, Sombre ou Auto (suit votre système). Voir la page Mode sombre et thèmes."
          },
          compact: {
            title: "Mode compact",
            description: "Réduit les espacements pour afficher plus de contenu à l'écran."
          },
          screenshot: "La page Préférences, partie Langue et affichage."
        },
        notifications: {
          title: "Notifications",
          description: "Deux cases à cocher : Notifications par e-mail et Notifications bureau (notifications du navigateur)."
        },
        security: {
          title: "Sécurité",
          description: "La page affiche la date du dernier changement de mot de passe et permet d'en définir un nouveau.",
          password: {
            title: "Changer le mot de passe",
            description: "Saisissez le mot de passe actuel, puis le nouveau deux fois. Les deux saisies doivent être identiques et le mot de passe suffisamment robuste."
          },
          deleteAccount: {
            title: "Supprimer mon compte",
            description: "En bas de la page Sécurité, « Supprimer mon compte » supprime définitivement votre compte. Labinux efface vos sessions de terminal, vos clés SSH et votre historique de labs, et vous retire de vos organisations et de vos classes. Labinux garde vos factures et vos paiements sans votre nom, pour la comptabilité. Confiez d'abord à quelqu'un d'autre les organisations et les classes dont vous êtes propriétaire. Pour confirmer, tapez le mot SUPPRIMER."
          }
        },
        sshKeys: {
          title: "Clés d'accès",
          description: "La page Clés d'accès montre la clé qui ouvre vos terminaux, et vos clés SSH si vous récupérez des cours dans un dépôt Git privé.",
          linkText: "Le détail est dans le guide des clés SSH de la rubrique Terminaux.",
          button: "Guide des clés SSH"
        },
        version: {
          title: "Version de l'application",
          description: "Les numéros de version de l'interface, de l'API et du service de terminaux figurent dans le menu utilisateur, section À propos. Indiquez-les quand vous signalez un problème."
        },
        nextSteps: {
          themes: {
            title: "Mode sombre et thèmes",
            description: "Choisir et changer le thème"
          },
          sshKeys: {
            title: "Clés SSH",
            description: "Se connecter à une session depuis son propre terminal"
          },
          roles: {
            title: "Rôles et permissions",
            description: "Qui peut faire quoi dans une organisation ou une classe"
          }
        }
      },
      themes: {
        title: "Mode sombre et thèmes",
        intro: "L'application propose un thème clair, un thème sombre et un mode automatique. Le choix est enregistré avec votre compte et s'applique partout, terminaux compris.",
        selection: {
          title: "Les trois modes",
          light: {
            title: "Clair",
            description: "Fonds clairs, texte sombre. Le thème par défaut."
          },
          dark: {
            title: "Sombre",
            description: "Fonds sombres, texte clair : moins de fatigue en faible luminosité."
          },
          auto: {
            title: "Auto (Système)",
            description: "Suit le réglage clair/sombre de votre système d'exploitation ou de votre navigateur, et bascule avec lui."
          }
        },
        whereToChange: {
          title: "Où changer le thème",
          description: "Menu utilisateur (votre nom en haut à droite) > Paramètres > Interface utilisateur > Thème. Le changement est immédiat et enregistré.",
          compact: "La même page propose le mode compact, qui resserre les espacements.",
          button: "Voir le guide des paramètres",
          screenshot: "La page Interface utilisateur, où se choisit le thème."
        },
        nextSteps: {
          settings: {
            title: "Paramètres et préférences",
            description: "Langue, page d'accueil, notifications, sécurité"
          },
          gettingStarted: {
            title: "Premiers pas avec les terminaux",
            description: "Lancer votre première session"
          },
          subscription: {
            title: "Abonnement et plans",
            description: "Votre plan et ce qu'il permet"
          }
        }
      }
    },

    organizations: {
      overview: {
        title: "Organisations",
        intro: "Une organisation réunit une équipe autour des mêmes classes : des membres et leurs rôles, des classes, une bibliothèque de labs, et un plan pour lancer les machines. Un formateur indépendant, une école ou un organisme de formation en crée une pour enseigner.",
        types: {
          title: "Votre espace personnel et vos organisations",
          description: "Votre compte vous donne un espace personnel. Pour enseigner à plusieurs, vous créez une organisation ou vous en rejoignez une.",
          personal: {
            title: "Votre espace personnel",
            description: "Il porte votre propre plan (Découverte, Solo, Formateur), vos machines et vos labs. Ce n'est pas une organisation : il n'accueille aucune classe, et vous trouvez son plan, ses factures et ses réglages dans Mon compte."
          },
          team: {
            title: "Une organisation",
            description: "Elle réunit des membres avec leurs rôles, des classes, une bibliothèque de labs et les preuves de formation. La page Vos organisations en montre une carte pour chacune de celles dont vous faites partie."
          },
          caption: "La page Vos organisations : une carte par organisation, avec votre rôle, ses membres et ses classes, et le bouton Ouvrir."
        },
        switcher: {
          title: "Travailler dans une organisation à la fois",
          description: "Toute l'application suit l'organisation dans laquelle vous êtes : « Mes classes » liste ses classes, le catalogue de labs montre ce qui y est assigné ou partagé, et les tailles de machine proposées viennent de son plan.",
          how: "Pour en changer, ouvrez le menu sous votre nom, en haut à droite. La section Organisation montre l'organisation courante et, quand vous appartenez à plusieurs, « Changer d'organisation »."
        },
        creating: {
          title: "Créer une organisation",
          description: "Pour créer une organisation, il faut un plan qui couvre l'enseignement : Formateur, ou un plan École ou Organisme de formation. Avec un autre plan, la page Vos organisations explique ce qui manque et vous renvoie vers les plans.",
          step1: {
            title: "Cliquez sur « Créer une organisation »",
            description: "Le bouton se trouve en haut à droite de la page Vos organisations. « Mes classes » propose le même bouton tant que vous êtes dans votre espace personnel."
          },
          step2: {
            title: "Donnez-lui un nom",
            description: "Tapez son nom et, si vous le souhaitez, une description. Vous en devenez propriétaire."
          },
          step3: {
            title: "Faites entrer les membres",
            description: "Labinux ouvre la Vue d'ensemble de la nouvelle organisation. Dans Membres, ajoutez les personnes une par une, ou importez une classe entière depuis un fichier CSV."
          },
          button: "Ouvrir Vos organisations"
        },
        page: {
          title: "L'espace d'une organisation",
          description: "« Ouvrir » sur une carte affiche l'organisation avec son propre menu à gauche. Chaque personne y voit seulement les pages que son rôle lui permet d'utiliser :",
          caption: "La Vue d'ensemble d'une organisation : le menu de l'organisation à gauche, les chiffres, les classes et les personnes à contacter.",
          overview: "<strong>Vue d'ensemble</strong> : votre rôle, quelques chiffres, les classes et les personnes à contacter. Un responsable y voit aussi les comptes d'anciens apprenants que Labinux va bientôt effacer.",
          members: "<strong>Membres</strong> : qui fait partie de l'organisation, avec quel rôle et dans quelles classes (ci-dessous).",
          classes: "<strong>Classes</strong> : les classes de l'organisation, pour les intervenants, les responsables et le propriétaire.",
          scenarios: "<strong>Labs</strong> : la bibliothèque de l'organisation, avec les labs créés ou importés ici, que toutes les classes peuvent utiliser.",
          proofs: "<strong>Preuves de formation</strong> : les rapports de participation de chaque classe, et les comptes que Labinux va effacer. Les responsables et le propriétaire y ont accès.",
          plan: "<strong>Plan et usage</strong> : le plan que l'organisation utilise et les machines en marche (ci-dessous).",
          settings: "<strong>Réglages</strong> : le nom, la description, le SIRET et le numéro de déclaration d'activité, la durée de conservation des comptes d'anciens apprenants, les labs, l'assistant IA, et la suppression de l'organisation, que seul le propriétaire peut faire."
        },
        members: {
          title: "Membres et rôles",
          description: "Dans Membres, un responsable ajoute une personne qui a déjà un compte Labinux : il tape son adresse e-mail et choisit son rôle. Les rôles, du moins étendu au plus étendu :",
          member: "<strong>Membre</strong> : un apprenant. Il suit les labs de ses classes et ne voit aucune administration.",
          teacher: "<strong>Intervenant</strong> : il crée et anime des classes, assigne des labs, suit les apprenants en direct et lit les résultats.",
          manager: "<strong>Responsable</strong> : un intervenant qui administre aussi l'organisation, ses membres et leurs rôles, les imports de fichiers et la régénération des mots de passe.",
          owner: "<strong>Propriétaire</strong> : tout cela, plus la durée de conservation et la suppression de l'organisation.",
          actions: "Vous changez le rôle d'un membre ou le retirez seulement si votre rôle est au-dessus du sien. Le propriétaire agit sur tous les autres membres.",
          import: "« Importer un fichier » ouvre une fenêtre réservée aux responsables. Vous choisissez un fichier CSV et la classe où ajouter les personnes ; Labinux vérifie d'abord le fichier et dit ce que l'import va faire. Si une ligne est fausse, Labinux n'importe rien : corrigez le fichier, puis choisissez-le à nouveau. À la fin, téléchargez les mots de passe des nouveaux comptes : Labinux ne pourra plus les afficher.",
          offboarding: "Quand vous archivez une classe, ses apprenants quittent l'organisation. Ils apparaissent sous « Anciens membres », avec la date où Labinux effacera leur compte. « Réintégrer » les fait revenir ; « Effacer maintenant » n'attend pas la date."
        },
        plans: {
          title: "Le plan d'une organisation",
          intro: "La page Plan et usage montre le plan que l'organisation utilise, ce qu'il permet, et les machines que ses membres font tourner en ce moment. On n'y change pas de plan.",
          owner: "<strong>Par défaut, l'organisation n'a pas de plan à elle</strong> : elle utilise celui de son propriétaire, qui le gère dans Mon compte. Si le propriétaire change de plan, l'organisation en change avec lui.",
          direct: "<strong>Une école ou un organisme de formation peut avoir son propre plan</strong>, réglé directement auprès de Labinux sur devis. Pour le modifier, contactez Labinux.",
          roles: "Dans une organisation qui a son propre plan, l'équipe de Labinux peut associer un rôle à un plan : les apprenants travaillent alors avec une place d'apprenant, et les intervenants gardent le plan complet.",
          seats: "Vous pouvez aussi acheter des places pour vos apprenants et les attribuer une par une : voir Licences en volume."
        },
        nextSteps: {
          classes: {
            title: "Qu'est-ce qu'une classe ?",
            description: "Enseigner au sein de l'organisation"
          },
          bulkImport: {
            title: "Importer des membres",
            description: "Un fichier CSV d'apprenants, importé depuis Membres"
          },
          roles: {
            title: "Rôles et permissions",
            description: "Ce que chaque rôle peut faire, en détail"
          }
        }
      },

      groups: {
        title: "Groupes et hiérarchie",
        intro: "Une classe est un groupe : même objet, mêmes pages. Le menu Groupes en est la vue à l'échelle de l'organisation, à côté de « Mes classes », qui est la console de celles que vous animez.",
        classes: {
          title: "Pour enseigner, passez par « Mes classes »",
          description: "Créer une classe, ajouter des apprenants, assigner des labs, suivre la classe en direct, lire les résultats et archiver se font depuis « Mes classes » et les cinq pages d'une classe. Ces guides sont dans la section Classes.",
          button: "La section Classes"
        },
        list: {
          title: "La page Groupes",
          description: "Groupes dans le menu liste tous les groupes de l'organisation courante — y compris ceux que vous n'animez pas — sous forme de cartes :",
          card: "Une carte montre l'état (active, archivée, expirée ou complète), le nombre de membres, l'organisation et le groupe parent. Pour une classe que vous animez, elle montre aussi combien d'apprenants sont connectés.",
          open: "Cliquer sur une carte ouvre la classe sur sa page En direct.",
          scope: "La liste suit l'organisation dans laquelle vous êtes ; changez d'organisation pour voir les groupes d'une autre.",
          access: "La page est ouverte aux rôles Intervenant, Responsable et Propriétaire, avec un plan qui couvre l'enseignement."
        },
        hierarchy: {
          title: "La hiérarchie des groupes",
          description: "« Hiérarchie des groupes » dans le même menu dessine l'arbre : organisation, groupes, sous-groupes.",
          tree: "Dépliez ou repliez tout, cherchez un groupe par son nom, et cochez « Afficher les archivés » pour inclure les classes clôturées.",
          counts: "Chaque groupe affiche ses membres directs et son total sous-groupes compris.",
          move: "Glissez un groupe sur un autre pour le déplacer sous ce parent. Les organisations elles-mêmes ne se déplacent pas.",
          details: "« Voir les détails » ouvre les pages du groupe."
        },
        subgroups: {
          title: "Les sous-groupes",
          description: "Un sous-groupe se crée depuis la page Réglages d'une classe (« Ajouter un sous-groupe ») ou en choisissant un groupe parent dans le formulaire de classe. C'est une classe à part entière, et ses membres sont aussi listés dans la classe parente, avec son nom en badge."
        },
        nextSteps: {
          overview: {
            title: "Qu'est-ce qu'une classe ?",
            description: "La console et les cinq pages d'une classe"
          },
          settings: {
            title: "Réglages et archivage",
            description: "Sous-groupes, limites, clôture d'une classe"
          }
        }
      },

      bulkImport: {
        title: "Importation groupée",
        intro: "Créez les comptes, les classes et les adhésions d'une cohorte entière à partir de fichiers CSV. Rien n'est écrit avant que vous ayez vu ce que l'import va faire.",
        where: {
          title: "Où et qui",
          description: "Depuis la page de l'organisation, « Importation groupée » — ou « Importer » sur la carte de l'organisation. L'import est réservé aux gestionnaires et propriétaires de l'organisation.",
          caption: "La page d'importation groupée : trois zones de dépôt, puis les options."
        },
        files: {
          title: "Les trois fichiers",
          description: "« Télécharger des exemples » vous donne un modèle de chacun. Virgule, point-virgule et tabulation sont tous détectés.",
          users: {
            title: "CSV des utilisateurs (requis)",
            description: "Une ligne par personne. Requis : <code>email</code> et <code>name</code> — ou <code>first_name</code> et <code>last_name</code>. Facultatifs : <code>password</code> (généré s'il manque — la personne devra le changer à sa première connexion), <code>role</code> (laissez-le vide), <code>external_id</code> (votre propre identifiant, par exemple un numéro d'étudiant)."
          },
          groups: {
            title: "CSV des groupes (facultatif)",
            description: "Une ligne par classe à créer : <code>group_name</code> (identifiant), <code>display_name</code>, <code>description</code>, <code>parent_group</code> (pour un sous-groupe), <code>max_members</code>, <code>expires_at</code>, <code>external_id</code>."
          },
          memberships: {
            title: "CSV des adhésions (facultatif)",
            description: "Qui va où : <code>user_email</code>, <code>group_name</code>, <code>role</code> — <code>member</code> pour un apprenant, <code>teacher</code>, <code>manager</code> ou <code>owner</code> pour l'encadrement."
          },
          nameSplit: "Une colonne <code>name</code> unique est découpée en prénom et nom. Ouvrez l'aperçu du fichier des utilisateurs (« Aperçu » sur la zone de dépôt) pour vérifier et ajuster la coupe ligne par ligne."
        },
        options: {
          title: "Les options",
          update: "<strong>Mettre à jour les utilisateurs existants si trouvés</strong> — un e-mail déjà connu est mis à jour au lieu d'être ignoré.",
          verified: "<strong>Marquer les adresses e-mail importées comme vérifiées</strong> — coché par défaut : l'organisation se porte garante des adresses, les apprenants se connectent tout de suite. Décochez pour que chaque apprenant confirme d'abord son adresse par e-mail.",
          target: "<strong>Groupe cible</strong> — chaque utilisateur importé est ajouté à cette classe, en plus du fichier des adhésions. Le plus simple pour remplir une seule classe."
        },
        run: {
          title: "Valider, puis importer",
          step1: {
            title: "« Valider & importer »",
            description: "Les fichiers sont lus et l'import entier est simulé. Rien n'est encore écrit."
          },
          step2: {
            title: "Lisez le résumé",
            description: "Combien d'utilisateurs seront créés, mis à jour ou ignorés, combien de groupes et d'adhésions, puis les avertissements et les erreurs avec leur ligne et leur champ. En cas d'erreur, « Retour », corrigez le fichier, et validez de nouveau."
          },
          step3: {
            title: "« Procéder à l'import »",
            description: "L'import s'exécute ; ne fermez pas la fenêtre. L'écran de résultat donne les compteurs et, si des lignes ont échoué, les erreurs."
          },
          step4: {
            title: "Téléchargez les identifiants",
            description: "Quand des mots de passe ont été générés, l'écran de résultat en propose un CSV. C'est la seule fois où ils s'affichent : téléchargez-le avant de fermer. Plus tard, les mots de passe se régénèrent pour les apprenants sélectionnés depuis la page Apprenants d'une classe — par un gestionnaire ou propriétaire de l'organisation."
          }
        },
        nextSteps: {
          classes: {
            title: "Ajouter des apprenants",
            description: "Les mêmes étapes vues depuis la classe"
          },
          overview: {
            title: "Organisations",
            description: "Membres, rôles et forfaits"
          }
        }
      },

      bulkLicenses: {
        title: "Licences en volume",
        intro: "Des sièges apprenant achetés par lots, puis attribués un par un aux personnes qui en ont besoin. Pour les formateurs dont les apprenants ne sont pas couverts par un forfait d'organisation.",
        what: {
          title: "Ce qu'est un siège",
          description: "Un siège donne à un apprenant un forfait à lui pour une période — un nombre de jours, ou un mois — afin qu'il lance des terminaux et des labs dans les limites de ce forfait. Les sièges s'achètent par lot ; un lot s'attribue, s'agrandit ou s'annule ensuite.",
          eligibility: "Acheter des sièges demande un forfait qui le permet (Formateur). Avec un autre forfait, la page indique « Votre plan ne permet pas d'acheter des sièges pour des apprenants »."
        },
        purchase: {
          title: "Acheter un lot",
          description: "Sur la page Places pour vos apprenants, le bouton « Acheter des places » ouvre une fenêtre.",
          step1: {
            title: "Décrivez votre classe",
            description: "Indiquez le nombre d'apprenants, de 1 à 200, et la durée : de 1 à 10 jours, ou un mois."
          },
          step2: {
            title: "Lisez le prix",
            description: "La fenêtre affiche le prix par apprenant et le total TTC. Quand plusieurs offres conviennent, Labinux choisit la moins chère."
          },
          step3: {
            title: "Classe, code promo, paiement",
            description: "Si vous le voulez, liez l'achat à une classe : ses membres reçoivent une place tout de suite. Saisissez un code promo si vous en avez un, puis cliquez sur « Continuer vers le paiement ». Pour acheter, vous devez d'abord vérifier votre adresse e-mail."
          },
          after: "Après le paiement, vous revenez sur Places pour vos apprenants. Vos places arrivent dans la liste d'ici une minute. Si elles tardent, la page le dit : vous n'avez rien à refaire."
        },
        manage: {
          title: "Gérer un lot",
          description: "La page Places pour vos apprenants liste vos achats : les places attribuées, la période et l'état (à venir, en cours, terminé, annulé).",
          batch: "<strong>Voir</strong> ouvre un achat : ses places, attribuées ou libres, et une recherche par nom ou e-mail.",
          assign: "<strong>Attribuer</strong> : cherchez un utilisateur par nom ou e-mail et donnez-lui une place. C'est immédiat.",
          revoke: "<strong>Retirer</strong> : l'apprenant perd l'accès tout de suite et la place redevient libre.",
          add: "<strong>Ajouter des places</strong> : agrandit l'achat.",
          delete: "<strong>Supprimer cette place</strong>, sur une place libre : vous avez une place de moins, et Labinux vous rembourse les jours restants par un avoir. Pour supprimer un achat annulé, ouvrez le menu de sa ligne."
        },
        nextSteps: {
          organizations: {
            title: "Organisations",
            description: "Quand un forfait d'organisation couvre les apprenants à la place"
          },
          subscription: {
            title: "Abonnement et forfaits",
            description: "Votre propre forfait et ce qu'il permet"
          }
        }
      }
    },

    scenarios: {
      gettingStarted: {
        title: "Premiers pas avec les labs",
        intro: "Un lab est un exercice guidé : une vraie machine Linux d'un côté, les consignes de l'autre, et un bouton [[Vérifier]] qui contrôle votre travail étape après étape. Cette page suit un lab du catalogue jusqu'à votre historique.",
        open: "Ouvrir Mes labs",
        catalogue: {
          title: "La page Mes labs",
          description: "Ouvrez Mes labs. En haut, le lab que vous avez commencé, avec l'étape où vous en êtes. Ensuite viennent les labs de votre classe, rangés par cours, puis les labs ouverts à tous. Un champ de recherche et des filtres (À faire, En cours, Terminés) aident à en retrouver un.",
          shot: "La page Mes labs : le lab en cours, puis les labs de la classe par cours, chacun avec son état et son bouton.",
          card: "Chaque ligne dit où vous en êtes, le nombre d'étapes, la durée estimée et la date à laquelle rendre le lab. Un clic sur le nom d'un cours le replie.",
          language: "Un lab proposé en plusieurs langues affiche un sélecteur [[Langue]]. Choisissez avant de commencer : la machine est construite dans cette langue et ne peut pas être reconstruite ensuite.",
          unavailable: "Un lab que vous ne pouvez pas commencer pour l'instant n'a pas de bouton. Sa ligne dit pourquoi, et ce qui débloquerait la situation."
        },
        launch: {
          title: "Commencer un lab",
          description: "Cliquez sur [[Commencer]]. Un écran de préparation suit les trois phases : création de votre terminal, installation et configuration de l'environnement, préparation de la première étape. Cela prend en général moins d'une minute ; [[Annuler]] reste disponible si vous changez d'avis.",
          budget: "Une session de lab est une session terminal : elle compte sur le même budget CPU et RAM que les sessions que vous créez à la main, et apparaît dans Mes machines.",
          existing: "Un lab commencé affiche [[Reprendre]]. Un lab terminé affiche [[Revoir]], et son menu ⋮ propose [[Refaire le lab]]."
        },
        player: {
          title: "Le lecteur",
          description: "Une fois prêt, vous arrivez sur le lecteur : le terminal à gauche, le panneau d'étape à droite, et une séparation redimensionnable entre les deux.",
          shot: "Le lecteur : le terminal à gauche avec ses boutons Arrêter et Détruire, le panneau d'étape à droite avec Vérifier et Réinitialiser l'étape, les points de progression en bas, et le bouton Briefing du lab dans la barre du haut.",
          briefing: "[[Briefing du lab]], dans la barre du haut, rouvre l'introduction du lab.",
          terminal: "Le terminal se comporte comme une session seule : état de connexion, temps restant, [[Arrêter]] (sessions persistantes seulement) et [[Détruire]]. En dessous, l'historique des commandes, et les flags trouvés quand le lab en utilise.",
          panel: "Le panneau d'étape affiche les consignes de l'étape en cours. Un clic sur une commande des consignes la colle dans le terminal. En bas, un point par étape montre où vous en êtes.",
          abandon: "[[Abandonner la tentative]], en haut à droite, met fin à l'exécution pour de bon, après confirmation. La session reste dans votre historique comme Abandonnée."
        },
        stepTypes: {
          title: "Les quatre types d'étape",
          terminal: {
            name: "Terminal",
            text: "Faites quelque chose dans la machine, puis cliquez sur [[Vérifier]]. Un script contrôle le résultat ; si ce n’est pas encore bon, le panneau le dit et vous réessayez."
          },
          info: {
            name: "Lecture",
            text: "Du texte seulement, pas d'exercice. Cliquez sur [[J'ai lu, suivant]] pour avancer."
          },
          flag: {
            name: "Flag",
            text: "L’étape demande une réponse : un jeton caché dans la machine, ou un mot à trouver. Tapez-le, puis [[Soumettre]]."
          },
          quiz: {
            name: "Quiz",
            text: "Une ou plusieurs questions. Répondez à toutes, puis [[Valider mes réponses]]. Selon le lab, vous voyez soit seulement votre score, soit les bonnes réponses avec une explication. Dans le second cas, [[Refaire le quiz]] vous permet de recommencer ; dans le premier, vos réponses sont définitives."
          }
        },
        stuck: {
          title: "Quand vous êtes bloqué",
          hints: {
            name: "Les indices",
            text: "Ils se révèlent un niveau à la fois avec [[Afficher l'indice]]. Votre formateur voit combien d'indices vous avez utilisés."
          },
          reset: {
            name: "Réinitialiser l'étape",
            text: "[[Réinitialiser l'étape]] reconstruit la machine pour l'étape en cours seulement, en gardant ce que les étapes précédentes ont fait. Utile quand vous avez supprimé un fichier ou cassé un service."
          },
          preparing: {
            name: "Une préparation qui échoue",
            text: "Ce n'est pas une énigme : cliquez sur [[Relancer la préparation]]. Si l'échec persiste, prévenez votre formateur."
          }
        },
        endings: {
          title: "Comment une exécution se termine",
          completed: {
            name: "Terminée",
            text: "Après la dernière étape, le panneau affiche vos résultats : étapes accomplies et temps passé."
          },
          abandoned: {
            name: "Abandonnée",
            text: "Vous avez cliqué sur [[Abandonner la tentative]], dans le lecteur ou dans votre historique."
          },
          expired: {
            name: "Expirée",
            text: "Le terminal a atteint sa durée limite avant la dernière étape. Relancez le lab pour recommencer."
          }
        },
        history: {
          title: "Vos essais précédents",
          description: "Chaque lab n'apparaît qu'une fois, avec l'essai à reprendre ou, sinon, le dernier terminé et sa note. Son menu ⋮ affiche vos essais précédents. Les labs qui ne vous sont plus proposés restent en bas de la page, avec vos résultats.",
          resume: "[[Reprendre]] rouvre le lecteur d'une exécution active.",
          review: "[[Revoir]] ouvre une exécution terminée en lecture seule : le terminal n'est plus là, mais les étapes et votre historique de commandes y sont toujours."
        },
        nextSteps: {
          terminals: "comment fonctionne le terminal sous un lab",
          managing: "où une session de lab apparaît parmi vos autres sessions",
          creation: "pour les formateurs, concevoir vos propres labs"
        }
      },

      creation: {
        title: "Créer des labs",
        intro: "En tant que formateur, vous concevez vos labs dans l'Éditeur de labs : un nœud lab, des étapes enchaînées l'une après l'autre, et pour chaque étape le texte que l'apprenant lit et les scripts qui la préparent et la vérifient. Cette page parcourt l'éditeur et les outils d'import, d'archivage et de santé autour de lui.",
        access: {
          title: "Qui peut ouvrir l'éditeur",
          description: "Labs › Éditeur de labs est accessible aux intervenants, responsables et propriétaires d'une organisation, aux personnes qui gèrent une classe, et aux administrateurs de la plateforme. Un apprenant qui suit le lien est renvoyé vers ses sessions.",
          shot: "Le catalogue vu par un formateur : les labs de l'organisation, prêts à lancer, avec le sélecteur de langue sur celui qui est multilingue."
        },
        layout: {
          title: "L'éditeur en un coup d'œil",
          description: "La page a trois colonnes. À gauche, le plan : une carte qui résume le lab (cliquez-la pour ouvrir ses réglages), puis les étapes en liste numérotée. Au centre, l'étape choisie, modifiée sur place : son titre, ses onglets, et à côté du Markdown, ce que lira l'apprenant. À droite, les contrôles, les réglages du lab en clair et les classes auxquelles il est assigné ; sur un écran étroit, cette colonne se replie en icônes.",
          header: "La barre du haut contient le sélecteur de lab (vos labs d'abord, puis ceux de la plateforme), Créer un lab, l'organisation, si le lab est prêt à jouer, si l'étape ouverte est enregistrée, Importer (une archive KillerCoda, un fichier JSON, ou Créer avec l'IA), Exporter, Améliorer avec l'IA, un menu ⋯ avec copie, archivage et suppression, et Jouer comme apprenant.",
          readOnly: "Un lab que vous ne pouvez pas modifier (un lab de la plateforme, ou celui d'une autre organisation) s'ouvre en lecture seule : ses étapes s'affichent telles que l'apprenant les lit, sans leurs scripts ni leurs réponses. Dupliquer dans mon organisation en crée une copie modifiable dans une de vos organisations ou classes, et l'ouvre.",
          shot: "L'éditeur sur un lab de l'organisation : le plan à gauche, l'étape ouverte au centre avec son Markdown et ce que lit l'apprenant, les contrôles repliés à droite.",
          machines: {
            description: "La page a trois colonnes. À gauche, les équipements du lab et leur schéma : ce panneau est replié quand le lab n'a qu'une machine. Au centre, un onglet par machine avec ses réglages : son nom, son template et ses scripts. À droite, une carte qui résume le lab (cliquez-la pour ouvrir ses réglages), la liste des étapes, et sous elle l'étape choisie, modifiée sur place : son titre, ses onglets, et à côté du Markdown, ce que lira l'apprenant. Tout à droite, des icônes ouvrent les contrôles, les réglages du lab, ses classes et la bibliothèque d'étapes.",
            shot: "L'éditeur sur un lab à une machine : les équipements repliés à gauche, les réglages de la machine au centre, la liste des étapes et l'étape ouverte à droite."
          }
        },
        scenario: {
          title: "Créer un lab",
          description: "Cliquez sur Créer un lab. Remplissez les onglets Général et Contenu, puis enregistrez : les autres onglets apparaissent ensuite.",
          general: "Général — nom, titre, difficulté, durée estimée, description, et Emplacement de création : une organisation, une de vos classes (le lab lui est alors attribué automatiquement), ou la plateforme pour les administrateurs.",
          content: "Contenu — des textes en Markdown : l'introduction affichée avant la première étape (le briefing), le texte de fin, les objectifs et les prérequis.",
          setup: "Installation — le script d'installation global, exécuté une fois à la création du terminal de l'apprenant, avant l'étape 1. Servez-vous-en pour installer des paquets et disposer des fichiers.",
          options: "Options — la taille de machine sur laquelle le lab tourne, le nom d'hôte et le type d'OS. On y trouve aussi les réglages du lab : les drapeaux CTF, les pièges de crash (tous les flags sont déployés au départ et un plantage remet la progression à zéro), et le droit pour l'apprenant de publier un port.",
          languages: "Langues, dans l'onglet Options — les langues dans lesquelles vous proposez le lab, et sa langue par défaut. Cocher une seconde langue active l'éditeur de traduction : un sélecteur de langue apparaît dans la barre du haut et dans chaque fenêtre, avec un indicateur de couverture, et vous traduisez titres et textes langue par langue. Les scripts sont communs à toutes les langues.",
          vocabulary: "Vocabulaire — les noms des objets auxquels un script fait référence (un fichier, un répertoire, un service), pour qu'un seul script fonctionne dans toutes les langues : traduisez les noms ici, pas les scripts.",
          messages: "Messages — les phrases qu'affichent les vérifications du lab, à relire et à traduire au même endroit.",
          machines: {
            setup: "Le script d'installation n'est pas dans cette fenêtre. Écrivez-le dans l'éditeur, sur l'onglet de la machine : le script du template sert à tous les labs qui l'utilisent, et Ce que ce lab ajoute à cette machine ne sert qu'à celui-ci.",
            options: "Options — le template de la machine principale, qui fixe sa distribution, sa taille et son nom d'hôte. On y trouve aussi les réglages du lab : les drapeaux CTF, les pièges de crash (tous les flags sont déployés au départ et un plantage remet la progression à zéro), le droit pour l'apprenant de publier un port, et celui de couper des câbles."
          }
        },
        ai: {
          title: "Écrire un lab avec votre IA",
          description: "Labinux n'appelle aucune IA : vous travaillez avec l'assistant de votre choix (ChatGPT, Claude, Le Chat…), par copier-coller. Importer › Créer avec l'IA ouvre une fenêtre en trois temps :",
          describe: "Décrire — ce que l'apprenant doit pratiquer, la langue du contenu, le niveau, un nombre d'étapes approximatif, les types d'étapes voulus et l'endroit où créer le lab. La langue des instructions données à votre IA se choisit à part.",
          prompt: "Copier le prompt — Labinux écrit un prompt complet : votre demande, le format JSON attendu, les règles des scripts, et les distributions, tailles et fonctionnalités réellement disponibles sur la plateforme. Copiez-le dans votre assistant.",
          answer: "Coller la réponse — collez-la telle quelle, même entourée de texte. Labinux compte les étapes reconnues, puis importe le lab par la même voie qu'un fichier JSON. Si l'import est refusé, chaque problème est listé, avec un prompt de correction prêt à copier pour votre assistant.",
          improve: "Améliorer avec l'IA, dans la barre du haut, fait de même sur le lab ouvert : décrivez le changement voulu, le prompt emporte l'export JSON du lab, et la réponse le met à jour sur place, après vous avoir montré les étapes ajoutées et retirées.",
          shotDescribe: "Créer avec l'IA, étape 1 : la demande, la langue, le niveau, les types d'étapes et l'organisation où créer le lab.",
          shotPrompt: "Étape 2 : le prompt écrit par Labinux, à copier dans l'assistant de votre choix."
        },
        steps: {
          title: "Ajouter des étapes",
          description: "Cliquez sur Ajouter une étape sous la liste et choisissez un type, ou survolez l'espace entre deux étapes et cliquez sur le + pour en insérer une. La nouvelle étape s'ouvre au centre ; elle est écrite quand vous l'enregistrez. Pour reprendre des étapes d'un autre lab — le vôtre, celui de votre organisation ou de la plateforme —, ouvrez l'onglet Bibliothèque d'étapes à droite : prévisualisez une étape, cochez-en une ou plusieurs, puis insérez-les après l'étape sélectionnée ou glissez-les dans la liste ; la copie garde leurs scripts. Il existe quatre types ; le type décide des onglets que l'étape affiche.",
          terminal: "Terminal — l'apprenant travaille dans la machine et clique sur Vérifier. Onglets : Consigne, Indices, Vérification, Préparation, Démonstration, Effets.",
          info: "Info — du texte à lire, rien à faire. Onglets : Consigne, Effets.",
          flag: "Flag — l'apprenant soumet une réponse. Onglets : Consigne, Indices, Préparation, Effets, plus le chemin et le niveau du flag.",
          quiz: "Quiz — des questions. Onglets : Consigne, Indices, Questions, Effets.",
          libraryShot: "La bibliothèque d'étapes : deux étapes de GameShell cochées, prêtes à être insérées après l'étape 1, et l'aperçu de l'une d'elles."
        },
        stepDialog: {
          title: "Remplir une étape",
          content: "Consigne — les consignes, en Markdown, avec à côté leur rendu tel que l'apprenant le verra ; le titre se modifie en haut de l'étape. Une commande marquée avec le marqueur exec de KillerCoda — la commande entre accents graves, immédiatement suivie du mot exec entre doubles accolades — devient cliquable dans le lecteur.",
          hints: "Indices — les indices progressifs, révélés niveau par niveau. Séparez les niveaux par des titres ### Indice 1, ### Indice 2 (ou ### Hint 1 en anglais) ; un texte d'indice sans titre est un niveau unique.",
          verify: "Vérification — un script shell exécuté dans le conteneur quand l'apprenant clique sur Vérifier. Le code de sortie 0 valide l'étape ; tout autre code le laisse dessus. Affichez ce que vous vérifiez : la sortie l'aide. Insérer un modèle ajoute une vérification toute faite (fichier présent, paquet installé, service démarré, port en écoute…), à adapter. Tester cette vérification exécute le script sur votre aperçu du lab, sans quitter l'éditeur ni faire avancer l'aperçu.",
          verifyShot: "L'onglet Vérification d'une étape terminal, avec le menu Insérer un modèle ouvert.",
          background: "Préparation — un script exécuté dans le conteneur quand l'apprenant arrive sur l'étape, en arrière-plan : démarrer un service, déposer un fichier, casser quelque chose exprès. Il est relancé si la machine de l'apprenant est reconstruite : voir Des scripts de préparation qui résistent à une reconstruction, plus bas.",
          foreground: "Démonstration — des commandes tapées dans le shell de l'apprenant quand il arrive sur l'étape, comme s'il les avait tapées. Restez court : il les voit défiler.",
          flag: "Étapes Flag — cochez A un drapeau et donnez un Chemin du drapeau : quand l'apprenant arrive sur l'étape, un jeton FLAG unique à sa session est écrit dans ce fichier du conteneur, et l'étape est validée quand il le soumet. Le niveau du drapeau est un nombre libre conservé avec l'étape.",
          questions: "Questions — pour un quiz : ajoutez des questions, choisissez un type (choix multiple, réponses multiples, vrai/faux, texte libre), marquez les bonnes options, donnez éventuellement des points et une explication. Afficher le retour après envoi fait passer le quiz du mode examen (score seul) au mode apprentissage (réponses et explications affichées).",
          effects: "Effets — un effet d'intro dessiné dans le terminal quand l'apprenant arrive sur l'étape, et un effet de sortie une fois qu'il la valide, chacun avec un court texte. Purement visuel."
        },
        setupScripts: {
          title: "Des scripts de préparation qui résistent à une reconstruction",
          description: "Le script d'arrière-plan d'une étape s'exécute avant qu'elle commence. Si la machine de l'apprenant doit être reconstruite — conteneur perdu, par exemple —, la préparation du lab est relancée, puis le script d'arrière-plan de chaque étape, de 1 à N, dans l'ordre. Chaque script doit donc garantir que tout ce dont son étape a besoin est en place, y compris ce que l'apprenant a construit aux étapes précédentes : créez ce qui manque, n'écrasez jamais l'existant. Le lancer deux fois ne doit rien casser.",
          earlierFile: {
            title: "Recréer ce qu'une étape précédente a produit",
            description: "À l'étape 1, l'apprenant a écrit /srv/app/app.conf. L'étape 2 en a besoin : ne le créez que s'il manque."
          },
          validAnswer: {
            title: "Accepter une autre bonne réponse",
            description: "L'étape 1 demandait un port. port=9090 vaut bien votre 8080. Vérifiez qu'un port valide est défini, pas qu'il est identique au vôtre : n'ajoutez votre valeur que si aucun port valide n'est défini, et gardez tout le reste du fichier. Le script de vérification de l'étape 1 doit accepter les mêmes écritures (espaces autour du =, espaces en fin de ligne)."
          },
          service: {
            title: "Installer et démarrer, seulement si nécessaire (Debian/Ubuntu)",
            description: "Testez avant d'agir : sautez l'installation si le paquet est déjà là, et ne démarrez le service que s'il ne tourne pas. Rafraîchissez d'abord la liste des paquets : elle est vide sur une image neuve."
          },
          brokenOnPurpose: {
            title: "Les étapes qui cassent quelque chose exprès",
            description: "Une étape qui casse quelque chose pour que l'apprenant le répare est elle aussi rejouée lors d'une reconstruction : elle recasse ce qu'il avait réparé. Si une étape ultérieure compte sur cette réparation, le script de préparation de l'étape qui suit celle qui casse doit la refaire quand c'est encore cassé. Testez le symptôme, pas votre propre correctif : vérifiez que le service répond, pas que votre ligne de configuration exacte est présente — la réparation de l'apprenant peut être juste tout en différant de la vôtre."
          }
        },
        chaining: {
          title: "Enchaîner les étapes et enregistrer",
          description: "Les étapes se jouent dans l'ordre de la liste. Glissez une étape ailleurs, ou utilisez les flèches qui apparaissent au survol (Alt+Haut et Alt+Bas au clavier) : le nouvel ordre est enregistré aussitôt. Les modifications d'une étape s'enregistrent avec son bouton Enregistrer ; la barre du haut signale ce qui n'est pas enregistré, et l'éditeur demande avant de quitter une étape modifiée.",
          reorder: "Dupliquer et Supprimer sont dans le menu ⋯ de l'étape. Supprimer une étape referme le trou : les suivantes remontent."
        },
        preview: {
          title: "Le jouer comme apprenant",
          description: "Jouer comme apprenant provisionne un vrai terminal (il compte sur votre propre limite de sessions) et ouvre le lecteur exactement comme un apprenant le voit. Parcourez les étapes, puis détruisez la session. Les modifications faites pendant qu'une exécution est en cours ne changent pas cette exécution : lancez un nouvel aperçu."
        },
        importExport: {
          title: "Importer et exporter",
          description: "Le menu Importer de l'éditeur, comme l'onglet Labs d'une organisation ou d'une classe, accepte deux formats :",
          killercoda: "Importer KillerCoda — une archive .zip ou .tar.gz (10 Mo max) organisée comme un scénario KillerCoda : un index.json, un répertoire par étape avec son texte et ses scripts, des ressources. Les indices écrits avec des titres ### Indice n deviennent des niveaux d'indice ; un extensions.json facultatif par étape déclare le type d'étape et les questions de quiz.",
          json: "Importer JSON — un fichier .json (5 Mo max) exporté de Labinux avec Exporter en JSON. Il doit contenir un titre et des étapes. Importer un lab qui existe déjà dans l'organisation le met à jour.",
          export: "Exporter en JSON et Exporter Archive KillerCoda, dans le menu ⋮ de l'éditeur et sur l'onglet Labs de l'organisation, téléchargent le lab dans l'un ou l'autre format : pour le sauvegarder, le déplacer vers une autre organisation, ou le modifier dans un éditeur de texte."
        },
        archive: {
          title: "Archiver un lab",
          description: "Archiver, dans le menu ⋮ de l'éditeur ou sur l'onglet Labs, retire un lab sans le supprimer : il n'est plus proposé aux apprenants, ni attribuable, ni lançable, mais les résultats passés le gardent dans leur historique et les exécutions en cours se terminent normalement. Restaurer le ramène à tout moment. Supprimer, sur l'onglet Labs, l'efface définitivement."
        },
        health: {
          title: "Santé des labs",
          description: "Les administrateurs de la plateforme disposent d'une page Administration › Santé des labs qui liste ce qu'un lab promet et ne peut pas tenir : une langue déclarée mais non proposée, une étape sans moyen de la franchir. Rien de cela n'est signalé aux apprenants ; si un de vos labs se comporte bizarrement, demandez à votre administrateur de le vérifier."
        },
        nextSteps: {
          gettingStarted: "Ce que voit l'apprenant : catalogue, lecteur, historique.",
          classes: "Attribuer des labs à une classe et suivre les apprenants en direct."
        }
      }
    }
  }
};
