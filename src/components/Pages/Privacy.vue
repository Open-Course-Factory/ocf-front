<template>
  <div class="legal-page">
    <div class="container">
      <div class="legal-header">
        <h1>{{ t('privacy.title') }}</h1>
        <p class="last-updated">{{ t('privacy.lastUpdated') }}: {{ t('privacy.updateDate') }}</p>
      </div>

      <div class="legal-content">
        <!-- Data Controller -->
        <section class="legal-section">
          <h2>{{ t('privacy.dataController.title') }}</h2>
          <div class="info-block">
            <p><strong>{{ t('privacy.dataController.publisher') }}:</strong> {{ COMPANY.name }} — {{ COMPANY.legalForm }}, {{ COMPANY.address }}</p>
            <p><strong>{{ t('privacy.dataController.website') }}:</strong> <a :href="COMPANY.website" target="_blank" rel="noopener noreferrer">{{ COMPANY.website }}</a></p>
            <p><strong>{{ t('privacy.dataController.email') }}:</strong> <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a></p>
            <p><strong>{{ t('privacy.dataController.director') }}:</strong> {{ COMPANY.publicationDirector }}</p>
          </div>
        </section>

        <!-- Data We Collect -->
        <section class="legal-section">
          <h2>{{ t('privacy.dataCollected.title') }}</h2>
          <div class="info-block">
            <ul>
              <li>{{ t('privacy.dataCollected.account') }}</li>
              <li>{{ t('privacy.dataCollected.terminal') }}</li>
              <li>{{ t('privacy.dataCollected.commandHistory') }}</li>
              <li>{{ t('privacy.dataCollected.usage') }}</li>
              <li>{{ t('privacy.dataCollected.billing') }}</li>
            </ul>
          </div>
        </section>

        <!-- Why We Collect It -->
        <section class="legal-section">
          <h2>{{ t('privacy.purposes.title') }}</h2>
          <div class="info-block">
            <ul>
              <li>{{ t('privacy.purposes.account') }}</li>
              <li>{{ t('privacy.purposes.terminal') }}</li>
              <li>{{ t('privacy.purposes.commandHistory') }}</li>
              <li>{{ t('privacy.purposes.usage') }}</li>
              <li>{{ t('privacy.purposes.billing') }}</li>
            </ul>
          </div>
        </section>

        <!-- Legal Basis -->
        <section class="legal-section">
          <h2>{{ t('privacy.legalBasis.title') }}</h2>
          <div class="info-block">
            <ul>
              <li>{{ t('privacy.legalBasis.contract') }}</li>
              <li>{{ t('privacy.legalBasis.legitimateInterest') }}</li>
              <li>{{ t('privacy.legalBasis.consent') }}</li>
            </ul>
          </div>
        </section>

        <!-- Command History Recording -->
        <section class="legal-section">
          <h2>{{ t('privacy.commandHistory.title') }}</h2>
          <div class="info-block">
            <p>{{ t('privacy.commandHistory.captured') }}</p>
            <p>{{ t('privacy.commandHistory.notCaptured') }}</p>
            <p>{{ t('privacy.commandHistory.access') }}</p>
            <p>{{ t('privacy.commandHistory.retention') }}</p>
            <p>{{ t('privacy.commandHistory.control') }}</p>
          </div>
        </section>

        <!-- Internet access of local machines, through the relays -->
        <section class="legal-section">
          <h2>{{ t('privacy.machineInternet.title') }}</h2>
          <div class="info-block">
            <p>{{ t('privacy.machineInternet.relay') }}</p>
            <p>{{ t('privacy.machineInternet.logged') }}</p>
            <p>{{ t('privacy.machineInternet.purpose') }}</p>
            <p>{{ t('privacy.machineInternet.retention') }}</p>
            <p>{{ t('privacy.machineInternet.organizationRelay') }}</p>
          </div>
        </section>

        <!-- Public challenges: the mailing list, runs without an account, statistics -->
        <section class="legal-section" data-testid="privacy-challenges">
          <h2>{{ t('privacy.challenges.title') }}</h2>
          <div class="info-block">
            <p><strong>{{ t('privacy.challenges.mailingList.title') }}</strong></p>
            <ul>
              <li>{{ t('privacy.challenges.mailingList.data') }}</li>
              <li>{{ t('privacy.challenges.mailingList.purpose') }}</li>
              <li>{{ t('privacy.challenges.mailingList.basis') }}</li>
              <li>{{ t('privacy.challenges.mailingList.unconfirmed') }}</li>
              <li>{{ t('privacy.challenges.mailingList.unsubscribe') }}</li>
            </ul>
            <p><strong>{{ t('privacy.challenges.guestRuns.title') }}</strong></p>
            <ul>
              <li>{{ t('privacy.challenges.guestRuns.data') }}</li>
              <li>{{ t('privacy.challenges.guestRuns.noIp') }}</li>
              <li>{{ t('privacy.challenges.guestRuns.retention') }}</li>
            </ul>
            <p><strong>{{ t('privacy.challenges.stats.title') }}</strong></p>
            <ul>
              <li>{{ t('privacy.challenges.stats.counts') }}</li>
            </ul>
          </div>
        </section>

        <!-- Data Retention -->
        <section class="legal-section">
          <h2>{{ t('privacy.retention.title') }}</h2>
          <div class="info-block">
            <ul>
              <li>{{ t('privacy.retention.account') }}</li>
              <li>{{ t('privacy.retention.terminal') }}</li>
              <li>{{ t('privacy.retention.commandHistory') }}</li>
              <li>{{ t('privacy.retention.relayConnections') }}</li>
              <li>{{ t('privacy.retention.billing') }}</li>
              <li>{{ t('privacy.retention.usage') }}</li>
            </ul>
          </div>
        </section>

        <!-- Your Rights -->
        <section class="legal-section">
          <h2>{{ t('privacy.rights.title') }}</h2>
          <div class="info-block">
            <ul>
              <li>{{ t('privacy.rights.access') }}</li>
              <li>{{ t('privacy.rights.rectification') }}</li>
              <li>{{ t('privacy.rights.erasure') }}</li>
              <li>{{ t('privacy.rights.portability') }}</li>
              <li>{{ t('privacy.rights.object') }}</li>
              <li>{{ t('privacy.rights.complaint') }}</li>
            </ul>
          </div>
        </section>

        <!-- Data Security -->
        <section class="legal-section">
          <h2>{{ t('privacy.security.title') }}</h2>
          <div class="info-block">
            <ul>
              <li>{{ t('privacy.security.encryption') }}</li>
              <li>{{ t('privacy.security.hashing') }}</li>
              <li>{{ t('privacy.security.hosting') }}</li>
              <li>{{ t('privacy.security.accessControls') }}</li>
            </ul>
          </div>
        </section>

        <!-- Contact -->
        <section class="legal-section">
          <h2>{{ t('privacy.contact.title') }}</h2>
          <div class="info-block">
            <p>{{ t('privacy.contact.exerciseRights') }}: <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a></p>
            <p><strong>{{ t('privacy.contact.controller') }}:</strong> {{ COMPANY.name }}, {{ COMPANY.publicationDirector }}</p>
            <p><strong>{{ t('privacy.contact.authority') }}:</strong> CNIL — <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">www.cnil.fr</a></p>
          </div>
        </section>
      </div>

      <div class="legal-footer">
        <a :href="COMPANY.website" class="back-link">
          <ArrowLeft :size="16" aria-hidden="true" /> {{ t('privacy.backToHome') }}
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'
import { SUPPORT_EMAIL } from '../../config/contact'
import { COMPANY } from '../../config/company'

const { t } = useTranslations({
  en: {
    privacy: {
      title: 'Privacy Policy',
      lastUpdated: 'Last updated',
      updateDate: 'December 2026',

      dataController: {
        title: 'Data Controller',
        publisher: 'Publisher',
        website: 'Website',
        email: 'Email',
        director: 'Data Protection Contact'
      },

      dataCollected: {
        title: 'Data We Collect',
        account: 'Account data (email, username) for account creation and authentication',
        terminal: 'Terminal session data (session IDs, connection times, instance types) for service delivery',
        commandHistory: 'Command history and lab progress (steps, time, attempts) for pedagogical follow-up, self-review and platform security',
        usage: 'Usage metrics (anonymized) for service improvement',
        billing: 'Billing data (processed via Stripe) for subscription management'
      },

      purposes: {
        title: 'Why We Collect It',
        account: 'Account data: service operation and authentication',
        terminal: 'Terminal sessions: delivering the training platform',
        commandHistory: 'Command history and progress: enabling learners to review their work, instructors to follow it and give feedback, and us to investigate misuse of the platform',
        usage: 'Usage metrics: improving the platform',
        billing: 'Billing: subscription and payment processing'
      },

      legalBasis: {
        title: 'Legal Basis (RGPD Art. 6)',
        contract: 'Contract (Art. 6.1.b): account data and billing — necessary for providing the service',
        legitimateInterest: 'Legitimate interest (Art. 6.1.f): command history, lab progress and live supervision (pedagogical follow-up and platform security), anonymized usage metrics and security logs',
        consent: 'Consent (Art. 6.1.a): the challenges\' mailing list, confirmed from the link in the email we send you'
      },

      commandHistory: {
        title: 'Command History Recording',
        captured: 'What is captured: terminal commands you type during sessions.',
        notCaptured: 'What is NOT captured: passwords and tokens are redacted when possible, but you should avoid typing secrets directly in the terminal.',
        access: 'Who can see it: you (the learner), platform administrators and, if applicable, your instructor. An instructor supervising your session sees it live: an indicator tells you so, and keystrokes are not stored by this supervision.',
        retention: 'Retention: 7 to 365 days depending on your subscription plan.',
        control: 'Your control: you can export your command history or request deletion at any time.'
      },

      machineInternet: {
        title: 'Internet Access of Machines in Your Browser',
        relay: 'A lab can give internet access to a local machine, a machine that runs in your browser. Its traffic then goes through a relay run by Solution Libre or by your organization.',
        logged: 'The relay logs each connection: your account, your session, your organization, your IP address and port, the name, IP address and port of the destination, the time, the bytes exchanged, and whether the connection was allowed.',
        purpose: 'The platform uses these logs for its security and to answer legal requests from the authorities.',
        retention: 'The platform keeps these logs for one year, then deletes them.',
        organizationRelay: 'When your organization runs its own relay, that relay sends its logs to the platform, which keeps them under the same rule.'
      },

      challenges: {
        title: 'Public challenges',
        mailingList: {
          title: 'The challenges\' mailing list',
          data: 'What we keep: your email address, your language, and the times you chose to keep.',
          purpose: 'Why: to send you the weekly challenge email.',
          basis: 'Legal basis: your consent. You confirm it with the link in the email we send you after you sign up.',
          unconfirmed: 'We delete an address that is not confirmed within 7 days.',
          unsubscribe: 'Every email has an unsubscribe link: it deletes your address and the times you kept, at once.'
        },
        guestRuns: {
          title: 'Challenges taken without an account',
          data: 'What we keep: an anonymous id for each run, the device class (computer, phone or tablet), the time of each step and the hints used.',
          noIp: 'No IP address is stored with this data.',
          retention: 'We delete this data after 30 days.'
        },
        stats: {
          title: 'Challenge statistics',
          counts: 'We count views, starts, shares and device classes. These counts are anonymous and hold no personal data.'
        }
      },

      retention: {
        title: 'Data Retention',
        account: 'Account data: retained while your account is active, deleted within 30 days of account closure',
        terminal: 'Terminal sessions: session metadata retained for 90 days after session end',
        commandHistory: 'Command history: 7 to 365 days depending on subscription plan',
        relayConnections: 'Internet connections of machines in your browser: one year, then deleted',
        billing: 'Billing data: retained as required by French accounting law (10 years for invoices)',
        usage: 'Usage metrics: anonymized, retained indefinitely'
      },

      rights: {
        title: 'Your Rights (RGPD Art. 15-22)',
        access: 'Right of access (Art. 15): request a copy of your data',
        rectification: 'Right to rectification (Art. 16): correct inaccurate data',
        erasure: 'Right to erasure (Art. 17): request deletion of your data',
        portability: 'Right to data portability (Art. 20): receive your data in a structured format',
        object: 'Right to object (Art. 21): object to the processing of your data based on legitimate interest, for reasons relating to your situation',
        complaint: 'Right to lodge a complaint: with the CNIL (Commission Nationale de l\'Informatique et des Libertés)'
      },

      security: {
        title: 'Data Security',
        encryption: 'All data encrypted in transit (TLS/HTTPS)',
        hashing: 'API keys stored as SHA-256 hashes',
        hosting: 'Infrastructure hosted by Scaleway in France (EU), subject to RGPD',
        accessControls: 'Access controls and audit logging'
      },

      contact: {
        title: 'Contact',
        exerciseRights: 'To exercise your rights',
        controller: 'Data controller',
        authority: 'Supervisory authority'
      },

      backToHome: 'Back to Home'
    }
  },
  fr: {
    privacy: {
      title: 'Politique de confidentialité',
      lastUpdated: 'Dernière mise à jour',
      updateDate: 'Décembre 2026',

      dataController: {
        title: 'Responsable du traitement',
        publisher: 'Éditeur',
        website: 'Site web',
        email: 'Email',
        director: 'Contact protection des données'
      },

      dataCollected: {
        title: 'Données que nous collectons',
        account: 'Données de compte (email, nom d\'utilisateur) pour la création de compte et l\'authentification',
        terminal: 'Données de sessions terminal (identifiants de session, horaires de connexion, types d\'instance) pour la fourniture du service',
        commandHistory: 'Historique des commandes et progression dans les labs (étapes, temps, tentatives) pour le suivi pédagogique, l\'auto-évaluation et la sécurité de la plateforme',
        usage: 'Métriques d\'utilisation (anonymisées) pour l\'amélioration du service',
        billing: 'Données de facturation (traitées via Stripe) pour la gestion des abonnements'
      },

      purposes: {
        title: 'Pourquoi nous collectons ces données',
        account: 'Données de compte : fonctionnement du service et authentification',
        terminal: 'Sessions terminal : fourniture de la plateforme de formation',
        commandHistory: 'Historique des commandes et progression : permettre aux apprenants de revoir leur travail, aux encadrants de le suivre et de faire un retour, et à nous d\'enquêter sur un usage abusif de la plateforme',
        usage: 'Métriques d\'utilisation : amélioration de la plateforme',
        billing: 'Facturation : gestion des abonnements et traitement des paiements'
      },

      legalBasis: {
        title: 'Base légale (RGPD Art. 6)',
        contract: 'Contrat (Art. 6.1.b) : données de compte et facturation — nécessaires à la fourniture du service',
        legitimateInterest: 'Intérêt légitime (Art. 6.1.f) : historique des commandes, progression dans les labs et supervision en direct (suivi pédagogique et sécurité de la plateforme), métriques d\'utilisation anonymisées et journaux de sécurité',
        consent: 'Consentement (Art. 6.1.a) : la liste de diffusion des défis, que vous confirmez par le lien de l\'e-mail que nous vous envoyons'
      },

      commandHistory: {
        title: 'Enregistrement de l\'historique des commandes',
        captured: 'Ce qui est capturé : les commandes terminal que vous saisissez pendant vos sessions.',
        notCaptured: 'Ce qui n\'est PAS capturé : les mots de passe et tokens sont masqués dans la mesure du possible, mais vous devez éviter de saisir des secrets directement dans le terminal.',
        access: 'Qui peut le consulter : vous (l\'apprenant), les administrateurs de la plateforme et, le cas échéant, votre encadrant. Un encadrant qui supervise votre session la voit en direct : un indicateur vous en informe, et cette supervision ne stocke pas les frappes.',
        retention: 'Conservation : de 7 à 365 jours selon votre plan d\'abonnement.',
        control: 'Votre contrôle : vous pouvez exporter votre historique de commandes ou demander sa suppression à tout moment.'
      },

      machineInternet: {
        title: 'Accès à Internet des machines dans votre navigateur',
        relay: 'Un lab peut donner accès à Internet à une machine locale, c\'est-à-dire une machine qui tourne dans votre navigateur. Son trafic passe alors par un relais, géré par Solution Libre ou par votre organisation.',
        logged: 'Le relais enregistre chaque connexion : votre compte, votre session, votre organisation, votre adresse IP et votre port, le nom, l\'adresse IP et le port de la destination, l\'heure, le nombre d\'octets échangés, et si la connexion a été autorisée.',
        purpose: 'La plateforme utilise ces enregistrements pour sa sécurité et pour répondre aux demandes légales des autorités.',
        retention: 'La plateforme conserve ces enregistrements un an, puis les supprime.',
        organizationRelay: 'Quand votre organisation gère son propre relais, ce relais envoie ses enregistrements à la plateforme, qui les conserve selon la même règle.'
      },

      challenges: {
        title: 'Les défis publics',
        mailingList: {
          title: 'La liste de diffusion des défis',
          data: 'Ce que nous gardons : votre adresse e-mail, votre langue et les temps que vous avez choisi de garder.',
          purpose: 'Pourquoi : vous envoyer chaque semaine l\'e-mail du nouveau défi.',
          basis: 'Base légale : votre consentement. Vous le confirmez avec le lien de l\'e-mail que nous vous envoyons après votre inscription.',
          unconfirmed: 'Nous supprimons une adresse qui n\'est pas confirmée dans les 7 jours.',
          unsubscribe: 'Chaque e-mail contient un lien de désinscription : il supprime en une fois votre adresse et les temps que vous avez gardés.'
        },
        guestRuns: {
          title: 'Les défis faits sans compte',
          data: 'Ce que nous gardons : un identifiant anonyme pour chaque défi lancé, le type d\'appareil (ordinateur, téléphone ou tablette), le temps de chaque étape et les indices utilisés.',
          noIp: 'Aucune adresse IP n\'est enregistrée avec ces données.',
          retention: 'Nous supprimons ces données au bout de 30 jours.'
        },
        stats: {
          title: 'Les statistiques des défis',
          counts: 'Nous comptons les visites, les défis lancés, les partages et les types d\'appareil. Ces chiffres sont anonymes et ne contiennent aucune donnée personnelle.'
        }
      },

      retention: {
        title: 'Conservation des données',
        account: 'Données de compte : conservées tant que votre compte est actif, supprimées dans les 30 jours suivant la fermeture du compte',
        terminal: 'Sessions terminal : métadonnées de session conservées 90 jours après la fin de la session',
        commandHistory: 'Historique des commandes : de 7 à 365 jours selon le plan d\'abonnement',
        relayConnections: 'Connexions à Internet des machines dans votre navigateur : un an, puis suppression',
        billing: 'Données de facturation : conservées conformément à la loi comptable française (10 ans pour les factures)',
        usage: 'Métriques d\'utilisation : anonymisées, conservées indéfiniment'
      },

      rights: {
        title: 'Vos droits (RGPD Art. 15-22)',
        access: 'Droit d\'accès (Art. 15) : demander une copie de vos données',
        rectification: 'Droit de rectification (Art. 16) : corriger des données inexactes',
        erasure: 'Droit à l\'effacement (Art. 17) : demander la suppression de vos données',
        portability: 'Droit à la portabilité (Art. 20) : recevoir vos données dans un format structuré',
        object: 'Droit d\'opposition (Art. 21) : vous opposer au traitement de vos données fondé sur l\'intérêt légitime, pour des raisons tenant à votre situation',
        complaint: 'Droit de déposer une réclamation : auprès de la CNIL (Commission Nationale de l\'Informatique et des Libertés)'
      },

      security: {
        title: 'Sécurité des données',
        encryption: 'Toutes les données sont chiffrées en transit (TLS/HTTPS)',
        hashing: 'Les clés API sont stockées sous forme de hachages SHA-256',
        hosting: 'Infrastructure hébergée par Scaleway en France (UE), soumise au RGPD',
        accessControls: 'Contrôles d\'accès et journalisation des audits'
      },

      contact: {
        title: 'Contact',
        exerciseRights: 'Pour exercer vos droits',
        controller: 'Responsable du traitement',
        authority: 'Autorité de contrôle'
      },

      backToHome: 'Retour à l\'accueil'
    }
  }
})
</script>

<style scoped>
.legal-page {
  min-height: 100vh;
  background: var(--color-bg-primary);
  padding: 60px 20px 40px;
}

.container {
  max-width: 900px;
  margin: 0 auto;
}

.legal-header {
  margin-bottom: 50px;
  text-align: center;
  padding-bottom: 30px;
  border-bottom: 2px solid var(--color-border-light);
}

.legal-header h1 {
  font-size: 2.5rem;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 15px;
}

.last-updated {
  font-size: 0.95rem;
  color: var(--color-text-muted);
  font-style: italic;
}

.legal-content {
  margin-bottom: 50px;
}

.legal-section {
  margin-bottom: 45px;
  padding: 35px;
  background: var(--color-bg-secondary);
  border-radius: var(--border-radius-lg);
  border: 1px solid var(--color-border-light);
  transition: all 0.3s ease;
}

.legal-section:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--color-primary);
}

.legal-section h2 {
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.legal-section h2::before {
  content: '';
  width: 4px;
  height: 28px;
  background: linear-gradient(180deg, var(--color-primary), var(--color-purple));
  border-radius: 2px;
}

.info-block {
  color: var(--color-text-secondary);
  line-height: 1.8;
}

.info-block p {
  margin-bottom: 15px;
}

.info-block strong {
  color: var(--color-text-primary);
  font-weight: 600;
}

.info-block a {
  color: var(--color-primary);
  text-decoration: none;
  transition: opacity 0.3s ease;
}

.info-block a:hover {
  opacity: 0.8;
  text-decoration: underline;
}

.info-block ul {
  list-style: none;
  padding: 0;
  margin: 20px 0;
}

.info-block ul li {
  padding: 12px 0 12px 30px;
  position: relative;
  border-bottom: 1px solid var(--color-border-light);
}

.info-block ul li:last-child {
  border-bottom: none;
}

.info-block ul li::before {
  content: '\2022';
  position: absolute;
  left: 10px;
  color: var(--color-primary);
  font-size: 1.3rem;
  line-height: 1.6;
}

.legal-footer {
  text-align: center;
  padding-top: 30px;
  border-top: 1px solid var(--color-border-light);
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 28px;
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  text-decoration: none;
  border-radius: var(--border-radius-md);
  border: 1px solid var(--color-border-medium);
  transition: all 0.3s ease;
  font-weight: 500;
}

.back-link:hover {
  background: var(--color-primary);
  color: var(--color-white);
  border-color: var(--color-primary);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

/* Responsive Design */
@media (max-width: 768px) {
  .legal-page {
    padding: 40px 15px 30px;
  }

  .legal-header h1 {
    font-size: 2rem;
  }

  .legal-section {
    padding: 25px 20px;
    margin-bottom: 30px;
  }

  .legal-section h2 {
    font-size: 1.4rem;
  }
}

@media (max-width: 480px) {
  .legal-header h1 {
    font-size: 1.75rem;
  }

  .legal-section h2 {
    font-size: 1.25rem;
  }

  .legal-section {
    padding: 20px 15px;
  }
}
</style>
