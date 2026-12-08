<script setup lang="ts">
/**
 * The weekly e-mails sent, read-only: per challenge, when the sending started
 * and last ran, to how many addresses, how many failed. Counts only: the
 * mailing list says who.
 */
import { computed, onMounted, ref } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import { usePageLoad } from '../../../composables/usePageLoad'
import { formatDayAtTime } from '../../../utils/formatters'
import { challengeText } from '../../../services/domain/challenges/publicChallengeService'
import type { ChallengeMailing, ScheduledChallenge } from '../../../services/domain/challenges/challengeSchedule'
import { useChallengeMailingsStore } from '../../../stores/challengeMailings'
import { useChallengesStore } from '../../../stores/challenges'
import ChallengeAdminPage from '../../Challenges/ChallengeAdminPage.vue'
import ChallengeMailActions from '../../Challenges/ChallengeMailActions.vue'
import SettingsCard from '../../UI/SettingsCard.vue'
import EmptyState from '../../Common/EmptyState.vue'

const { t, locale } = useTranslations({
  en: {
    challengeMailings: {
      title: 'E-mails sent',
      subtitle: 'The weekly e-mail of each challenge: when it left, to how many addresses, and how many attempts failed. An address that keeps failing counts once a minute.',
      loadError: 'Could not read the e-mails sent',
      empty: 'No e-mail sent yet',
      emptyHint: 'A challenge\'s e-mail appears here once it has left.',
      list: 'The weekly e-mails',
      challenge: 'Challenge',
      firstSent: 'First sent',
      lastSent: 'Last sent',
      recipients: 'Recipients',
      failed: 'Failed attempts',
      actions: 'The e-mail',
      deleted: 'Deleted challenge'
    }
  },
  fr: {
    challengeMailings: {
      title: 'E-mails envoyés',
      subtitle: 'L\'e-mail de la semaine de chaque défi\u00a0: quand il est parti, à combien d\'adresses, et combien d\'envois ont échoué. Une adresse qui échoue encore compte une fois par minute.',
      loadError: 'Impossible de lire les e-mails envoyés',
      empty: 'Aucun e-mail envoyé pour le moment',
      emptyHint: 'L\'e-mail d\'un défi apparaît ici dès qu\'il est parti.',
      list: 'Les e-mails de la semaine',
      challenge: 'Défi',
      firstSent: 'Premier envoi',
      lastSent: 'Dernier envoi',
      recipients: 'Destinataires',
      failed: 'Envois échoués',
      actions: 'L\'e-mail',
      deleted: 'Défi supprimé'
    }
  }
})

const mailingsStore = useChallengeMailingsStore()
const challengesStore = useChallengesStore()
const { error, isLoading, withErrorHandling } = usePageLoad()
const mailings = ref<ChallengeMailing[] | null>(null)
const challenges = ref<ScheduledChallenge[]>([])

// A sending carries its challenge's number only: the title and the id come from one read of the challenges.
const challengeOf = (number: number) => challenges.value.find(c => c.number === number)

const rows = computed(() => [...(mailings.value ?? [])]
  .sort((a, b) => b.number - a.number)
  .map(mailing => {
    const challenge = challengeOf(mailing.number)
    return {
      mailing,
      challengeId: challenge?.id,
      title: `#${mailing.number} · ${challenge ? challengeText(challenge, 'title', locale.value) : t('challengeMailings.deleted')}`
    }
  }))

onMounted(async () => {
  const [sent, all] = await withErrorHandling(() => Promise.all([
    mailingsStore.fetchAllEntities('/challenge-mailings') as Promise<ChallengeMailing[]>,
    challengesStore.fetchAllEntities('/challenges') as Promise<ScheduledChallenge[]>
  ]), t('challengeMailings.loadError')) ?? [null, []]
  mailings.value = sent
  challenges.value = all
})
</script>

<template>
  <ChallengeAdminPage :title="t('challengeMailings.title')" :subtitle="t('challengeMailings.subtitle')" :error="error" :loading="isLoading">
    <EmptyState
      v-if="mailings && mailings.length === 0"
      icon-class="fas fa-envelope"
      :title="t('challengeMailings.empty')"
      :description="t('challengeMailings.emptyHint')"
    />

    <SettingsCard v-else-if="mailings" :title="t('challengeMailings.list')" icon="fas fa-envelope">
      <div class="ocf-challenge-admin-scroll">
        <table class="ocf-data-table">
          <thead>
            <tr>
              <th>{{ t('challengeMailings.challenge') }}</th>
              <th>{{ t('challengeMailings.firstSent') }}</th>
              <th>{{ t('challengeMailings.lastSent') }}</th>
              <th>{{ t('challengeMailings.recipients') }}</th>
              <th>{{ t('challengeMailings.failed') }}</th>
              <th>{{ t('challengeMailings.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.mailing.id" :data-testid="`challenge-mailing-${row.mailing.number}`">
              <td>{{ row.title }}</td>
              <td>{{ formatDayAtTime(row.mailing.started_at, locale) }}</td>
              <td>{{ formatDayAtTime(row.mailing.last_sent_at, locale) }}</td>
              <td>{{ row.mailing.recipients }}</td>
              <td>{{ row.mailing.failed }}</td>
              <td><div class="ocf-challenge-mailings-actions"><ChallengeMailActions :challenge-id="row.challengeId" /></div></td>
            </tr>
          </tbody>
        </table>
      </div>
    </SettingsCard>
  </ChallengeAdminPage>
</template>

<style scoped>
.ocf-challenge-mailings-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
}
</style>
