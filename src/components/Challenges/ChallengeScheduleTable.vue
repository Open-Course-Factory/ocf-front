<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * One section of the challenges' schedule (coming, this week's, past): when
 * each challenge opens, when its e-mail leaves, what a coming one still lacks,
 * and its actions. The rules come from challengeSchedule.ts; this only words them.
 */
-->

<template>
  <div class="ocf-challenge-admin-scroll">
    <table class="ocf-data-table">
      <thead>
        <tr>
          <th>{{ t('challengeSchedule.challenge') }}</th>
          <th>{{ t('challengeSchedule.opening') }}</th>
          <th>{{ t('challengeSchedule.mail') }}</th>
          <th v-if="section === 'upcoming'">{{ t('challengeSchedule.readiness') }}</th>
          <th>{{ t('challengeSchedule.actions') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="{ challenge, mail, warnings } in rows" :key="challenge.id" :data-testid="`challenge-schedule-row-${challenge.number}`">
          <td>#{{ challenge.number }} · {{ challengeText(challenge, 'title', locale) }}</td>
          <td data-testid="challenge-schedule-opens">
            {{ t(section === 'upcoming' ? 'challengeSchedule.opensOn' : 'challengeSchedule.openedOn', { date: dayAndTime(challenge.publish_at) }) }}
            <span v-if="section === 'upcoming'" class="ocf-challenge-admin-muted ocf-challenge-schedule-block">{{ fromNow(challenge.publish_at) }}</span>
          </td>
          <td data-testid="challenge-schedule-mail">{{ mailText(mail) }}</td>
          <td v-if="section === 'upcoming'" data-testid="challenge-schedule-readiness">
            <span v-if="warnings.length === 0" class="ocf-challenge-schedule-ready"><CircleCheck :size="16" aria-hidden="true" /> {{ t('challengeSchedule.ready') }}</span>
            <ul v-else class="ocf-challenge-schedule-warnings">
              <li v-for="warning in warnings" :key="warning.kind"><TriangleAlert :size="16" aria-hidden="true" /> {{ warningText(warning) }}</li>
            </ul>
          </td>
          <td>
            <div class="ocf-challenge-schedule-actions">
              <button class="btn btn-primary" data-testid="challenge-edit" @click="emit('edit', challenge)">
                <Pencil :size="16" aria-hidden="true" /> {{ t('challengeSchedule.edit') }}
              </button>
              <!-- A preview needs the administrator's session, which a sign-in
                   without "remember me" keeps in this tab alone: no new tab then. -->
              <a
                class="btn btn-secondary"
                data-testid="challenge-public-page"
                :href="publicPageHref(challenge.number)"
                :target="section === 'upcoming' ? undefined : '_blank'"
                rel="noopener"
              >
                <ExternalLink :size="16" aria-hidden="true" />
                {{ t(section === 'upcoming' ? 'challengeSchedule.previewChallenge' : 'challengeSchedule.publicPage') }}
              </a>
              <DropdownMenu :trigger-label="t('challengeSchedule.more')" data-testid="challenge-more">
                <button
                  v-if="scenarioConceptionEnabled"
                  class="ocf-dropdown-item"
                  data-testid="challenge-edit-scenario"
                  @click="router.push({ name: 'ScenarioEditor', query: { scenarioId: challenge.scenario_id } })"
                >
                  <Pencil :size="16" aria-hidden="true" /> {{ t('challengeSchedule.editScenario') }}
                </button>
                <button
                  v-if="scenarioConceptionEnabled && hasExpertLevel(challenge)"
                  class="ocf-dropdown-item"
                  data-testid="challenge-edit-expert-scenario"
                  @click="router.push({ name: 'ScenarioEditor', query: { scenarioId: challenge.expert_scenario_id } })"
                >
                  <Pencil :size="16" aria-hidden="true" /> {{ t('challengeSchedule.editExpertScenario') }}
                </button>
                <button class="ocf-dropdown-item" data-testid="challenge-mail-preview" @click="mailActions.get(challenge.id)?.openPreview()">
                  <MailOpen :size="16" aria-hidden="true" /> {{ t('challengeSchedule.mailPreview') }}
                </button>
                <button class="ocf-dropdown-item" data-testid="challenge-mail-send-to-me" @click="mailActions.get(challenge.id)?.sendToMe()">
                  <Send :size="16" aria-hidden="true" /> {{ t('challengeSchedule.mailToMe') }}
                </button>
                <button class="ocf-dropdown-item ocf-dropdown-item--danger" data-testid="challenge-delete" @click="emit('remove', challenge)">
                  <Trash2 :size="16" aria-hidden="true" /> {{ t('challengeSchedule.delete') }}
                </button>
              </DropdownMenu>
              <!-- Outside the menu: the preview must outlive it. -->
              <ChallengeMailActions :ref="(el) => keepMailActions(challenge.id, el)" :challenge-id="challenge.id" hide-buttons />
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { CircleCheck, ExternalLink, MailOpen, Pencil, Send, Trash2, TriangleAlert } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import { useTranslations } from '../../composables/useTranslations'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { formatDayAtTime, intlLocale } from '../../utils/formatters'
import { challengeText } from '../../services/domain/challenges/publicChallengeService'
import { hasExpertLevel, type MailPlan, type ReadinessWarning, type ScheduledChallenge, type ScheduleRow } from '../../services/domain/challenges/challengeSchedule'
import ChallengeMailActions from './ChallengeMailActions.vue'
import DropdownMenu from '../Common/DropdownMenu.vue'

const props = defineProps<{ rows: ScheduleRow[]; section: 'upcoming' | 'current' | 'past'; now: number }>()
const emit = defineEmits<{ edit: [challenge: ScheduledChallenge]; remove: [challenge: ScheduledChallenge] }>()

const router = useRouter()

type MailActions = InstanceType<typeof ChallengeMailActions>
const mailActions = new Map<string, MailActions>()
function keepMailActions(id: string, el: unknown) {
  if (el) mailActions.set(id, el as MailActions)
  else mailActions.delete(id)
}
// The editor's route needs this feature: without it, the button would only bounce.
const scenarioConceptionEnabled = useFeatureFlags().createReactiveFlag('scenario_conception')

const { t, locale } = useTranslations({
  en: {
    challengeSchedule: {
      challenge: 'Challenge',
      opening: 'Opening',
      mail: 'E-mail',
      readiness: 'Ready?',
      actions: 'Actions',
      opensOn: 'Opens automatically on {date}',
      openedOn: 'Opened on {date}',
      mails: {
        atOpening: 'Leaves as it opens',
        window: 'Leaves on {day}, between {from} and {to}',
        none: 'No e-mail: another challenge opens at the same time',
        blocked: 'No e-mail while the link key is missing',
        sent: 'Sent on {date}: {recipients}, {failed}',
        recipients: 'no recipient | 1 recipient | {n} recipients',
        failed: 'no address failed | 1 address failed | {n} addresses failed',
        sending: 'E-mail on its way',
        notSent: 'No e-mail sent'
      },
      ready: 'Ready',
      warnings: {
        noCardPicture: 'No theme picture: its cards use the default one',
        noExpertLevel: 'No Expert level',
        noEnglish: 'The English title or hook is missing',
        otherSlot: 'Not the same day or hour as the previous challenge',
        notAWeekLater: 'Opens the same day as the previous challenge | Opens 1 day after the previous challenge | Opens {n} days after the previous challenge',
        weekWithoutChallenge: 'A week goes by without a challenge before this one',
        noMail: 'Another challenge opens at the same time: only the higher number is mailed'
      },
      edit: 'Edit',
      editScenario: 'Edit the lab',
      editExpertScenario: 'Edit the expert lab',
      previewChallenge: 'Preview the challenge',
      publicPage: 'Public page',
      more: 'More actions',
      mailPreview: 'Preview the e-mail',
      mailToMe: 'Send me the e-mail',
      delete: 'Delete'
    }
  },
  fr: {
    challengeSchedule: {
      challenge: 'Défi',
      opening: 'Ouverture',
      mail: 'E-mail',
      readiness: 'Prêt ?',
      actions: 'Actions',
      opensOn: 'Ouvre automatiquement le {date}',
      openedOn: 'Ouvert le {date}',
      mails: {
        atOpening: 'Part à l\'ouverture',
        window: 'Part le {day}, entre {from} et {to}',
        none: 'Pas d\'e-mail : un autre défi ouvre au même moment',
        blocked: 'Pas d\'e-mail tant que la clé des liens manque',
        sent: 'Parti le {date} : {recipients}, {failed}',
        recipients: 'aucun destinataire | 1 destinataire | {n} destinataires',
        failed: 'aucune adresse en échec | 1 adresse en échec | {n} adresses en échec',
        sending: 'E-mail en cours d\'envoi',
        notSent: 'Pas d\'e-mail envoyé'
      },
      ready: 'Prêt',
      warnings: {
        noCardPicture: 'Pas d\'image de thème : ses cartes prennent l\'image par défaut',
        noExpertLevel: 'Pas de niveau Expert',
        noEnglish: 'Il manque le titre ou l\'accroche en anglais',
        otherSlot: 'Il ne sort pas le même jour ou à la même heure que le défi précédent',
        notAWeekLater: 'Il sort le même jour que le défi précédent | Il sort 1 jour après le défi précédent | Il sort {n} jours après le défi précédent',
        weekWithoutChallenge: 'Une semaine passe sans défi avant celui-ci',
        noMail: 'Un autre défi ouvre au même moment : seul le numéro le plus élevé part par e-mail'
      },
      edit: 'Modifier',
      editScenario: 'Modifier le lab',
      editExpertScenario: 'Modifier le lab expert',
      previewChallenge: 'Aperçu du défi',
      publicPage: 'Page publique',
      more: 'Autres actions',
      mailPreview: 'Aperçu de l\'e-mail',
      mailToMe: 'M\'envoyer l\'e-mail',
      delete: 'Supprimer'
    }
  }
})

const publicPageHref = (number: number) => router.resolve({ name: 'PublicChallenge', params: { number } }).href

const weekday = (ms: number) => new Date(ms).toLocaleDateString(intlLocale(locale.value), { weekday: 'long' })
const time = (ms: number) => new Date(ms).toLocaleTimeString(intlLocale(locale.value), { hour: '2-digit', minute: '2-digit' })
/** "mardi 15 déc. à 09:00": the weekday, as the release day is each challenge's own. */
const dayAndTime = (date: string) => `${weekday(Date.parse(date))} ${formatDayAtTime(date, locale.value)}`

const HOUR = 3600_000
/** "dans 7 jours", "dans 5 heures". */
function fromNow(date: string): string {
  const ms = Date.parse(date) - props.now
  const format = new Intl.RelativeTimeFormat(intlLocale(locale.value), { numeric: 'auto' })
  return ms < 24 * HOUR ? format.format(Math.round(ms / HOUR), 'hour') : format.format(Math.round(ms / (24 * HOUR)), 'day')
}

function mailText(mail: MailPlan): string {
  switch (mail.kind) {
    case 'window':
      return t('challengeSchedule.mails.window', { day: weekday(mail.from), from: time(mail.from), to: time(mail.to) })
    case 'sent':
      return t('challengeSchedule.mails.sent', {
        date: formatDayAtTime(mail.mailing.started_at, locale.value),
        recipients: t('challengeSchedule.mails.recipients', mail.mailing.recipients),
        failed: t('challengeSchedule.mails.failed', mail.mailing.failed)
      })
    default:
      return t(`challengeSchedule.mails.${mail.kind}`)
  }
}

function warningText(warning: ReadinessWarning): string {
  return warning.kind === 'notAWeekLater'
    ? t('challengeSchedule.warnings.notAWeekLater', warning.days)
    : t(`challengeSchedule.warnings.${warning.kind}`)
}
</script>

<style scoped>
.ocf-challenge-schedule-block {
  display: block;
}

.ocf-challenge-schedule-ready {
  color: var(--color-success-text);
}

.ocf-challenge-schedule-warnings {
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--color-warning-text);
}

.ocf-challenge-schedule-actions {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: var(--spacing-sm);
}

.ocf-challenge-schedule-actions .btn {
  white-space: nowrap;
}
</style>
