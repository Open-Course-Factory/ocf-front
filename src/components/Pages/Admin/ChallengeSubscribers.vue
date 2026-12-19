<script setup lang="ts">
/**
 * The challenges' mailing list, read-only: every address, whether it
 * confirmed, and the last challenge it was told about. Newest first.
 */
import { Users } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useTranslations } from '../../../composables/useTranslations'
import { usePageLoad } from '../../../composables/usePageLoad'
import { formatDate, intlLocale } from '../../../utils/formatters'
import { useChallengeSubscribersStore } from '../../../stores/challengeSubscribers'
import ChallengeAdminPage from '../../Challenges/ChallengeAdminPage.vue'
import SettingsCard from '../../UI/SettingsCard.vue'
import EmptyState from '../../Common/EmptyState.vue'

/** An address as GET /challenge-subscribers returns it, without its tokens. */
interface ChallengeSubscriber {
  id: string
  email: string
  lang: string
  confirmed_at: string | null
  /** 0: no challenge mailed yet. */
  last_sent_number: number
  created_at: string
}

const { t, locale } = useTranslations({
  en: {
    challengeSubscribers: {
      title: 'Subscribers',
      subtitle: 'The addresses that asked for the weekly challenge. An address only gets it once confirmed.',
      loadError: 'Could not read the mailing list',
      empty: 'Nobody has subscribed yet',
      emptyHint: 'The addresses appear here as visitors subscribe.',
      list: 'The mailing list',
      counts: '{confirmed}, {pending}',
      confirmed: 'no confirmed address | 1 confirmed address | {n} confirmed addresses',
      pending: 'none waiting for confirmation | 1 waiting for confirmation | {n} waiting for confirmation',
      email: 'E-mail',
      language: 'Language',
      status: 'Status',
      subscribedOn: 'Subscribed on',
      lastChallenge: 'Last challenge received',
      languages: { fr: 'French', en: 'English' },
      confirmedOn: 'Confirmed on {date}',
      waiting: 'Waiting for confirmation'
    }
  },
  fr: {
    challengeSubscribers: {
      title: 'Abonnés',
      subtitle: 'Les adresses qui ont demandé le défi de la semaine. Une adresse le reçoit seulement une fois confirmée.',
      loadError: 'Impossible de lire la liste des abonnés',
      empty: 'Personne ne s\'est encore abonné',
      emptyHint: 'Les adresses apparaissent ici au fil des inscriptions.',
      list: 'La liste des abonnés',
      counts: '{confirmed}, {pending}',
      confirmed: 'aucune adresse confirmée | 1 adresse confirmée | {n} adresses confirmées',
      pending: 'aucune en attente de confirmation | 1 en attente de confirmation | {n} en attente de confirmation',
      email: 'E-mail',
      language: 'Langue',
      status: 'État',
      subscribedOn: 'Inscrit le',
      lastChallenge: 'Dernier défi reçu',
      languages: { fr: 'Français', en: 'Anglais' },
      confirmedOn: 'Confirmée le {date}',
      waiting: 'En attente de confirmation'
    }
  }
})

const store = useChallengeSubscribersStore()
const { error, isLoading, withErrorHandling } = usePageLoad()
const subscribers = ref<ChallengeSubscriber[] | null>(null)

const confirmedCount = computed(() => (subscribers.value ?? []).filter(s => s.confirmed_at).length)
const counts = computed(() => t('challengeSubscribers.counts', {
  confirmed: t('challengeSubscribers.confirmed', confirmedCount.value),
  pending: t('challengeSubscribers.pending', (subscribers.value?.length ?? 0) - confirmedCount.value)
}))

const day = (date: string) => formatDate(date, intlLocale(locale.value))

onMounted(async () => {
  const all = await withErrorHandling<ChallengeSubscriber[]>(() => store.fetchAllEntities('/challenge-subscribers'), t('challengeSubscribers.loadError'))
  subscribers.value = all ? [...all].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)) : null
})
</script>

<template>
  <ChallengeAdminPage :title="t('challengeSubscribers.title')" :subtitle="t('challengeSubscribers.subtitle')" :error="error" :loading="isLoading">
    <EmptyState
      v-if="subscribers && subscribers.length === 0"
      :icon="Users"
      :title="t('challengeSubscribers.empty')"
      :description="t('challengeSubscribers.emptyHint')"
    />

    <SettingsCard v-else-if="subscribers" :title="t('challengeSubscribers.list')" icon="fas fa-users">
      <p class="ocf-challenge-admin-muted" data-testid="challenge-subscribers-counts">{{ counts }}</p>
      <div class="ocf-challenge-admin-scroll">
        <table class="ocf-data-table">
          <thead>
            <tr>
              <th>{{ t('challengeSubscribers.email') }}</th>
              <th>{{ t('challengeSubscribers.language') }}</th>
              <th>{{ t('challengeSubscribers.status') }}</th>
              <th>{{ t('challengeSubscribers.subscribedOn') }}</th>
              <th>{{ t('challengeSubscribers.lastChallenge') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="subscriber in subscribers" :key="subscriber.id" :data-testid="`challenge-subscriber-${subscriber.id}`">
              <td>{{ subscriber.email }}</td>
              <td>{{ t(`challengeSubscribers.languages.${subscriber.lang}`) }}</td>
              <td>
                {{ subscriber.confirmed_at
                  ? t('challengeSubscribers.confirmedOn', { date: day(subscriber.confirmed_at) })
                  : t('challengeSubscribers.waiting') }}
              </td>
              <td>{{ day(subscriber.created_at) }}</td>
              <td>{{ subscriber.last_sent_number > 0 ? `#${subscriber.last_sent_number}` : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </SettingsCard>
  </ChallengeAdminPage>
</template>
